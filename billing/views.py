
from datetime import datetime, timedelta

import stripe

from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from decouple import config

from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.models import Organization

from .models import Plan, Subscription, BillingRecord
from .serializers import (
    PlanSerializer,
    SubscriptionSerializer,
    BillingRecordSerializer,
    SubscriptionRequestSerializer,
)


def get_stripe_value(obj, key, default=None):
    """Safely read a value from a Stripe object or dictionary."""
    if isinstance(obj, dict):
        return obj.get(key, default)

    return getattr(obj, key, default)


def get_stripe_period_end(stripe_subscription, plan):
    """Get the current billing period end from Stripe."""
    period_end = get_stripe_value(
        stripe_subscription,
        "current_period_end",
    )

    if period_end:
        return datetime.fromtimestamp(
            period_end,
            tz=timezone.get_current_timezone(),
        )

    return timezone.now() + timedelta(days=plan.duration_days)


def activate_paid_subscription(subscription, billing_record, session):
    """Activate a paid subscription only after Stripe confirms payment."""

    now = timezone.now()

    stripe_subscription_id = get_stripe_value(
        session,
        "subscription",
    )

    stripe_customer_id = get_stripe_value(
        session,
        "customer",
    )

    if not stripe_subscription_id:
        return

    payment_status = get_stripe_value(
        session,
        "payment_status",
    )

    if payment_status not in ["paid", "no_payment_required"]:
        return

    stripe_subscription = stripe.Subscription.retrieve(
        stripe_subscription_id
    )

    period_end = get_stripe_period_end(
        stripe_subscription,
        subscription.plan,
    )

    with transaction.atomic():
        subscription = Subscription.objects.select_for_update().get(
            id=subscription.id
        )

        if (
            subscription.status == "active"
            and subscription.stripe_subscription_id
            == stripe_subscription_id
        ):
            return

        Subscription.objects.filter(
            organization=subscription.organization,
            status="active",
        ).exclude(
            id=subscription.id
        ).update(
            status="cancelled",
            updated_at=now,
        )

        subscription.status = "active"
        subscription.start_date = now
        subscription.end_date = period_end
        subscription.stripe_subscription_id = stripe_subscription_id
        subscription.stripe_customer_id = stripe_customer_id or ""
        subscription.save()

        billing_record.status = "paid"
        billing_record.payment_reference = (
            get_stripe_value(session, "payment_intent") or ""
        )
        billing_record.stripe_payment_intent_id = (
            get_stripe_value(session, "payment_intent") or ""
        )
        billing_record.stripe_checkout_session_id = (
            get_stripe_value(session, "id") or ""
        )
        billing_record.save()


class PlanListView(generics.ListAPIView):
    """List available subscription plans."""

    serializer_class = PlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Plan.objects.filter(is_active=True)


class SubscriptionListView(generics.ListAPIView):
    """List subscriptions accessible to the user."""

    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Subscription.objects.filter(
                Q(organization__owner=self.request.user)
                | Q(organization__memberships__user=self.request.user)
            )
            .distinct()
            .select_related("organization", "plan")
        )


class BillingRecordListView(generics.ListAPIView):
    """List billing records accessible to the user."""

    serializer_class = BillingRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            BillingRecord.objects.filter(
                Q(organization__owner=self.request.user)
                | Q(organization__memberships__user=self.request.user)
            )
            .distinct()
            .select_related(
                "organization",
                "subscription",
                "subscription__plan",
            )
        )


class SubscriptionRequestView(generics.CreateAPIView):
    """
    Activate Free plans immediately.
    Resume existing pending Stripe Checkout sessions.
    Create a new Checkout session when the old session has expired.
    """

    serializer_class = SubscriptionRequestSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        organization_id = serializer.validated_data["organization"]
        plan = serializer.validated_data["plan"]
        now = timezone.now()

        stripe_secret_key = config("STRIPE_SECRET_KEY", default="")

        frontend_url = config(
            "FRONTEND_URL",
            default="http://localhost:5173",
        ).rstrip("/")

        is_free_plan = plan.price == 0

        if not is_free_plan and not stripe_secret_key:
            return Response(
                {"detail": "Stripe is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        stripe.api_key = stripe_secret_key

        with transaction.atomic():
            organization = Organization.objects.select_for_update().get(
                id=organization_id,
                owner=request.user,
            )

            active_subscriptions = Subscription.objects.filter(
                organization=organization,
                status="active",
            ).filter(
                Q(end_date__isnull=True) | Q(end_date__gt=now)
            )

            active_paid = active_subscriptions.filter(
                plan__price__gt=0
            ).exists()

            active_any = active_subscriptions.exists()

            if plan.price > 0 and active_paid:
                raise ValidationError({
                    "detail": (
                        "This organization already has an active paid "
                        "subscription."
                    )
                })

            if is_free_plan and active_any:
                raise ValidationError({
                    "detail": (
                        "This organization already has an active subscription."
                    )
                })

            existing_pending = (
                Subscription.objects.select_for_update()
                .filter(
                    organization=organization,
                    status="pending",
                )
                .order_by("-created_at")
                .first()
            )

            if existing_pending:
                pending_billing = (
                    BillingRecord.objects.select_for_update()
                    .filter(subscription=existing_pending)
                    .order_by("-created_at")
                    .first()
                )

                checkout_session_id = (
                    pending_billing.stripe_checkout_session_id
                    if pending_billing
                    else ""
                )

                # Check existing Stripe Checkout session.
                if checkout_session_id and not is_free_plan:
                    try:
                        checkout_session = (
                            stripe.checkout.Session.retrieve(
                                checkout_session_id
                            )
                        )

                        session_status = get_stripe_value(
                            checkout_session,
                            "status",
                        )

                        payment_status = get_stripe_value(
                            checkout_session,
                            "payment_status",
                        )

                        # Payment already completed.
                        if session_status == "complete":
                            if payment_status in [
                                "paid",
                                "no_payment_required",
                            ]:
                                activate_paid_subscription(
                                    existing_pending,
                                    pending_billing,
                                    checkout_session,
                                )

                                existing_pending.refresh_from_db()

                                return Response(
                                    SubscriptionSerializer(
                                        existing_pending
                                    ).data,
                                    status=status.HTTP_200_OK,
                                )

                            return Response(
                                {
                                    "detail": (
                                        "Your payment is being processed. "
                                        "Please refresh your billing page."
                                    )
                                },
                                status=status.HTTP_200_OK,
                            )

                        # Resume the same Checkout for the same plan.
                        if (
                            session_status == "open"
                            and existing_pending.plan_id == plan.id
                        ):
                            checkout_url = get_stripe_value(
                                checkout_session,
                                "url",
                            )

                            if checkout_url:
                                return Response(
                                    {
                                        "checkout_url": checkout_url,
                                        "checkout_session_id": (
                                            checkout_session_id
                                        ),
                                        "subscription": (
                                            SubscriptionSerializer(
                                                existing_pending
                                            ).data
                                        ),
                                        "message": (
                                            "Existing checkout session "
                                            "resumed successfully."
                                        ),
                                    },
                                    status=status.HTTP_200_OK,
                                )

                        # Different plan: expire old open session.
                        elif session_status == "open":
                            stripe.checkout.Session.expire(
                                checkout_session_id
                            )

                    except stripe.StripeError:
                        raise ValidationError({
                            "detail": (
                                "Unable to verify your previous Stripe "
                                "checkout. Please try again."
                            )
                        })

                # Old session expired, missing, or belongs to another plan.
                existing_pending.status = "cancelled"
                existing_pending.save(
                    update_fields=["status", "updated_at"]
                )

                if pending_billing and pending_billing.status == "pending":
                    pending_billing.status = "failed"
                    pending_billing.save(
                        update_fields=["status"]
                    )

            # Create a new subscription.
            subscription = Subscription.objects.create(
                organization=organization,
                plan=plan,
                status="active" if is_free_plan else "pending",
                start_date=now if is_free_plan else None,
                end_date=(
                    now + timedelta(days=plan.duration_days)
                    if is_free_plan
                    else None
                ),
            )

            billing_record = BillingRecord.objects.create(
                organization=organization,
                subscription=subscription,
                amount=plan.price,
                currency="USD",
                status="paid" if is_free_plan else "pending",
                description=(
                    f"Free plan activated: {plan.name}"
                    if is_free_plan
                    else f"Stripe subscription checkout: {plan.name}"
                ),
            )

        # Free plan activation.
        if is_free_plan:
            return Response(
                SubscriptionSerializer(subscription).data,
                status=status.HTTP_201_CREATED,
            )

        # Create Stripe Checkout session.
        try:
            existing_customer_id = (
                Subscription.objects.filter(
                    organization=organization,
                )
                .exclude(stripe_customer_id="")
                .order_by("-created_at")
                .values_list("stripe_customer_id", flat=True)
                .first()
            )

            if existing_customer_id:
                customer_id = existing_customer_id
            else:
                customer_data = {
                    "name": organization.name,
                    "metadata": {
                        "organization_id": str(organization.id),
                    },
                }

                if request.user.email:
                    customer_data["email"] = request.user.email

                customer = stripe.Customer.create(**customer_data)
                customer_id = customer.id

            metadata = {
                "organization_id": str(organization.id),
                "plan_id": str(plan.id),
                "subscription_id": str(subscription.id),
                "billing_record_id": str(billing_record.id),
            }

            checkout_session = stripe.checkout.Session.create(
                customer=customer_id,
                mode="subscription",
                line_items=[
                    {
                        "price_data": {
                            "currency": "usd",
                            "product_data": {
                                "name": f"FlowPilot AI - {plan.name}",
                                "description": (
                                    plan.description
                                    or f"{plan.name} monthly subscription"
                                ),
                            },
                            "unit_amount": int(plan.price * 100),
                            "recurring": {
                                "interval": "month",
                            },
                        },
                        "quantity": 1,
                    }
                ],
                metadata=metadata,
                subscription_data={
                    "metadata": metadata,
                },
                success_url=(
                    f"{frontend_url}/billing"
                    "?payment=success"
                    "&session_id={CHECKOUT_SESSION_ID}"
                ),
                cancel_url=(
                    f"{frontend_url}/billing?payment=cancelled"
                ),
            )

            subscription.stripe_customer_id = customer_id
            subscription.save(
                update_fields=["stripe_customer_id", "updated_at"]
            )

            billing_record.stripe_checkout_session_id = (
                checkout_session.id
            )
            billing_record.save(
                update_fields=["stripe_checkout_session_id"]
            )

            return Response(
                {
                    "checkout_url": checkout_session.url,
                    "checkout_session_id": checkout_session.id,
                    "subscription": SubscriptionSerializer(
                        subscription
                    ).data,
                    "message": "Stripe Checkout session created successfully.",
                },
                status=status.HTTP_201_CREATED,
            )

        except stripe.StripeError:
            subscription.status = "cancelled"
            subscription.save(
                update_fields=["status", "updated_at"]
            )

            billing_record.status = "failed"
            billing_record.save(update_fields=["status"])

            return Response(
                {
                    "detail": (
                        "Unable to create Stripe Checkout session. "
                        "Please try again."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


@csrf_exempt
@require_POST
def stripe_webhook(request):
    """Verify Stripe webhook signatures and process payment events."""

    webhook_secret = config(
        "STRIPE_WEBHOOK_SECRET",
        default="",
    )

    stripe_secret_key = config(
        "STRIPE_SECRET_KEY",
        default="",
    )

    if not webhook_secret or not stripe_secret_key:
        return JsonResponse(
            {"detail": "Stripe webhook is not configured."},
            status=503,
        )

    stripe.api_key = stripe_secret_key

    signature = request.headers.get("Stripe-Signature")

    if not signature:
        return JsonResponse(
            {"detail": "Missing Stripe signature."},
            status=400,
        )

    try:
        event = stripe.Webhook.construct_event(
            request.body,
            signature,
            webhook_secret,
        )

    except (ValueError, stripe.SignatureVerificationError):
        return JsonResponse(
            {"detail": "Invalid Stripe webhook signature or payload."},
            status=400,
        )

    event_type = event["type"]
    event_data = event["data"]["object"]

    try:
        if event_type == "checkout.session.completed":
            session = event_data

            if get_stripe_value(session, "mode") != "subscription":
                return JsonResponse({"received": True})

            payment_status = get_stripe_value(
                session,
                "payment_status",
            )

            if payment_status not in [
                "paid",
                "no_payment_required",
            ]:
                return JsonResponse({"received": True})

            metadata = get_stripe_value(
                session,
                "metadata",
                {},
            ) or {}

            subscription_id = get_stripe_value(
                metadata,
                "subscription_id",
            )

            if not subscription_id:
                return JsonResponse(
                    {"detail": "Subscription reference missing."},
                    status=400,
                )

            subscription = Subscription.objects.select_related(
                "organization",
                "plan",
            ).get(id=subscription_id)

            billing_record = BillingRecord.objects.get(
                subscription=subscription,
                stripe_checkout_session_id=get_stripe_value(
                    session,
                    "id",
                ),
            )

            activate_paid_subscription(
                subscription,
                billing_record,
                session,
            )

        elif event_type == "invoice.paid":
            invoice = event_data

            stripe_subscription_id = get_stripe_value(
                invoice,
                "subscription",
            )

            if not stripe_subscription_id:
                return JsonResponse({"received": True})

            subscription = Subscription.objects.filter(
                stripe_subscription_id=stripe_subscription_id,
            ).select_related(
                "organization",
                "plan",
            ).first()

            if not subscription:
                return JsonResponse({"received": True})

            invoice_id = get_stripe_value(invoice, "id")

            billing_record, created = BillingRecord.objects.get_or_create(
                stripe_invoice_id=invoice_id,
                defaults={
                    "organization": subscription.organization,
                    "subscription": subscription,
                    "amount": (
                        get_stripe_value(invoice, "amount_paid", 0) / 100
                    ),
                    "currency": (
                        get_stripe_value(invoice, "currency", "usd").upper()
                    ),
                    "status": "paid",
                    "description": (
                        f"Monthly subscription payment: "
                        f"{subscription.plan.name}"
                    ),
                    "payment_reference": invoice_id or "",
                    "stripe_payment_intent_id": (
                        get_stripe_value(invoice, "payment_intent") or ""
                    ),
                },
            )

            if not created and billing_record.status != "paid":
                billing_record.status = "paid"
                billing_record.save(update_fields=["status"])

            period_end = get_stripe_value(invoice, "period_end")

            if period_end:
                subscription.end_date = datetime.fromtimestamp(
                    period_end,
                    tz=timezone.get_current_timezone(),
                )
                subscription.status = "active"
                subscription.save(
                    update_fields=[
                        "end_date",
                        "status",
                        "updated_at",
                    ]
                )

        elif event_type == "invoice.payment_failed":
            invoice = event_data

            stripe_subscription_id = get_stripe_value(
                invoice,
                "subscription",
            )

            subscription = Subscription.objects.filter(
                stripe_subscription_id=stripe_subscription_id,
            ).select_related(
                "organization",
                "plan",
            ).first()

            if subscription:
                invoice_id = get_stripe_value(invoice, "id")

                BillingRecord.objects.get_or_create(
                    stripe_invoice_id=invoice_id,
                    defaults={
                        "organization": subscription.organization,
                        "subscription": subscription,
                        "amount": (
                            get_stripe_value(invoice, "amount_due", 0) / 100
                        ),
                        "currency": (
                            get_stripe_value(invoice, "currency", "usd").upper()
                        ),
                        "status": "failed",
                        "description": (
                            f"Failed monthly payment: "
                            f"{subscription.plan.name}"
                        ),
                        "payment_reference": invoice_id or "",
                    },
                )

        elif event_type in [
            "checkout.session.expired",
            "checkout.session.async_payment_failed",
        ]:
            session = event_data

            billing_record = BillingRecord.objects.filter(
                stripe_checkout_session_id=get_stripe_value(
                    session,
                    "id",
                ),
                status="pending",
            ).select_related("subscription").first()

            if billing_record:
                billing_record.status = "failed"
                billing_record.save(update_fields=["status"])

                if billing_record.subscription:
                    billing_record.subscription.status = "cancelled"
                    billing_record.subscription.save(
                        update_fields=["status", "updated_at"]
                    )

        elif event_type == "customer.subscription.deleted":
            stripe_subscription_id = get_stripe_value(
                event_data,
                "id",
            )

            Subscription.objects.filter(
                stripe_subscription_id=stripe_subscription_id,
            ).update(
                status="cancelled",
                updated_at=timezone.now(),
            )

    except (Subscription.DoesNotExist, BillingRecord.DoesNotExist):
        return JsonResponse(
            {"detail": "Related billing record or subscription not found."},
            status=404,
        )

    except stripe.StripeError:
        return JsonResponse(
            {"detail": "Stripe API error while processing webhook."},
            status=502,
        )

    return JsonResponse({"received": True})
