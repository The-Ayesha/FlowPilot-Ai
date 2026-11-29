from django.contrib.auth.models import User
from django.db import models

import secrets

from django.conf import settings
class UserProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    profile_information = models.TextField(blank=True)

    def __str__(self):
        return self.user.email






class EmailVerificationToken(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="email_verification",
    )
    token = models.CharField(
        max_length=128,
        unique=True,
    )
    verification_code = models.CharField(
        max_length=6,
        blank=True,
        default="",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    def generate_code(self):
        self.verification_code = f"{secrets.randbelow(10000):04d}"
        return self.verification_code

    def __str__(self):
        return self.user.email

class OAuthLoginCode(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="oauth_login_codes",
    )
    code_hash = models.CharField(
        max_length=64,
        unique=True,
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
    )
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    def __str__(self):
        return f"OAuth login code for user {self.user_id}"
