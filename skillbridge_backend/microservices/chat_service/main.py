"""
microservices/chat_service/main.py
Chat temps réel via WebSocket
Lancer : uvicorn main:app --host 0.0.0.0 --port 8003 --reload
"""

import json
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="SkillBridge — Chat Service",
    description="Messagerie temps réel via WebSocket",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionManager:
    def __init__(self):
        self.rooms: dict[str, list[tuple[WebSocket, int]]] = {}

    async def connect(self, websocket: WebSocket, room_id: str, user_id: int):
        await websocket.accept()
        if room_id not in self.rooms:
            self.rooms[room_id] = []
        self.rooms[room_id].append((websocket, user_id))

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.rooms:
            self.rooms[room_id] = [
                (ws, uid) for ws, uid in self.rooms[room_id] if ws != websocket
            ]

    async def broadcast(self, room_id: str, message: dict, exclude: WebSocket = None):
        if room_id not in self.rooms:
            return
        for ws, uid in self.rooms[room_id]:
            if ws != exclude:
                try:
                    await ws.send_json(message)
                except Exception:
                    pass

    async def send_to_all(self, room_id: str, message: dict):
        if room_id not in self.rooms:
            return
        for ws, uid in self.rooms[room_id]:
            try:
                await ws.send_json(message)
            except Exception:
                pass

    def get_users_in_room(self, room_id: str) -> list[int]:
        return [uid for _, uid in self.rooms.get(room_id, [])]


manager = ConnectionManager()


@app.websocket("/ws/chat/{room_id}/{user_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str, user_id: int):
    await manager.connect(websocket, room_id, user_id)

    await manager.broadcast(room_id, {
        "type":       "system",
        "content":    "Un utilisateur a rejoint la conversation",
        "created_at": datetime.now().isoformat(),
    }, exclude=websocket)

    try:
        while True:
            raw  = await websocket.receive_text()
            data = json.loads(raw)

            msg = {
                "type":       data.get("type", "text"),
                "sender_id":  user_id,
                "content":    data.get("content", "").strip(),
                "room_id":    room_id,
                "created_at": datetime.now().isoformat(),
            }

            if not msg["content"]:
                continue

            await manager.send_to_all(room_id, msg)

    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
        await manager.broadcast(room_id, {
            "type":       "system",
            "content":    "Un utilisateur a quitté la conversation",
            "created_at": datetime.now().isoformat(),
        })
    except Exception:
        manager.disconnect(websocket, room_id)


@app.get("/health")
def health():
    return {
        "status":  "ok",
        "service": "chat-service",
        "port":    8003,
        "rooms":   len(manager.rooms),
    }


@app.get("/rooms")
def list_rooms():
    return {
        "rooms": [
            {"room_id": room_id, "users_count": len(connections)}
            for room_id, connections in manager.rooms.items()
            if connections
        ]
    }