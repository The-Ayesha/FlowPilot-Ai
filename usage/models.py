from django.db import models

from agents.models import Agent
from conversations.models import Conversation
from core.models import Organization


class UsageRecord(models.Model):
    """
    Stores basic AI usage information for an organization.
    """

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="usage_records",
    )
    agent = models.ForeignKey(
        Agent,
        on_delete=models.CASCADE,
        related_name="usage_records",
    )
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="usage_records",
    )
    ai_request_count = models.PositiveIntegerField(default=1)
    tokens_used = models.PositiveIntegerField(
        null=True,
        blank=True,
    )
    estimated_cost = models.DecimalField(
        max_digits=12,
        decimal_places=6,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return (
            f"Usage - Organization {self.organization_id} "
            f"- Agent {self.agent_id}"
        )