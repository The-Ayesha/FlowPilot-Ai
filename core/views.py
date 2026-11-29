
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated, BasePermission
from rest_framework.exceptions import PermissionDenied, ValidationError

from billing.models import Plan, Subscription
from .models import Organization, OrganizationMembership, Project
from .serializers import (
    OrganizationSerializer,
    OrganizationMembershipSerializer,
    ProjectSerializer,
)


def home(request):
    return JsonResponse({
        "project": "FlowPilot AI",
        "status": "running",
        "message": "FlowPilot AI backend is working successfully!"
    })


# =========================================================
# ACCOUNT PLAN HELPER
# =========================================================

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
        plan_priority = {
            "free": 1,
            "pro": 2,
            "business": 3,
        }

        return max(
            active_plans,
            key=lambda plan: plan_priority.get(
                plan.name.lower(), 0
            ),
        )

    return Plan.objects.filter(
        name__iexact="Free",
        is_active=True
    ).first()


# =========================================================
# ORGANIZATION ROLE HELPERS
# =========================================================

def get_organization_role(user, organization):
    """
    Return the user's effective role in an organization.
    The organization owner always has the Owner role.
    """

    if organization.owner_id == user.id:
        return "owner"

    membership = OrganizationMembership.objects.filter(
        user=user,
        organization=organization
    ).first()

    if membership:
        return membership.role

    return None


def user_can_access_organization(user, organization):
    return get_organization_role(user, organization) is not None


def user_can_manage_organization(user, organization):
    return get_organization_role(
        user, organization
    ) in ["owner", "admin"]


# =========================================================
# RBAC PERMISSION CLASSES
# =========================================================

class OrganizationOwnerPermission(BasePermission):
    """
    Only Owner can update or delete an organization.
    Members can access organization details.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return user_can_access_organization(
                request.user, obj
            )

        return obj.owner_id == request.user.id


class ProjectRBACPermission(BasePermission):
    """
    Owner/Admin can manage projects.
    Members have read-only access.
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
# ORGANIZATION VIEWSET
# =========================================================

class OrganizationViewSet(viewsets.ModelViewSet):

    serializer_class = OrganizationSerializer
    permission_classes = [
        IsAuthenticated,
        OrganizationOwnerPermission
    ]

    def get_queryset(self):
        return Organization.objects.filter(
            Q(owner=self.request.user)
            | Q(memberships__user=self.request.user)
        ).distinct()

    @transaction.atomic
    def perform_create(self, serializer):

        user = self.request.user

        User = get_user_model()

        User.objects.select_for_update().get(
            pk=user.pk
        )

        plan = get_account_plan(user)

        if not plan:
            raise ValidationError(
                "The Free plan is not configured. "
                "Please contact support."
            )

        organization_limits = {
            "free": 1,
            "pro": 2,
            "business": 0,
        }

        max_organizations = organization_limits.get(
            plan.name.lower(), 1
        )

        current_organization_count = Organization.objects.filter(
            owner=user
        ).count()

        if (
            max_organizations > 0
            and current_organization_count >= max_organizations
        ):
            raise ValidationError(
                f"Your {plan.name} plan allows a maximum of "
                f"{max_organizations} organization(s). "
                "Please upgrade your plan to create more organizations."
            )

        organization = serializer.save(owner=user)

        free_plan = Plan.objects.filter(
            name__iexact="Free",
            is_active=True
        ).first()

        if not free_plan:
            raise ValidationError(
                "Active Free plan is not available."
            )

        now = timezone.now()

        Subscription.objects.get_or_create(
            organization=organization,
            defaults={
                "plan": free_plan,
                "status": "active",
                "start_date": now,
                "end_date": now + timedelta(
                    days=free_plan.duration_days
                ),
            }
        )

    def perform_update(self, serializer):
        organization = self.get_object()

        if organization.owner_id != self.request.user.id:
            raise PermissionDenied(
                "Only the organization owner can update this organization."
            )

        serializer.save()

    def perform_destroy(self, instance):
        if instance.owner_id != self.request.user.id:
            raise PermissionDenied(
                "Only the organization owner can delete this organization."
            )

        instance.delete()


# =========================================================
# ORGANIZATION MEMBERSHIP VIEWSET
# =========================================================

class OrganizationMembershipViewSet(viewsets.ModelViewSet):

    serializer_class = OrganizationMembershipSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        queryset = OrganizationMembership.objects.filter(
            Q(organization__owner=self.request.user)
            | Q(organization__memberships__user=self.request.user)
        ).select_related(
            "user", "organization"
        ).distinct()

        organization_id = self.request.query_params.get(
            "organization_id"
        )

        if organization_id:
            queryset = queryset.filter(
                organization_id=organization_id
            )

        return queryset

    def perform_create(self, serializer):

        organization_id = self.request.data.get(
            "organization_id"
        )

        user_id = self.request.data.get("user_id")

        if not organization_id or not user_id:
            raise ValidationError(
                "organization_id and user_id are required."
            )

        organization = Organization.objects.filter(
            pk=organization_id
        ).first()

        if not organization:
            raise ValidationError(
                "Organization not found."
            )

        role = get_organization_role(
            self.request.user, organization
        )

        if role not in ["owner", "admin"]:
            raise PermissionDenied(
                "Only Owner or Admin can add organization members."
            )

        requested_role = serializer.validated_data.get(
            "role", OrganizationMembership.Role.MEMBER
        )

        if requested_role not in [
            OrganizationMembership.Role.ADMIN,
            OrganizationMembership.Role.MEMBER,
        ]:
            raise ValidationError(
                "Invalid organization role."
            )

        # Only Owner can assign Admin role.
        if (
            requested_role == OrganizationMembership.Role.ADMIN
            and role != "owner"
        ):
            raise PermissionDenied(
                "Only the Owner can assign the Admin role."
            )

        User = get_user_model()

        member_user = User.objects.filter(
            pk=user_id
        ).first()

        if not member_user:
            raise ValidationError(
                "User not found."
            )

        if member_user.pk == organization.owner_id:
            raise ValidationError(
                "The organization owner cannot be added as a member."
            )

        if OrganizationMembership.objects.filter(
            organization=organization,
            user=member_user
        ).exists():
            raise ValidationError(
                "This user is already a member of the organization."
            )

        serializer.save(
            user=member_user,
            organization=organization
        )

    def perform_update(self, serializer):

        membership = self.get_object()

        role = get_organization_role(
            self.request.user,
            membership.organization
        )

        if role != "owner":
            raise PermissionDenied(
                "Only the Owner can change member roles."
            )

        new_role = serializer.validated_data.get(
            "role", membership.role
        )

        if new_role not in [
            OrganizationMembership.Role.ADMIN,
            OrganizationMembership.Role.MEMBER,
        ]:
            raise ValidationError(
                "Invalid organization role."
            )

        serializer.save()

    def perform_destroy(self, instance):

        role = get_organization_role(
            self.request.user,
            instance.organization
        )

        if role == "owner":
            instance.delete()
            return

        if (
            role == "admin"
            and instance.role == OrganizationMembership.Role.MEMBER
        ):
            instance.delete()
            return

        raise PermissionDenied(
            "You do not have permission to remove this member."
        )


# =========================================================
# PROJECT VIEWSET
# =========================================================

class ProjectViewSet(viewsets.ModelViewSet):

    serializer_class = ProjectSerializer
    permission_classes = [
        IsAuthenticated,
        ProjectRBACPermission
    ]

    def get_queryset(self):

        return Project.objects.filter(
            Q(organization__owner=self.request.user)
            | Q(
                organization__memberships__user=self.request.user
            )
        ).select_related(
            "organization"
        ).distinct()

    def perform_create(self, serializer):

        organization = serializer.validated_data.get(
            "organization"
        )

        if not organization:
            raise ValidationError(
                "Organization is required."
            )

        if not user_can_manage_organization(
            self.request.user, organization
        ):
            raise PermissionDenied(
                "Only Owner or Admin can create projects."
            )

        serializer.save()
