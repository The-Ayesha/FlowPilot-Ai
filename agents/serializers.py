
import re

from rest_framework import serializers

from .models import Agent


class AgentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Agent
        fields = [
            "id",
            "organization",
            "name",
            "description",
            "system_prompt",
            "ai_model",
            "temperature",
            "status",
            "widget_key",

            # Chatbot Appearance Settings
            "widget_logo",
            "avatar_color",
            "theme_color",
            "chat_background",

            # Chat Message Colors
            "user_message_color",
            "bot_message_color",

            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "organization",
            "widget_key",
            "created_at",
            "updated_at",
        ]

    def validate_temperature(self, value):
        if value < 0 or value > 2:
            raise serializers.ValidationError(
                "Temperature must be between 0 and 2."
            )
        return value

    def validate_widget_logo(self, value):
        if value:
            max_size = 2 * 1024 * 1024

            if value.size > max_size:
                raise serializers.ValidationError(
                    "Logo image size must not exceed 2 MB."
                )

        return value

    def validate_avatar_color(self, value):
        return self.validate_hex_color(value)

    def validate_theme_color(self, value):
        return self.validate_hex_color(value)

    def validate_chat_background(self, value):
        return self.validate_hex_color(value)

    def validate_user_message_color(self, value):
        return self.validate_hex_color(value)

    def validate_bot_message_color(self, value):
        return self.validate_hex_color(value)

    def validate_hex_color(self, value):
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", value):
            raise serializers.ValidationError(
                "Enter a valid HEX color, e.g. #2563EB."
            )

        return value
