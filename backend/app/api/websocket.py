"""WebSocket server for real-time alerts and notifications."""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Set
import json
import asyncio

router = APIRouter(tags=["WebSocket"])


class ConnectionManager:
    """Manages WebSocket connections for real-time alerts."""

    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}  # user_id -> websocket
        self.user_roles: Dict[str, str] = {}  # user_id -> role

    async def connect(self, websocket: WebSocket, user_id: str, role: str = "patient"):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_roles[user_id] = role

    def disconnect(self, user_id: str):
        self.active_connections.pop(user_id, None)
        self.user_roles.pop(user_id, None)

    async def send_personal(self, user_id: str, message: dict):
        ws = self.active_connections.get(user_id)
        if ws:
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(user_id)

    async def broadcast_to_role(self, role: str, message: dict):
        """Send message to all connected users of a specific role."""
        for user_id, user_role in list(self.user_roles.items()):
            if user_role == role:
                await self.send_personal(user_id, message)

    async def broadcast_alert(self, alert: dict):
        """Broadcast alert to all caregivers and nurses."""
        for user_id, role in list(self.user_roles.items()):
            if role in ("nurse", "caregiver", "admin"):
                await self.send_personal(user_id, {
                    "type": "alert",
                    "data": alert,
                })

    async def broadcast_all(self, message: dict):
        """Send to all connected users."""
        for user_id in list(self.active_connections.keys()):
            await self.send_personal(user_id, message)

    @property
    def connection_count(self) -> int:
        return len(self.active_connections)


# Global connection manager
manager = ConnectionManager()


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    """WebSocket endpoint for real-time notifications."""
    role = websocket.query_params.get("role", "patient")
    await manager.connect(websocket, user_id, role)

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            # Handle different message types
            msg_type = message.get("type", "ping")

            if msg_type == "ping":
                await manager.send_personal(user_id, {"type": "pong"})

            elif msg_type == "alert":
                # Broadcast alert to all caregivers
                await manager.broadcast_alert(message.get("data", {}))

            elif msg_type == "location_update":
                # Patient location update — forward to caregivers
                await manager.broadcast_to_role("caregiver", {
                    "type": "location_update",
                    "user_id": user_id,
                    "data": message.get("data", {}),
                })

    except WebSocketDisconnect:
        manager.disconnect(user_id)
    except Exception:
        manager.disconnect(user_id)


@router.get("/ws/status")
async def ws_status():
    """Get WebSocket connection status."""
    return {
        "active_connections": manager.connection_count,
        "connected_users": list(manager.active_connections.keys()),
    }
