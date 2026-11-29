
from decimal import Decimal

from django.db import transaction
from django.db.models import Q, Sum
from django.shortcuts import render
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.clickjacking import xframe_options_exempt

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated, BasePermission
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from core.models import Organization, OrganizationMembership
from conversations.models import Conversation, Message
from services.rag_service import RAGService
from usage.models import UsageRecord
from billing.models import Plan, Subscription

from .models import Agent
from .serializers import AgentSerializer


# =========================================================
# ORGANIZATION ROLE HELPERS
# =========================================================

def get_organization_role(user, organization):

    if organization.owner_id == user.id:
        return "owner"

    membership = OrganizationMembership.objects.filter(
        user=user,
        organization=organization
    ).first()

    if membership:
        return membership.role

    return None


def user_can_manage_agents(user, organization):

    return get_organization_role(
        user, organization
    ) in ["owner", "admin"]


# =========================================================
# AGENT RBAC PERMISSION
# =========================================================

class AgentRBACPermission(BasePermission):

    """
    Owner/Admin can manage agents.
    Members can only view agents.
    """

    def has_object_permission(self, request, view, obj):

        role = get_organization_role(
            request.user,
            obj.organization
        )

        if role is None:
            return False

        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return True

        return role in ["owner", "admin"]


# =========================================================
# SUBSCRIPTION / PLAN HELPERS
# =========================================================

def get_organization_plan(organization):

    now = timezone.now()

    subscription = (
        Subscription.objects
        .filter(
            organization=organization,
            status="active",
            end_date__gte=now,
        )
        .select_related("plan")
        .order_by("-created_at")
        .first()
    )

    if subscription:
        return subscription.plan

    return Plan.objects.filter(
        name__iexact="Free",
        is_active=True,
    ).first()


def get_account_plan(user):

    now = timezone.now()

    subscriptions = (
        Subscription.objects
        .filter(
            organization__owner=user,
            status="active",
            end_date__gte=now,
        )
        .select_related("plan")
    )

    active_plans = [
        subscription.plan
        for subscription in subscriptions
    ]

    if active_plans:

        return max(
            active_plans,
            key=lambda plan: (
                plan.max_agents == 0,
                plan.max_agents,
            ),
        )

    return Plan.objects.filter(
        name__iexact="Free",
        is_active=True,
    ).first()


def get_account_agent_count(user):

    return Agent.objects.filter(
        organization__owner=user,
        is_deleted=False,
    ).count()


# =========================================================
# MONTHLY REQUEST HELPERS (ORGANIZATION-WISE)
# =========================================================

def get_monthly_request_count(organization):

    now = timezone.now()

    month_start = now.replace(
        day=1,
        hour=0,
        minute=0,
        second=0,
        microsecond=0,
    )

    result = UsageRecord.objects.filter(
        organization=organization,
        created_at__gte=month_start,
    ).aggregate(
        total=Sum("ai_request_count")
    )

    return result["total"] or 0


def has_monthly_request_limit_reached(organization):

    plan = get_organization_plan(organization)

    if not plan:
        return True

    if plan.max_monthly_requests == 0:
        return False

    current_requests = get_monthly_request_count(organization)

    return current_requests >= plan.max_monthly_requests


def get_request_limit_message(organization):

    plan = get_organization_plan(organization)

    if not plan:
        return "No active subscription plan was found."

    current_requests = get_monthly_request_count(organization)

    return (
        f"Your {plan.name} plan allows "
        f"{plan.max_monthly_requests} AI requests per month. "
        f"You have used {current_requests} requests. "
        "Please upgrade your plan to continue."
    )


# =========================================================
# AI COST CALCULATION
# =========================================================

def calculate_estimated_cost(
    model,
    prompt_tokens,
    completion_tokens,
):

    model_prices = {
        "openai/gpt-4o-mini": {
            "input": Decimal("0.15"),
            "output": Decimal("0.60"),
        },
    }

    prices = model_prices.get(model)

    if not prices:
        return Decimal("0.000000")

    input_cost = (
        Decimal(prompt_tokens)
        * prices["input"]
        / Decimal("1000000")
    )

    output_cost = (
        Decimal(completion_tokens)
        * prices["output"]
        / Decimal("1000000")
    )

    return input_cost + output_cost


# =========================================================
# AGENT VIEWSET
# =========================================================

class AgentViewSet(viewsets.ModelViewSet):

    serializer_class = AgentSerializer
    permission_classes = [
        IsAuthenticated,
        AgentRBACPermission
    ]

    # -----------------------------------------------------
    # ACTIVE AGENTS
    # -----------------------------------------------------

    def get_queryset(self):

        return Agent.objects.filter(
            Q(organization__owner=self.request.user)
            | Q(
                organization__memberships__user=self.request.user
            ),
            is_deleted=False,
        ).select_related(
            "organization"
        ).distinct().order_by("-created_at")

    # -----------------------------------------------------
    # CREATE AGENT WITH ACCOUNT OWNER'S PLAN LIMIT
    # -----------------------------------------------------

    def perform_create(self, serializer):

        user = self.request.user

        organization = serializer.validated_data.get(
            "organization"
        )

        if not organization:
            raise PermissionDenied(
                "Organization is required."
            )

        role = get_organization_role(
            user, organization
        )

        if role not in ["owner", "admin"]:
            raise PermissionDenied(
                "Only Owner or Admin can create AI agents."
            )

        # The organization's owner owns its chatbot quota.
        account_owner_id = organization.owner_id

        from django.contrib.auth import get_user_model

        User = get_user_model()

        with transaction.atomic():

            # Lock all organizations of the account owner.
            organizations = list(
                Organization.objects
                .select_for_update()
                .filter(owner_id=account_owner_id)
                .order_by("id")
            )

            if not any(
                org.id == organization.id
                for org in organizations
            ):
                raise PermissionDenied(
                    "Organization access denied."
                )

            account_owner = User.objects.get(
                pk=account_owner_id
            )

            plan = get_account_plan(account_owner)

            if plan is None:
                raise PermissionDenied(
                    "The Free plan is not configured. "
                    "Please contact support."
                )

            current_agent_count = get_account_agent_count(
                account_owner
            )

            if (
                plan.max_agents > 0
                and current_agent_count >= plan.max_agents
            ):
                raise PermissionDenied(
                    f"Your {plan.name} plan allows a maximum "
                    f"of {plan.max_agents} chatbot(s) across "
                    "the account. Please upgrade your plan."
                )

            serializer.save(
                organization=organization
            )

    # -----------------------------------------------------
    # UPDATE AGENT
    # -----------------------------------------------------

    def perform_update(self, serializer):

        agent = self.get_object()

        if not user_can_manage_agents(
            self.request.user,
            agent.organization
        ):
            raise PermissionDenied(
                "Only Owner or Admin can update AI agents."
            )

        serializer.save()

    # -----------------------------------------------------
    # SOFT DELETE AGENT
    # -----------------------------------------------------

    def perform_destroy(self, instance):

        if not user_can_manage_agents(
            self.request.user,
            instance.organization
        ):
            raise PermissionDenied(
                "Only Owner or Admin can delete AI agents."
            )

        instance.is_deleted = True
        instance.deleted_at = timezone.now()

        instance.save(
            update_fields=[
                "is_deleted",
                "deleted_at",
                "updated_at",
            ]
        )

    # -----------------------------------------------------
    # LIST DELETED AGENTS
    # GET /api/agents/deleted/
    # -----------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="deleted",
    )
    def deleted(self, request):

        deleted_agents = (
            Agent.objects
            .filter(
                Q(organization__owner=request.user)
                | Q(
                    organization__memberships__user=request.user
                ),
                is_deleted=True,
            )
            .select_related("organization")
            .distinct()
            .order_by("-deleted_at")
        )

        serializer = self.get_serializer(
            deleted_agents,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # -----------------------------------------------------
    # RESTORE DELETED AGENT
    # POST /api/agents/{id}/restore/
    # -----------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="restore",
    )
    def restore(self, request, pk=None):

        agent = (
            Agent.objects
            .filter(
                pk=pk,
                is_deleted=True,
            )
            .filter(
                Q(organization__owner=request.user)
                | Q(
                    organization__memberships__user=request.user
                )
            )
            .select_related("organization")
            .first()
        )

        if not agent:
            raise NotFound("Deleted agent not found.")

        if not user_can_manage_agents(
            request.user,
            agent.organization
        ):
            raise PermissionDenied(
                "Only Owner or Admin can restore AI agents."
            )

        account_owner_id = agent.organization.owner_id

        from django.contrib.auth import get_user_model

        User = get_user_model()

        with transaction.atomic():

            organizations = list(
                Organization.objects
                .select_for_update()
                .filter(owner_id=account_owner_id)
                .order_by("id")
            )

            account_owner = User.objects.get(
                pk=account_owner_id
            )

            plan = get_account_plan(account_owner)

            if plan is None:
                raise PermissionDenied(
                    "The Free plan is not configured. "
                    "Please contact support."
                )

            current_agent_count = get_account_agent_count(
                account_owner
            )

            if (
                plan.max_agents > 0
                and current_agent_count >= plan.max_agents
            ):
                raise PermissionDenied(
                    f"Your {plan.name} plan allows a maximum "
                    f"of {plan.max_agents} chatbot(s) across "
                    "the account. Delete another chatbot or "
                    "upgrade before restoring this chatbot."
                )

            agent.is_deleted = False
            agent.deleted_at = None

            agent.save(
                update_fields=[
                    "is_deleted",
                    "deleted_at",
                    "updated_at",
                ]
            )

        serializer = self.get_serializer(agent)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


# =========================================================
# AUTHENTICATED AGENT CHAT
# =========================================================

class AgentChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, agent_id):

        agent = (
            Agent.objects
            .filter(
                Q(organization__owner=request.user)
                | Q(
                    organization__memberships__user=request.user
                ),
                id=agent_id,
                is_deleted=False,
            )
            .select_related("organization")
            .first()
        )

        if not agent:
            raise NotFound("Agent not found.")

        organization = agent.organization

        if has_monthly_request_limit_reached(organization):
            return Response(
                {
                    "detail": get_request_limit_message(
                        organization
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        user_message = request.data.get(
            "message", ""
        ).strip()

        if not user_message:
            return Response(
                {
                    "detail": "Message is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        conversation_id = request.data.get(
            "conversation_id"
        )

        if conversation_id:

            conversation = Conversation.objects.filter(
                id=conversation_id,
                organization=organization,
                agent=agent,
            ).first()

            if not conversation:
                raise NotFound("Conversation not found.")

        else:

            conversation = Conversation.objects.create(
                organization=organization,
                agent=agent,
            )

        Message.objects.create(
            conversation=conversation,
            role="user",
            content=user_message,
        )

        rag_service = RAGService()

        result = rag_service.generate_response(
            agent=agent,
            question=user_message,
            conversation=conversation,
        )

        if isinstance(result, dict):

            assistant_response = (
                result.get("answer")
                or result.get("response")
                or result.get("content")
                or ""
            )

            prompt_tokens = result.get("prompt_tokens", 0)
            completion_tokens = result.get("completion_tokens", 0)

        else:

            assistant_response = str(result)

            prompt_tokens = 0
            completion_tokens = 0

        Message.objects.create(
            conversation=conversation,
            role="assistant",
            content=assistant_response,
        )

        tokens_used = (
            prompt_tokens + completion_tokens
        )

        estimated_cost = calculate_estimated_cost(
            agent.ai_model,
            prompt_tokens,
            completion_tokens,
        )

        UsageRecord.objects.create(
            organization=organization,
            agent=agent,
            conversation=conversation,
            ai_request_count=1,
            tokens_used=tokens_used,
            estimated_cost=estimated_cost,
        )

        return Response(
            {
                "conversation_id": conversation.id,
                "message": assistant_response,
                "tokens_used": tokens_used,
                "estimated_cost": str(estimated_cost),
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# PUBLIC WIDGET CHAT
# =========================================================

class AgentWidgetChatView(APIView):

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "widget"

    def post(self, request, widget_key):

        agent = (
            Agent.objects
            .filter(
                widget_key=widget_key,
                status="active",
                is_deleted=False,
            )
            .select_related("organization")
            .first()
        )

        if not agent:
            raise NotFound(
                "Agent not found or inactive."
            )

        organization = agent.organization

        if has_monthly_request_limit_reached(organization):
            return Response(
                {
                    "detail": get_request_limit_message(
                        organization
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        user_message = request.data.get(
            "message", ""
        ).strip()

        if not user_message:
            return Response(
                {
                    "detail": "Message is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(user_message) > 4000:
            return Response(
                {
                    "detail": "Message cannot exceed 4000 characters."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        conversation_id = request.data.get(
            "conversation_id"
        )

        if conversation_id:

            conversation = Conversation.objects.filter(
                id=conversation_id,
                organization=organization,
                agent=agent,
            ).first()

            if not conversation:
                raise NotFound(
                    "Conversation not found."
                )

        else:

            conversation = Conversation.objects.create(
                organization=organization,
                agent=agent,
            )

        Message.objects.create(
            conversation=conversation,
            role="user",
            content=user_message,
        )

        rag_service = RAGService()

        result = rag_service.generate_response(
            agent=agent,
            question=user_message,
            conversation=conversation,
        )

        if isinstance(result, dict):

            assistant_response = (
                result.get("answer")
                or result.get("response")
                or result.get("content")
                or ""
            )

            prompt_tokens = result.get("prompt_tokens", 0)
            completion_tokens = result.get("completion_tokens", 0)

        else:

            assistant_response = str(result)

            prompt_tokens = 0
            completion_tokens = 0

        Message.objects.create(
            conversation=conversation,
            role="assistant",
            content=assistant_response,
        )

        tokens_used = (
            prompt_tokens + completion_tokens
        )

        estimated_cost = calculate_estimated_cost(
            agent.ai_model,
            prompt_tokens,
            completion_tokens,
        )

        UsageRecord.objects.create(
            organization=organization,
            agent=agent,
            conversation=conversation,
            ai_request_count=1,
            tokens_used=tokens_used,
            estimated_cost=estimated_cost,
        )

        return Response(
            {
                "conversation_id": conversation.id,
                "message": assistant_response,
                "tokens_used": tokens_used,
                "estimated_cost": str(estimated_cost),
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# PUBLIC WIDGET PAGE
# =========================================================

@method_decorator(
    xframe_options_exempt,
    name="dispatch",
)
class AgentWidgetPageView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, widget_key):

        agent = Agent.objects.filter(
            widget_key=widget_key,
            status="active",
            is_deleted=False,
        ).first()

        if not agent:
            raise NotFound(
                "Agent not found or inactive."
            )

        return render(
            request,
            "agents/widget.html",
            {
                "agent": agent,
            },
        )
