
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)
from django.conf import settings
from django.conf.urls.static import static

from accounts.views import UserProfileView
from knowledge.views import DocumentViewSet
from agents.views import AgentWidgetPageView


urlpatterns = [
    path("admin/", admin.site.urls),

    # Core / Organizations
    path("", include("core.urls")),

    # Public Agent Widget
    path(
        "widget/<uuid:widget_key>/",
        AgentWidgetPageView.as_view(),
        name="agent-widget-page",
    ),

    # Authentication
    path("api/auth/", include("accounts.urls")),
    path("accounts/", include("allauth.urls")),

    # User Profile
    path(
        "api/users/me/",
        UserProfileView.as_view(),
        name="user-profile",
    ),

    # Agents
    path(
        "api/agents/",
        include("agents.urls"),
    ),

    # Knowledge Base
    path(
        "api/knowledge/",
        include("knowledge.urls"),
    ),

    # Documents
    path(
        "api/documents/",
        DocumentViewSet.as_view({
            "get": "list",
            "post": "create",
        }),
        name="document-list",
    ),

    path(
        "api/documents/<int:pk>/",
        DocumentViewSet.as_view({
            "get": "retrieve",
            "put": "update",
            "patch": "partial_update",
            "delete": "destroy",
        }),
        name="document-detail",
    ),

    # Conversations
    path(
        "api/conversations/",
        include("conversations.urls"),
    ),

    # Usage
    path(
        "api/usage/",
        include("usage.urls"),
    ),

    # Billing + Stripe Webhook
    path(
        "api/billing/",
        include("billing.urls"),
    ),

    # API Documentation
    path(
        "api/schema/",
        SpectacularAPIView.as_view(),
        name="schema",
    ),

    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]


# Development Media Files
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )
