from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError

from agents.models import Agent

from .models import Conversation, Message
from .serializers import (
    ConversationSerializer,
    MessageSerializer,
)


# =========================================================
# Organization Access
# =========================================================

def accessible_organizations(user):
    return (
        user.owned_organizations.all()
        | user.organization_memberships.select_related(
            "organization"
        ).values_list("organization", flat=True)
    )


def accessible_conversations(user):
    return (
        Conversation.objects
        .filter(
            Q(organization__owner=user)
            | Q(organization__memberships__user=user)
        )
        .distinct()
    )


# =========================================================
# Conversation List / Create
# =========================================================

class ConversationListCreateView(generics.ListCreateAPIView):

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            accessible_conversations(self.request.user)
            .select_related("agent", "organization")
            .prefetch_related("messages")
        )

    def perform_create(self, serializer):

        agent = serializer.validated_data.get("agent")

        if not agent:
            raise ValidationError(
                {"agent": "An agent is required to create a conversation."}
            )

        verified_agent = Agent.objects.filter(
            id=agent.id,
        ).filter(
            Q(organization__owner=self.request.user)
            | Q(
                organization__memberships__user=self.request.user
            )
        ).first()

        if not verified_agent:
            raise ValidationError(
                {"agent": "You do not have permission to use this agent."}
            )

        serializer.save(
            organization=verified_agent.organization,
            agent=verified_agent,
        )


# =========================================================
# Conversation Detail
# =========================================================

class ConversationDetailView(generics.RetrieveAPIView):

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            accessible_conversations(self.request.user)
            .select_related("agent", "organization")
            .prefetch_related("messages")
        )


# =========================================================
# Message List / Create
# =========================================================

class MessageListCreateView(generics.ListCreateAPIView):

    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        conversation_id = self.kwargs["conversation_id"]

        return (
            Message.objects
            .filter(
                conversation_id=conversation_id,
            )
            .filter(
                Q(conversation__organization__owner=self.request.user)
                | Q(
                    conversation__organization__memberships__user=self.request.user
                )
            )
            .distinct()
            .select_related("conversation")
        )

    def perform_create(self, serializer):

        conversation_id = self.kwargs["conversation_id"]

        conversation = (
            accessible_conversations(self.request.user)
            .filter(id=conversation_id)
            .first()
        )

        if not conversation:
            from rest_framework.exceptions import NotFound

            raise NotFound("Conversation not found.")

        serializer.save(
            conversation=conversation,
        )
