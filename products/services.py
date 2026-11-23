from .models import Item


def list_items(pagination=None):
    queryset = Item.objects.all().order_by("id")
    if pagination:
        page = pagination.get("page", 1)
        page_size = pagination.get("page_size", 10)
        offset = (page - 1) * page_size
        if offset > 9223372036854775807:
            return queryset.none()
        return queryset[offset:offset + page_size]
    return queryset


def filter_items(filters):
    queryset = Item.objects.all().order_by("id")
    if "name" in filters:
        queryset = queryset.filter(name__icontains=filters["name"])
    if "category" in filters:
        queryset = queryset.filter(category__iexact=filters["category"])
    if "brand" in filters:
        queryset = queryset.filter(brand__iexact=filters["brand"])
    if "min_price" in filters:
        queryset = queryset.filter(price__gte=filters["min_price"])
    if "max_price" in filters:
        queryset = queryset.filter(price__lte=filters["max_price"])
    if "min_rating" in filters:
        queryset = queryset.filter(rating__gte=filters["min_rating"])
    if "max_rating" in filters:
        queryset = queryset.filter(rating__lte=filters["max_rating"])
    if "min_discount" in filters:
        queryset = queryset.filter(discount_percentage__gte=filters["min_discount"])
    if "max_discount" in filters:
        queryset = queryset.filter(discount_percentage__lte=filters["max_discount"])
    if "in_stock" in filters:
        if filters["in_stock"]:
            queryset = queryset.filter(stock_quantity__gt=0)
        else:
            queryset = queryset.filter(stock_quantity=0)
    if "is_available" in filters:
        queryset = queryset.filter(is_available=filters["is_available"])
    return queryset
