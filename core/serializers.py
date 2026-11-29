
from rest_framework import serializers
from .models import Organization, OrganizationMembership, Project


class OrganizationSerializer(serializers.ModelSerializer):
    user_role = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "owner",
            "user_role",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "owner",
            "user_role",
            "created_at",
            "updated_at",
        ]

    def get_user_role(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return None

        if obj.owner_id == request.user.id:
            return "owner"

        membership = OrganizationMembership.objects.filter(
            organization=obj,
            user=request.user
        ).only("role").first()

        return membership.role if membership else None


class OrganizationMembershipSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True
    )
    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    class Meta:
        model = OrganizationMembership
        fields = [
            "id",
            "user",
            "username",
            "email",
            "organization",
            "role",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "organization",
            "created_at",
        ]


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = [
            "id",
            "organization",
            "name",
            "description",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]
