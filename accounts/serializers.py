
import logging
import secrets

from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import EmailMultiAlternatives

from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile, EmailVerificationToken


logger = logging.getLogger(__name__)


class RegisterSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        write_only=True,
        max_length=255,
    )

    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    class Meta:
        model = User
        fields = [
            "name",
            "email",
            "password",
        ]

    def validate_email(self, value):
        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )

        return value

    def create(self, validated_data):
        name = validated_data.pop("name")
        email = validated_data["email"]
        password = validated_data["password"]

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=name,
            is_active=False,
        )

        try:
            verification = EmailVerificationToken.objects.create(
                user=user,
                token=secrets.token_urlsafe(32),
                verification_code=f"{secrets.randbelow(10000):04d}",
            )

            frontend_url = getattr(
                settings,
                "FRONTEND_URL",
                "http://localhost:5173",
            ).rstrip("/")

            verification_link = (
                f"{frontend_url}/verify-email"
                f"?token={verification.token}"
            )

            subject = "Verify your FlowPilot AI account"

            text_message = (
                f"Hello {name},\n\n"
                "Welcome to FlowPilot AI!\n\n"
                "Your 4-digit email verification code is:\n\n"
                f"{verification.verification_code}\n\n"
                "You can also verify your email by opening this link:\n"
                f"{verification_link}\n\n"
                "After verification, you can log in to your account.\n\n"
                "If you did not create this account, you can ignore "
                "this email.\n\n"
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
                <title>Verify your FlowPilot AI account</title>
            </head>
            <body style="
                margin: 0;
                padding: 24px;
                background-color: #f4f7fb;
                font-family: Arial, Helvetica, sans-serif;
            ">
                <div style="
                    max-width: 560px;
                    margin: 20px auto;
                    background-color: #ffffff;
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
                ">
                    <div style="
                        background-color: #2563eb;
                        padding: 28px;
                        text-align: center;
                    ">
                        <h1 style="
                            color: #ffffff;
                            margin: 0;
                            font-size: 28px;
                        ">
                            FlowPilot AI
                        </h1>
                    </div>

                    <div style="padding: 30px;">
                        <h2 style="color: #1f2937;">
                            Verify your email address
                        </h2>

                        <p style="color: #4b5563; line-height: 1.6;">
                            Hello <strong>{name}</strong>,
                        </p>

                        <p style="color: #4b5563; line-height: 1.6;">
                            Welcome to <strong>FlowPilot AI</strong>!
                            Use this 4-digit code to verify your email:
                        </p>

                        <div style="
                            margin: 24px 0;
                            padding: 20px;
                            background-color: #f1f5f9;
                            border: 1px solid #dbe3ec;
                            border-radius: 8px;
                            text-align: center;
                        ">
                            <span style="
                                font-size: 30px;
                                font-weight: bold;
                                letter-spacing: 8px;
                                color: #2563eb;
                            ">
                                {verification.verification_code}
                            </span>
                        </div>

                        <p style="color: #4b5563; line-height: 1.6;">
                            Or click the button below to verify your email:
                        </p>

                        <div style="
                            margin: 28px 0;
                            text-align: center;
                        ">
                            <a href="{verification_link}" style="
                                display: inline-block;
                                padding: 14px 26px;
                                background-color: #2563eb;
                                color: #ffffff;
                                text-decoration: none;
                                font-weight: bold;
                                border-radius: 8px;
                            ">
                                Verify Email
                            </a>
                        </div>

                        <p style="
                            color: #6b7280;
                            font-size: 14px;
                            line-height: 1.6;
                        ">
                            After verification, you can log in to your account.
                            If you did not create this account, ignore this email.
                        </p>

                        <p style="color: #4b5563; line-height: 1.6;">
                            Regards,<br>
                            <strong>FlowPilot AI Team</strong>
                        </p>
                    </div>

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
                            © 2026 FlowPilot AI. All rights reserved.
                        </p>
                    </div>
                </div>
            </body>
            </html>
            """

            email_message = EmailMultiAlternatives(
                subject=subject,
                body=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[email],
            )

            email_message.attach_alternative(
                html_message,
                "text/html",
            )

            email_message.send(fail_silently=False)

        except Exception as exc:
            logger.exception(
                "FlowPilot registration verification email failed"
            )

            verification_record = EmailVerificationToken.objects.filter(
                user=user
            )
            verification_record.delete()
            user.delete()

            raise serializers.ValidationError({
                "email": (
                    "Unable to send the verification email. "
                    "Please try again later."
                )
            }) from exc

        return user


class UserProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        source="user.first_name",
        required=False,
    )

    email = serializers.EmailField(
        source="user.email",
        required=False,
    )

    date_joined = serializers.DateTimeField(
        source="user.date_joined",
        read_only=True,
    )

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "name",
            "email",
            "profile_information",
            "date_joined",
        ]
        read_only_fields = [
            "id",
            "date_joined",
        ]

    def validate_email(self, value):
        user = self.instance.user

        if User.objects.filter(
            email__iexact=value
        ).exclude(id=user.id).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )

        return value.strip().lower()

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})

        if "first_name" in user_data:
            instance.user.first_name = user_data["first_name"]

        if "email" in user_data:
            instance.user.email = user_data["email"]
            instance.user.username = user_data["email"]

        instance.user.save()

        return super().update(instance, validated_data)


class EmailLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
    )

    def validate(self, attrs):
        email = attrs["email"].lower()
        password = attrs["password"]

        user = User.objects.filter(
            email__iexact=email
        ).first()

        if user is None or not user.check_password(password):
            raise serializers.ValidationError(
                "No active account found with the given credentials."
            )

        if not user.is_active:
            raise serializers.ValidationError(
                "Please verify your email before logging in."
            )

        refresh = RefreshToken.for_user(user)

        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }
