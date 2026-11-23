from rest_framework import serializers

from .models import Item


class ItemSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=12, decimal_places=2, coerce_to_string=False)
    rating = serializers.DecimalField(max_digits=3, decimal_places=2, coerce_to_string=False)

    class Meta:
        model = Item
        fields = (
            "id", "name", "description", "category", "brand", "price",
            "discount_percentage", "stock_quantity", "rating", "is_available",
            "created_at", "updated_at",
        )


class PaginationSerializer(serializers.Serializer):
    page = serializers.IntegerField(min_value=1, required=False)
    page_size = serializers.IntegerField(min_value=1, max_value=100, required=False)

    def to_internal_value(self, data):
        errors = {}
        for name in ("page", "page_size"):
            if name in data and str(data[name]).strip() == "":
                errors[name] = ["A valid integer is required."]
        if errors:
            raise serializers.ValidationError(errors)
        return super().to_internal_value(data)


class ItemFilterSerializer(serializers.Serializer):
    name = serializers.CharField(required=False)
    category = serializers.CharField(required=False)
    brand = serializers.CharField(required=False)
    min_price = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0, required=False)
    max_price = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0, required=False)
    min_rating = serializers.DecimalField(max_digits=3, decimal_places=2, min_value=0, max_value=5, required=False)
    max_rating = serializers.DecimalField(max_digits=3, decimal_places=2, min_value=0, max_value=5, required=False)
    min_discount = serializers.IntegerField(min_value=0, max_value=100, required=False)
    max_discount = serializers.IntegerField(min_value=0, max_value=100, required=False)
    in_stock = serializers.BooleanField(required=False)
    is_available = serializers.BooleanField(required=False)

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError({"non_field_errors": ["A JSON object is required."]})
        allowed = set(self.fields)
        unknown = set(data) - allowed
        if unknown:
            raise serializers.ValidationError({name: ["Unknown filter."] for name in unknown})
        for name in ("in_stock", "is_available"):
            if name in data and not isinstance(data[name], bool):
                raise serializers.ValidationError({name: ["Must be a valid boolean."]})
        return super().to_internal_value(data)

    def validate(self, attrs):
        ranges = (
            ("min_price", "max_price"),
            ("min_rating", "max_rating"),
            ("min_discount", "max_discount"),
        )
        for minimum, maximum in ranges:
            if minimum in attrs and maximum in attrs and attrs[minimum] > attrs[maximum]:
                raise serializers.ValidationError({
                    maximum: [f"{maximum} must be greater than or equal to {minimum}."]
                })
        return attrs
