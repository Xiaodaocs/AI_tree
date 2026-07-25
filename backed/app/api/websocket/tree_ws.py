import asyncio
import json
import uuid

import structlog
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.api.websocket.manager import ws_manager

logger = structlog.get_logger()
router = APIRouter()


@router.websocket("/ws/tree")
async def tree_websocket(websocket: WebSocket):
    connection_id = str(uuid.uuid4())
    await ws_manager.connect(websocket, connection_id)

    try:
        await websocket.send_json({
            "channel": "system",
            "data": {
                "type": "connected",
                "connection_id": connection_id,
                "message": "Connected to AI Evolution tree updates",
            },
        })

        while True:
            try:
                data = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=30.0,
                )

                msg = json.loads(data)
                if msg.get("type") == "subscribe":
                    channel = msg.get("channel")
                    if channel:
                        ws_manager._subscriptions.setdefault(channel, set()).add(connection_id)

            except asyncio.TimeoutError:
                await websocket.send_json({
                    "channel": "system",
                    "data": {"type": "heartbeat"},
                })

    except WebSocketDisconnect:
        ws_manager.disconnect(connection_id)
    except Exception as e:
        logger.error("WS error", error=str(e), connection_id=connection_id)
        ws_manager.disconnect(connection_id)