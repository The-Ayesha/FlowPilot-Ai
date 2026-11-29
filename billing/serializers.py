
from rest_framework import serializers

from core.models import Organization

from .models import Plan, Subscription, BillingRecord


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = [
            "id",
            "name",
            "description",
            "price",
            "duration_days",
            "max_agents",
            "max_monthly_requests",
            "is_active",
        ]
        read_only_fields = fields


class SubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(
        source="plan.name",
        read_only=True,
    )

    organization_name = serializers.CharField(
        source="organization.name",
        read_only=True,
    )

    class Meta:
        model = Subscription
        fields = [
            "id",
            "organization",
            "organization_name",
            "plan",
            "plan_name",
            "status",
            "start_date",
            "end_date",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class BillingRecordSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(
        source="organization.name",
        read_only=True,
    )

    subscription_plan = serializers.CharField(
        source="subscription.plan.name",
        read_only=True,
        default=None,
    )

    class Meta:
        model = BillingRecord
        fields = [
            "id",
            "organization",
            "organization_name",
            "subscription",
            "subscription_plan",
            "amount",
            "currency",
            "status",
            "description",
            "payment_reference",
            "created_at",
        ]
        read_only_fields = fields


class SubscriptionRequestSerializer(serializers.Serializer):
    organization = serializers.IntegerField()

    plan = serializers.PrimaryKeyRelatedField(
        queryset=Plan.objects.filter(is_active=True)
    )

    def validate_organization(self, value):
        user = self.context["request"].user

        is_owner = Organization.objects.filter(
            id=value,
            owner=user,
        ).exists()

        if not is_owner:
            raise serializers.ValidationError(
                "Only the organization owner can purchase or change a subscription."
            )

        return value

    def validate(self, attrs):
        plan = attrs["plan"]

        if plan.price < 0:
            raise serializers.ValidationError({
                "plan": "Plan price cannot be negative."
            })

        if plan.duration_days <= 0:
            raise serializers.ValidationError({
                "plan": "Plan duration must be greater than zero."
            })

        return attrs
