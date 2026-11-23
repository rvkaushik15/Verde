import re

from django.contrib.auth.hashers import make_password
from django.db import IntegrityError, transaction

from rest_framework import serializers

from .models import Account


class RegistrationSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    name = serializers.CharField()
    email = serializers.CharField()
    phone_number = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        errors = {}

        raw_name = self.initial_data.get("name")
        if not isinstance(raw_name, str):
            errors["name"] = ["Name must be a string."]
        else:
            name = raw_name.strip()
            if not name or len(name) > 20:
                errors["name"] = ["Name must contain 1 to 20 characters."]
            else:
                attrs["name"] = name

        raw_email = self.initial_data.get("email")
        if not isinstance(raw_email, str):
            errors["email"] = ["Email must be a string."]
        else:
            email = raw_email.strip().lower()
            if len(email) > 100:
                errors["email"] = ["Email must be 100 characters or fewer."]
            elif not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
                errors["email"] = ["Enter a valid email address."]
            elif Account.objects.filter(email__iexact=email).exists():
                errors["email"] = ["Email already registered"]
            else:
                attrs["email"] = email

        raw_phone = self.initial_data.get("phone_number")
        if not isinstance(raw_phone, str):
            errors["phone_number"] = ["Phone number must be a string."]
        else:
            if not re.fullmatch(r"[0-9]{10}", raw_phone):
                errors["phone_number"] = ["Phone number must be exactly 10 digits."]
            elif Account.objects.filter(phone_number=raw_phone).exists():
                errors["phone_number"] = ["Phone number already registered"]
            else:
                attrs["phone_number"] = raw_phone

        raw_password = self.initial_data.get("password")
        if not isinstance(raw_password, str):
            errors["password"] = ["Password must be a string."]
        else:
            password_errors = []
            if len(raw_password) < 8 or len(raw_password) > 30:
                password_errors.append("Password must contain 8 to 30 characters.")
            if not re.search(r"[A-Z]", raw_password):
                password_errors.append("Password must include an uppercase letter.")
            if not re.search(r"[a-z]", raw_password):
                password_errors.append("Password must include a lowercase letter.")
            if not re.search(r"[0-9]", raw_password):
                password_errors.append("Password must include a number.")
            if not re.search(r"[^A-Za-z0-9\s]", raw_password):
                password_errors.append("Password must include a special character.")
            if password_errors:
                errors["password"] = password_errors

        if errors:
            raise serializers.ValidationError(errors)
        return attrs

    def create(self, validated_data):
        errors = {}
        try:
            with transaction.atomic():
                account = Account(
                    name=validated_data["name"],
                    email=validated_data["email"],
                    phone_number=validated_data["phone_number"],
                    password=make_password(validated_data["password"]),
                )
                account.save()
        except IntegrityError:
            if Account.objects.filter(email__iexact=validated_data["email"]).exists():
                errors["email"] = ["Email already registered"]
            if Account.objects.filter(phone_number=validated_data["phone_number"]).exists():
                errors["phone_number"] = ["Phone number already registered"]
            if not errors:
                raise
            raise serializers.ValidationError(errors)
        return account
