import logging

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        if response.status_code >= 500:
            logger.error(
                "Unhandled API exception",
                exc_info=(type(exc), exc, exc.__traceback__),
            )
        return response

    logger.error(
        "Unhandled API exception",
        exc_info=(type(exc), exc, exc.__traceback__),
    )

    return Response(
        {"detail": "An internal server error occurred."},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )