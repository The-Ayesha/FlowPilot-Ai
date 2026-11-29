from django.urls import include, path

from rest_framework.routers import DefaultRouter

from .views import AgentChatView, AgentViewSet, AgentWidgetChatView

from knowledge.views import (
    AgentKnowledgeView,
    AgentKnowledgeTextView,
    AgentKnowledgeURLView,
    AgentKnowledgeDocumentView,
)


router = DefaultRouter()

router.register(r"", AgentViewSet, basename="agent")


urlpatterns = [
    path(
        "<int:agent_id>/chat/",
        AgentChatView.as_view(),
        name="agent-chat",
    ),
    path(
        "widget/<uuid:widget_key>/chat/",
         AgentWidgetChatView.as_view(),
         name="agent-widget-chat",
    ),

    path(
        "<int:agent_id>/knowledge/",
        AgentKnowledgeView.as_view(),
        name="agent-knowledge",
    ),

    path(
        "<int:agent_id>/knowledge/text/",
        AgentKnowledgeTextView.as_view(),
        name="agent-knowledge-text",
    ),

    path(
        "<int:agent_id>/knowledge/url/",
        AgentKnowledgeURLView.as_view(),
        name="agent-knowledge-url",
    ),

    path(
        "<int:agent_id>/knowledge/documents/",
        AgentKnowledgeDocumentView.as_view(),
        name="agent-knowledge-document",
    ),

    path(
        "",
        include(router.urls),
    ),
]