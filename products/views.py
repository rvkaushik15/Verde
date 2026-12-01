from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ParseError
from django.views.generic import TemplateView

from .serializers import ItemFilterSerializer, ItemSerializer, PaginationSerializer
from .services import filter_items, list_items
from .models import Item


class CatalogPageView(TemplateView):
    """Render the browser UI; catalog data is fetched from the public API."""

    template_name = "catalog/index.html"


class ItemDetailView(APIView):
    """Expose an individual catalog record for the storefront quick view."""

    def get(self, request, pk):
        item = get_object_or_404(Item, pk=pk)
        return Response(ItemSerializer(item).data, status=status.HTTP_200_OK)


class ItemView(APIView):
    http_method_names = ["get", "query", "head", "options"]

    def get(self, request):
        has_pagination = "page" in request.query_params or "page_size" in request.query_params
        pagination = None
        if has_pagination:
            serializer = PaginationSerializer(data=request.query_params)
            serializer.is_valid(raise_exception=True)
            pagination = serializer.validated_data
        items = list_items(pagination)
        return Response(ItemSerializer(items, many=True).data, status=status.HTTP_200_OK)

    def query(self, request):
        try:
            data = request.data
        except ParseError:
            raise
        if not request.body:
            data = {}
        serializer = ItemFilterSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        items = filter_items(serializer.validated_data)
        serialized = ItemSerializer(items, many=True).data
        return Response({"total": len(serialized), "items": serialized},
                        status=status.HTTP_200_OK)
