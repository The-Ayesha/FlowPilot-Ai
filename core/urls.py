
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    OrganizationViewSet,
    OrganizationMembershipViewSet,
    ProjectViewSet,
    home,
)


router = DefaultRouter()

router.register(
    r"organizations",
    OrganizationViewSet,
    basename="organization"
)

router.register(
    r"organization-members",
    OrganizationMembershipViewSet,
    basename="organization-membership"
)

router.register(
    r"projects",
    ProjectViewSet,
    basename="project"
)


urlpatterns = [
    path("", home, name="home"),
    path("api/", include(router.urls)),
]
