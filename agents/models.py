import uuid

from django.db import models
from core.models import Organization


class Agent(models.Model):
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
    ]

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="agents",
    )

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    system_prompt = models.TextField()

    ai_model = models.CharField(
        max_length=100,
        default="gpt-4o-mini",
    )

    temperature = models.FloatField(default=0.7)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
    )

    widget_key = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False,
    )

    # Chatbot Appearance Settings
    widget_logo = models.ImageField(
        upload_to="agent_logos/",
        blank=True,
        null=True,
    )

    avatar_color = models.CharField(
        max_length=7,
        default="#2563EB",
    )

    theme_color = models.CharField(
        max_length=7,
        default="#2563EB",
    )

    chat_background = models.CharField(
        max_length=7,
        default="#080D18",
    )

    # Chat Message Colors
    user_message_color = models.CharField(
        max_length=7,
        default="#2563EB",
    )

    bot_message_color = models.CharField(
        max_length=7,
        default="#172B48",
    )

    # Soft deletion preserves conversations, messages, and usage history.
    is_deleted = models.BooleanField(
        default=False,
        editable=False,
        db_index=True,
    )
    deleted_at = models.DateTimeField(
        blank=True,
        null=True,
        editable=False,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name
