from django.urls import include, path

from products.views import CatalogPageView

urlpatterns = [
    path("", CatalogPageView.as_view(), name="catalog"),
    path("api/", include("accounts.urls")),
    path("api/", include("products.urls")),
]
