
from rest_framework import serializers

from .models import UsageRecord


class UsageRecordSerializer(serializers.ModelSerializer):

    class Meta:
        model = UsageRecord

        fields = [
            "id",
            "organization",
            "agent",
            "conversation",
            "ai_request_count",
            "tokens_used",
            "estimated_cost",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "organization",
            "agent",
            "conversation",
            "ai_request_count",
            "tokens_used",
            "estimated_cost",
            "created_at",
        ]
