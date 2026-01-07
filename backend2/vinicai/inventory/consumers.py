import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import SupplierDelivery, DistributionRoute

class LogisticsConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        await self.channel_layer.group_add("logistics_updates", self.channel_name)
        
        # Send initial data
        deliveries = await self.get_deliveries()
        routes = await self.get_routes()
        
        await self.send(text_data=json.dumps({
            'type': 'initial_data',
            'deliveries': deliveries,
            'routes': routes
        }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("logistics_updates", self.channel_name)

    async def logistics_update(self, event):
        await self.send(text_data=json.dumps(event['data']))

    @database_sync_to_async
    def get_deliveries(self):
        deliveries = SupplierDelivery.objects.select_related(
            'supplier', 'raw_material', 'raw_material__material_type'
        ).values(
            'id', 'supplier__name', 'raw_material__material_type__name',
            'quantity', 'status', 'scheduled_delivery_date', 'actual_delivery_date'
        )
        return list(deliveries)

    @database_sync_to_async
    def get_routes(self):
        routes = DistributionRoute.objects.filter(recommended=True).values()
        return list(routes)