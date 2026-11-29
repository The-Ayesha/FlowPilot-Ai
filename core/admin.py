from django.contrib import admin

from .models import (
    Organization,
    OrganizationMembership,
    Project,
)


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "owner", "created_at")
    search_fields = ("name", "owner__email")
    list_filter = ("created_at",)


@admin.register(OrganizationMembership)
class OrganizationMembershipAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "organization",
        "user",
        "role",
        "created_at",
    )
    list_filter = ("role", "created_at")
    search_fields = (
        "organization__name",
        "user__username",
        "user__email",
    )


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "organization", "created_at")
    search_fields = ("name", "organization__name")
    list_filter = ("created_at",)
