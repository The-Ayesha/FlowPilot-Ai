from django.urls import path

from .views import (
    PlanListView,
    SubscriptionListView,
    BillingRecordListView,
    SubscriptionRequestView,
    stripe_webhook,
)

urlpatterns = [
    path("plans/", PlanListView.as_view(), name="billing-plans"),

    path(
        "subscriptions/",
        SubscriptionListView.as_view(),
        name="billing-subscriptions",
    ),

    path(
        "history/",
        BillingRecordListView.as_view(),
        name="billing-history",
    ),

    path(
        "subscriptions/request/",
        SubscriptionRequestView.as_view(),
        name="billing-subscription-request",
    ),

    path(
        "webhook/stripe/",
        stripe_webhook,
        name="stripe-webhook",
    ),
]