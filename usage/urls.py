from django.urls import path

from .views import UsageRecordListView


urlpatterns = [
    path(
        "",
        UsageRecordListView.as_view(),
        name="usage-list",
    ),
]