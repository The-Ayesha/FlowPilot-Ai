import hashlib
import logging
import secrets
from datetime import timedelta
from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone

from allauth.socialaccount.adapter import DefaultSocialAccountAdapter

from .models import OAuthLoginCode

logger = logging.getLogger(__name__)


class FlowPilotSocialAccountAdapter(DefaultSocialAccountAdapter):

    def _set_oauth_callback(self, request, sociallogin):
        oauth_requested = (
            request.session.get("flowpilot_google_oauth_requested")
            or request.session.get("flowpilot_github_oauth_requested")
        )

        if not oauth_requested:
            return

        user = sociallogin.user

        if not user or not user.is_active:
            return

        raw_code = secrets.token_urlsafe(32)
        code_hash = hashlib.sha256(
            raw_code.encode("utf-8")
        ).hexdigest()

        OAuthLoginCode.objects.create(
            user=user,
            code_hash=code_hash,
            expires_at=timezone.now() + timedelta(minutes=2),
        )

        callback_url = (
            f"{settings.FRONTEND_URL.rstrip('/')}/oauth/callback"
            f"?{urlencode({'code': raw_code})}"
        )

        sociallogin.state["next"] = callback_url

        request.session.pop(
            "flowpilot_google_oauth_requested",
            None,
        )
        request.session.pop(
            "flowpilot_github_oauth_requested",
            None,
        )
        request.session.save()

    def pre_social_login(self, request, sociallogin):

        if sociallogin.is_existing:
            self._set_oauth_callback(request, sociallogin)
            return

        email = (sociallogin.user.email or "").strip()

        if email:
            User = get_user_model()

            existing_user = User.objects.filter(
                email__iexact=email
            ).first()

            if existing_user:
                from allauth.core.exceptions import ImmediateHttpResponse
                from django.shortcuts import redirect

                raise ImmediateHttpResponse(
                    redirect(
                        f"{settings.FRONTEND_URL.rstrip('/')}"
                        "/login?error=account_exists"
                    )
                )

    def save_user(self, request, sociallogin, form=None):

        user = super().save_user(
            request,
            sociallogin,
            form=form,
        )

        self._set_oauth_callback(request, sociallogin)

        return user

    def on_authentication_error(
        self,
        request,
        provider,
        error=None,
        exception=None,
        extra_context=None,
    ):
        logger.error(
            "SOCIAL LOGIN ERROR provider=%s error=%s exception=%r",
            provider,
            error,
            exception,
            exc_info=exception,
        )

        return super().on_authentication_error(
            request,
            provider,
            error=error,
            exception=exception,
            extra_context=extra_context,
        )