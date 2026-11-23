from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import RegistrationSerializer


class RegistrationView(APIView):
    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        account = serializer.save()
        return Response({
            "id": account.id,
            "name": account.name,
            "email": account.email,
            "phone_number": account.phone_number,
            "message": "User registered successfully",
        }, status=status.HTTP_201_CREATED)
