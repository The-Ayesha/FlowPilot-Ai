
from django.conf import settings
from django.contrib.auth import get_user_model, password_validation
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import EmailMultiAlternatives
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import (
    RegisterSerializer,
    UserProfileSerializer,
    EmailLoginSerializer,
)
from .models import UserProfile, EmailVerificationToken
from urllib.parse import urlencode
import hashlib

from django.db import transaction
from django.shortcuts import redirect
from django.utils import timezone

from allauth.socialaccount.adapter import DefaultSocialAccountAdapter

from .models import OAuthLoginCode
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]



class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        token = request.data.get("token")
        code = request.data.get("code")

        verification = None

        if token:
            verification = (
                EmailVerificationToken.objects
                .select_related("user")
                .filter(token=token)
                .first()
            )
        elif code:
            code = str(code).strip()

            if not code.isdigit() or len(code) != 4:
                return Response(
                    {"detail": "Enter a valid 4-digit verification code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            verification = (
                EmailVerificationToken.objects
                .select_related("user")
                .filter(verification_code=code)
                .first()
            )
        else:
            return Response(
                {"detail": "A verification token or code is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if verification is None:
            return Response(
                {"detail": "Invalid verification token or code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = verification.user

        if user.is_active:
            verification.delete()
            return Response(
                {"detail": "Email is already verified."},
                status=status.HTTP_200_OK,
            )

        user.is_active = True
        user.save(update_fields=["is_active"])
        verification.delete()

        return Response(
            {
                "detail": (
                    "Email verified successfully. You can now log in."
                )
            },
            status=status.HTTP_200_OK,
        )

class EmailLoginView(generics.GenericAPIView):
    serializer_class = EmailLoginSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return Response(serializer.validated_data)


class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, created = UserProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()

            return Response(
                {"detail": "Logout successful."},
                status=status.HTTP_200_OK,
            )

        except Exception:
            return Response(
                {"detail": "Invalid refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_password = request.data.get("current_password")
        new_password = request.data.get("new_password")

        if not current_password or not new_password:
            return Response(
                {
                    "detail": (
                        "Current password and new password are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user

        if not user.check_password(current_password):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            password_validation.validate_password(
                new_password,
                user=user,
            )
        except ValidationError as exc:
            return Response(
                {"detail": list(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {"detail": "Password changed successfully."},
            status=status.HTTP_200_OK,
        )


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()
        User = get_user_model()

        message = (
            "If an account exists with this email, "
            "a password reset link will be sent."
        )

        if not email:
            return Response(
                {"detail": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()

        # Do not reveal whether an email is registered.
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            frontend_url = getattr(
                settings,
                "FRONTEND_URL",
                "http://localhost:5173",
            ).rstrip("/")

            reset_link = (
                f"{frontend_url}/reset-password"
                f"?uid={uid}&token={token}"
            )

            subject = "Reset your FlowPilot AI password"

            text_message = (
                "Hello,\n\n"
                "We received a request to reset your "
                "FlowPilot AI account password.\n\n"
                "Open this link to reset your password:\n"
                f"{reset_link}\n\n"
                "If you did not request this, you can safely "
                "ignore this email.\n\n"
                "Regards,\n"
                "FlowPilot AI Team"
            )

            html_message = f"""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport"
                      content="width=device-width, initial-scale=1.0">
                <title>Reset your FlowPilot AI password</title>
            </head>

            <body style="
                margin: 0;
                padding: 0;
                background-color: #f4f7fb;
                font-family: Arial, Helvetica, sans-serif;
            ">

                <div style="
                    max-width: 600px;
                    margin: 40px auto;
                    background-color: #ffffff;
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
                ">

                    <!-- Header: same as verification email -->
                    <div style="
                        background-color: #2563eb;
                        padding: 28px;
                        text-align: center;
                    ">
                        <h1 style="
                            color: #ffffff;
                            margin: 0;
                            font-size: 28px;
                            font-weight: 700;
                        ">
                            FlowPilot AI
                        </h1>
                    </div>

                    <!-- Content -->
                    <div style="padding: 35px;">

                        <h2 style="
                            color: #1f2937;
                            margin-top: 0;
                            margin-bottom: 20px;
                            font-size: 23px;
                        ">
                            Reset your password
                        </h2>

                        <p style="
                            color: #4b5563;
                            font-size: 16px;
                            line-height: 1.6;
                        ">
                            Hello,
                        </p>

                        <p style="
                            color: #4b5563;
                            font-size: 16px;
                            line-height: 1.6;
                        ">
                            We received a request to reset the password
                            for your <strong>FlowPilot AI</strong> account.
                        </p>

                        <p style="
                            color: #4b5563;
                            font-size: 16px;
                            line-height: 1.6;
                        ">
                            Click the button below to choose a new password.
                        </p>

                        <!-- Reset Password Button -->
                        <div style="
                            margin: 30px 0;
                            text-align: center;
                        ">
                            <a href="{reset_link}" style="
                                display: inline-block;
                                padding: 14px 28px;
                                background-color: #2563eb;
                                color: #ffffff;
                                text-decoration: none;
                                font-size: 16px;
                                font-weight: bold;
                                border-radius: 8px;
                            ">
                                Reset Password
                            </a>
                        </div>

                        <p style="
                            color: #6b7280;
                            font-size: 14px;
                            line-height: 1.6;
                        ">
                            If you did not request a password reset,
                            you can safely ignore this email.
                            Your password will not change unless you
                            complete the reset process.
                        </p>

                        <p style="
                            color: #4b5563;
                            font-size: 15px;
                            line-height: 1.6;
                            margin-top: 30px;
                        ">
                            Regards,<br>
                            <strong>FlowPilot AI Team</strong>
                        </p>

                    </div>

                    <!-- Footer: same as verification email -->
                    <div style="
                        background-color: #f8fafc;
                        padding: 18px;
                        text-align: center;
                        border-top: 1px solid #eef2f7;
                    ">
                        <p style="
                            margin: 0;
                            color: #94a3b8;
                            font-size: 12px;
                        ">
                            © FlowPilot AI. All rights reserved.
                        </p>
                    </div>

                </div>

            </body>
            </html>
            """

            try:
                email_message = EmailMultiAlternatives(
                    subject=subject,
                    body=text_message,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[user.email],
                )

                email_message.attach_alternative(
                    html_message,
                    "text/html",
                )

                email_message.send(fail_silently=False)

            except Exception:
                return Response(
                    {
                        "detail": (
                            "Unable to send the reset email right now. "
                            "Please try again later."
                        )
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        return Response(
            {"detail": message},
            status=status.HTTP_200_OK,
        )


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        new_password = request.data.get("new_password")

        if not uid or not token or not new_password:
            return Response(
                {
                    "detail": (
                        "UID, token and new password are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id)
        except (
            ValueError,
            TypeError,
            OverflowError,
            UnicodeDecodeError,
            User.DoesNotExist,
        ):
            return Response(
                {"detail": "Invalid or expired password reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"detail": "Invalid or expired password reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            password_validation.validate_password(
                new_password,
                user=user,
            )
        except ValidationError as exc:
            return Response(
                {"detail": list(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {
                "detail": (
                    "Password reset successfully. You can now log in."
                )
            },
            status=status.HTTP_200_OK,
        )



class GoogleOAuthStartView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        request.session["flowpilot_google_oauth_requested"] = True
        request.session.save()

        callback_url = (
            f"{settings.FRONTEND_URL.rstrip('/')}/oauth/callback"
        )

        query = urlencode({"next": callback_url})

        return redirect(
            f"/accounts/google/login/?{query}"
        )

class OAuthCodeExchangeView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        code = request.data.get("code")

        if not isinstance(code, str) or not code.strip():
            return Response(
                {"detail": "OAuth code is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        code_hash = hashlib.sha256(
            code.encode("utf-8")
        ).hexdigest()

        with transaction.atomic():
            try:
                login_code = (
                    OAuthLoginCode.objects
                    .select_for_update()
                    .select_related("user")
                    .get(code_hash=code_hash)
                )
            except OAuthLoginCode.DoesNotExist:
                return Response(
                    {"detail": "Invalid or expired OAuth code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if (
                login_code.used_at is not None
                or login_code.expires_at <= timezone.now()
                or not login_code.user.is_active
            ):
                return Response(
                    {"detail": "Invalid or expired OAuth code."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            login_code.used_at = timezone.now()
            login_code.save(update_fields=["used_at"])

            refresh = RefreshToken.for_user(login_code.user)

            return Response(
                {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
                status=status.HTTP_200_OK,
            )
class GitHubOAuthStartView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        request.session["flowpilot_github_oauth_requested"] = True
        request.session.save()

        callback_url = (
            f"{settings.FRONTEND_URL.rstrip('/')}/oauth/callback"
        )

        query = urlencode({"next": callback_url})

        return redirect(
            f"/accounts/github/login/?{query}"
        )