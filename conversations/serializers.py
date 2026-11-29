
from rest_framework import serializers

from .models import Conversation, Message


# =========================================================
# Message Serializer
# =========================================================

class MessageSerializer(serializers.ModelSerializer):

    class Meta:
        model = Message

        fields = [
            "id",
            "conversation",
            "role",
            "content",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "conversation",
            "role",
            "created_at",
        ]


# =========================================================
# Conversation Serializer
# =========================================================

class ConversationSerializer(serializers.ModelSerializer):

    messages = MessageSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = Conversation

        fields = [
            "id",
            "organization",
            "agent",
            "status",
            "messages",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "organization",
            "agent",
            "status",
            "messages",
            "created_at",
            "updated_at",
        ]
