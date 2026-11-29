
from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import UsageRecord
from .serializers import UsageRecordSerializer


class UsageRecordListView(generics.ListAPIView):
    """
    List usage records belonging to organizations
    owned by or accessible to the authenticated user.
    """

    serializer_class = UsageRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        return (
            UsageRecord.objects
            .filter(
                Q(organization__owner=user)
                | Q(organization__memberships__user=user)
            )
            .distinct()
            .select_related(
                "organization",
                "agent",
                "conversation",
            )
            .order_by("-created_at")
        )
