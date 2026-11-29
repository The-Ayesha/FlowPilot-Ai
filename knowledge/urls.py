from django.urls import include, path

from rest_framework.routers import DefaultRouter

from .views import (
    KnowledgeBaseViewSet,
    KnowledgeSourceViewSet,
)


router = DefaultRouter()

router.register(
    r"sources",
    KnowledgeSourceViewSet,
    basename="knowledge-source",
)

router.register(
    r"",
    KnowledgeBaseViewSet,
    basename="knowledge-base",
)


urlpatterns = [
    path(
        "",
        include(router.urls),
    ),
]