
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import PermissionDenied

from agents.models import Agent
from core.models import Organization, OrganizationMembership

from .models import (
    KnowledgeBase,
    KnowledgeSource,
    Document,
)

from .serializers import (
    KnowledgeBaseSerializer,
    KnowledgeSourceSerializer,
    DocumentSerializer,
)

from .tasks import (
    process_document,
    process_text_source,
    process_url_source,
)


# =========================================================
# Organization RBAC Helpers
# =========================================================

def user_has_organization_access(user, organization):
    """
    Owner and all organization members can access resources.
    """
    if organization.owner_id == user.id:
        return True

    return OrganizationMembership.objects.filter(
        organization=organization,
        user=user,
    ).exists()


def user_can_manage_organization(user, organization):
    """
    Only Owner and Admin can manage organization resources.
    """
    if organization.owner_id == user.id:
        return True

    return OrganizationMembership.objects.filter(
        organization=organization,
        user=user,
        role__iexact="admin",
    ).exists()


def accessible_organizations(user):
    """
    Return organizations owned by or joined by the user.
    """
    return Organization.objects.filter(
        id__in=Organization.objects.filter(
            owner=user
        ).values_list("id", flat=True)
    ) | Organization.objects.filter(
        memberships__user=user
    )


def require_organization_access(user, organization):
    if not user_has_organization_access(user, organization):
        raise PermissionDenied(
            "You do not have permission to access this organization."
        )


def require_organization_management(user, organization):
    if not user_can_manage_organization(user, organization):
        raise PermissionDenied(
            "Only organization owners and admins can manage knowledge resources."
        )


# =========================================================
# Knowledge Base ViewSet
# =========================================================

class KnowledgeBaseViewSet(viewsets.ModelViewSet):

    serializer_class = KnowledgeBaseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return KnowledgeBase.objects.filter(
            organization__in=accessible_organizations(
                self.request.user
            )
        ).distinct()

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)

        if request.method in ["GET", "HEAD", "OPTIONS"]:
            require_organization_access(
                request.user,
                obj.organization,
            )
        else:
            require_organization_management(
                request.user,
                obj.organization,
            )

    def perform_create(self, serializer):

        organization_id = self.request.data.get("organization")
        agent_id = self.request.data.get("agent")

        organization = Organization.objects.filter(
            id=organization_id,
        ).first()

        if not organization:
            raise PermissionDenied(
                "You do not have permission to use this organization."
            )

        require_organization_management(
            self.request.user,
            organization,
        )

        agent = Agent.objects.filter(
            id=agent_id,
            organization=organization,
        ).first()

        if not agent:
            raise PermissionDenied(
                "You do not have permission to use this agent."
            )

        serializer.save(
            organization=organization,
            agent=agent,
        )

    def perform_update(self, serializer):

        organization = serializer.instance.organization

        require_organization_management(
            self.request.user,
            organization,
        )

        serializer.save()

    def perform_destroy(self, instance):

        require_organization_management(
            self.request.user,
            instance.organization,
        )

        instance.delete()


# =========================================================
# Knowledge Source ViewSet
# =========================================================

class KnowledgeSourceViewSet(viewsets.ModelViewSet):

    serializer_class = KnowledgeSourceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return KnowledgeSource.objects.filter(
            knowledge_base__organization__in=accessible_organizations(
                self.request.user
            )
        ).distinct()

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)

        organization = obj.knowledge_base.organization

        if request.method in ["GET", "HEAD", "OPTIONS"]:
            require_organization_access(
                request.user,
                organization,
            )
        else:
            require_organization_management(
                request.user,
                organization,
            )

    def perform_create(self, serializer):

        knowledge_base_id = self.request.data.get(
            "knowledge_base"
        )

        knowledge_base = KnowledgeBase.objects.filter(
            id=knowledge_base_id,
            organization__in=accessible_organizations(
                self.request.user
            ),
        ).first()

        if not knowledge_base:
            raise PermissionDenied(
                "You do not have permission to use this knowledge base."
            )

        require_organization_management(
            self.request.user,
            knowledge_base.organization,
        )

        source_type = self.request.data.get("source_type")

        if source_type not in ["text", "url"]:
            raise PermissionDenied(
                "Invalid source type."
            )

        source = serializer.save(
            knowledge_base=knowledge_base,
            status="pending",
        )

        if source_type == "text":
            process_text_source.delay(source.id)

        elif source_type == "url":
            process_url_source.delay(source.id)


# =========================================================
# Document ViewSet
# =========================================================

class DocumentViewSet(viewsets.ModelViewSet):

    parser_classes = [MultiPartParser, FormParser]
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Document.objects.filter(
            organization__in=accessible_organizations(
                self.request.user
            )
        ).distinct()

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)

        if request.method in ["GET", "HEAD", "OPTIONS"]:
            require_organization_access(
                request.user,
                obj.organization,
            )
        else:
            require_organization_management(
                request.user,
                obj.organization,
            )

    def perform_create(self, serializer):

        knowledge_base_id = self.request.data.get(
            "knowledge_base"
        )

        knowledge_base = KnowledgeBase.objects.filter(
            id=knowledge_base_id,
            organization__in=accessible_organizations(
                self.request.user
            ),
        ).first()

        if not knowledge_base:
            raise PermissionDenied(
                "You do not have permission to use this knowledge base."
            )

        require_organization_management(
            self.request.user,
            knowledge_base.organization,
        )

        uploaded_file = self.request.FILES.get("file")

        if not uploaded_file:
            raise PermissionDenied(
                "A document file is required."
            )

        document = serializer.save(
            organization=knowledge_base.organization,
            knowledge_base=knowledge_base,
            original_filename=uploaded_file.name,
            status="uploaded",
        )

        process_document.delay(document.id)


# =========================================================
# Agent-specific Knowledge Base Endpoints
# =========================================================

class AgentKnowledgeView(APIView):
    """
    Create and list knowledge bases belonging to an agent.
    """

    permission_classes = [IsAuthenticated]

    def get_agent(self, request, agent_id):

        agent = Agent.objects.filter(
            id=agent_id,
            organization__in=accessible_organizations(
                request.user
            ),
        ).first()

        if not agent:
            raise PermissionDenied(
                "You do not have permission to use this agent."
            )

        return agent

    def get(self, request, agent_id):

        agent = self.get_agent(request, agent_id)

        knowledge_bases = KnowledgeBase.objects.filter(
            agent=agent,
            organization=agent.organization,
        )

        serializer = KnowledgeBaseSerializer(
            knowledge_bases,
            many=True,
        )

        return Response(serializer.data)

    def post(self, request, agent_id):

        agent = self.get_agent(request, agent_id)

        require_organization_management(
            request.user,
            agent.organization,
        )

        serializer = KnowledgeBaseSerializer(
            data={
                "organization": agent.organization.id,
                "agent": agent.id,
                "name": request.data.get("name"),
                "description": request.data.get(
                    "description",
                    "",
                ),
            }
        )

        serializer.is_valid(raise_exception=True)

        knowledge_base = serializer.save(
            organization=agent.organization,
            agent=agent,
        )

        return Response(
            KnowledgeBaseSerializer(knowledge_base).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# Agent Knowledge Text Endpoint
# =========================================================

class AgentKnowledgeTextView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, agent_id):

        agent = Agent.objects.filter(
            id=agent_id,
            organization__in=accessible_organizations(
                request.user
            ),
        ).first()

        if not agent:
            raise PermissionDenied(
                "You do not have permission to use this agent."
            )

        require_organization_management(
            request.user,
            agent.organization,
        )

        knowledge_base_id = request.data.get(
            "knowledge_base"
        )

        knowledge_base = KnowledgeBase.objects.filter(
            id=knowledge_base_id,
            agent=agent,
            organization=agent.organization,
        ).first()

        if not knowledge_base:
            raise PermissionDenied(
                "You do not have permission to use this knowledge base."
            )

        serializer = KnowledgeSourceSerializer(
            data={
                "knowledge_base": knowledge_base.id,
                "source_type": "text",
                "text": request.data.get("text"),
            }
        )

        serializer.is_valid(raise_exception=True)

        source = serializer.save(
            knowledge_base=knowledge_base,
            status="pending",
        )

        process_text_source.delay(source.id)

        return Response(
            KnowledgeSourceSerializer(source).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# Agent Knowledge URL Endpoint
# =========================================================

class AgentKnowledgeURLView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, agent_id):

        agent = Agent.objects.filter(
            id=agent_id,
            organization__in=accessible_organizations(
                request.user
            ),
        ).first()

        if not agent:
            raise PermissionDenied(
                "You do not have permission to use this agent."
            )

        require_organization_management(
            request.user,
            agent.organization,
        )

        knowledge_base_id = request.data.get(
            "knowledge_base"
        )

        knowledge_base = KnowledgeBase.objects.filter(
            id=knowledge_base_id,
            agent=agent,
            organization=agent.organization,
        ).first()

        if not knowledge_base:
            raise PermissionDenied(
                "You do not have permission to use this knowledge base."
            )

        serializer = KnowledgeSourceSerializer(
            data={
                "knowledge_base": knowledge_base.id,
                "source_type": "url",
                "url": request.data.get("url"),
            }
        )

        serializer.is_valid(raise_exception=True)

        source = serializer.save(
            knowledge_base=knowledge_base,
            status="pending",
        )

        process_url_source.delay(source.id)

        return Response(
            KnowledgeSourceSerializer(source).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# Agent Knowledge Document Endpoint
# =========================================================

class AgentKnowledgeDocumentView(APIView):

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, agent_id):

        agent = Agent.objects.filter(
            id=agent_id,
            organization__in=accessible_organizations(
                request.user
            ),
        ).first()

        if not agent:
            raise PermissionDenied(
                "You do not have permission to use this agent."
            )

        require_organization_management(
            request.user,
            agent.organization,
        )

        knowledge_base_id = request.data.get(
            "knowledge_base"
        )

        knowledge_base = KnowledgeBase.objects.filter(
            id=knowledge_base_id,
            agent=agent,
            organization=agent.organization,
        ).first()

        if not knowledge_base:
            raise PermissionDenied(
                "You do not have permission to use this knowledge base."
            )

        uploaded_file = request.FILES.get("file")

        if not uploaded_file:
            raise PermissionDenied(
                "A document file is required."
            )

        serializer = DocumentSerializer(
            data={
                "knowledge_base": knowledge_base.id,
                "file": uploaded_file,
            }
        )

        serializer.is_valid(raise_exception=True)

        document = serializer.save(
            organization=knowledge_base.organization,
            knowledge_base=knowledge_base,
            original_filename=uploaded_file.name,
            status="uploaded",
        )

        process_document.delay(document.id)

        return Response(
            DocumentSerializer(document).data,
            status=status.HTTP_201_CREATED,
        )
