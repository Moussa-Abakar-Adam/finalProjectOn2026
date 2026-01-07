from django.urls import re_path
from inventory.consumers import LogisticsConsumer

websocket_urlpatterns = [
    re_path(r'ws/logistics/$', LogisticsConsumer.as_asgi()),
]