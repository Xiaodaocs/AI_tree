import asyncio
import json
from typing import Dict, Set

import structlog
from fastapi import WebSocket

logger = structlog.get_logger()


class ConnectionManager:
    def __init__(self):
        self._connections: Dict[str, WebSocket] = {}
        self._subscriptions: Dict[str, Set[str]] = {}

    async def connect(self, websocket: WebSocket, connection_id: str):
        await websocket.accept()
        self._connections[connection_id] = websocket
        logger.info("WS connected", connection_id=connection_id, total=len(self._connections))

    def disconnect(self, connection_id: str):
        self._connections.pop(connection_id, None)
        for subs in self._subscriptions.values():
            subs.discard(connection_id)
        logger.info("WS disconnected", connection_id=connection_id, total=len(self._connections))

    async def broadcast(self, channel: str, data: dict):
        message = json.dumps({"channel": channel, "data": data})
        subscribers = self._subscriptions.get(channel, set())
        all_connections = set(self._connections.keys())
        targets = subscribers | all_connections

        tasks = []
        for conn_id in targets:
            ws = self._connections.get(conn_id)
            if ws:
                tasks.append(self._send_safe(ws, message, conn_id))

        if tasks:
            await asyncio.gather(*tasks)

    async def _send_safe(self, ws: WebSocket, message: str, conn_id: str):
        try:
            await ws.send_text(message)
        except Exception:
            self.disconnect(conn_id)


ws_manager = ConnectionManager()