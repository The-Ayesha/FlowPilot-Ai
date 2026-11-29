import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from allauth.account.adapter import DefaultAccountAdapter

from .models import OAuthLoginCode


class FlowPilotAccountAdapter(DefaultAccountAdapter):

    def _get_oauth_callback_url(self, request):
        google_requested = request.session.pop(
            "flowpilot_google_oauth_requested",
            False,
        )

        github_requested = request.session.pop(
            "flowpilot_github_oauth_requested",
            False,
        )

        oauth_requested = google_requested or github_requested

        if not oauth_requested:
            return None

        user = request.user

        if not user.is_authenticated or not user.is_active:
            return f"{settings.FRONTEND_URL.rstrip('/')}/login"

        if not user.socialaccount_set.exists():
            return f"{settings.FRONTEND_URL.rstrip('/')}/login"

        raw_code = secrets.token_urlsafe(32)
        code_hash = hashlib.sha256(
            raw_code.encode("utf-8")
        ).hexdigest()

        OAuthLoginCode.objects.create(
            user=user,
            code_hash=code_hash,
            expires_at=timezone.now() + timedelta(minutes=2),
        )

        return (
            f"{settings.FRONTEND_URL.rstrip('/')}"
            f"/oauth/callback?code={raw_code}"
        )

    def get_login_redirect_url(self, request):
        callback_url = self._get_oauth_callback_url(request)

        if callback_url:
            return callback_url

        return super().get_login_redirect_url(request)

    def get_signup_redirect_url(self, request):
        callback_url = self._get_oauth_callback_url(request)

        if callback_url:
            return callback_url

        return super().get_signup_redirect_url(request)