"""Socket.IO connection manager for real-time auction events."""
import socketio
from typing import Any

# Create async Socket.IO server (ASGI compatible)
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=False,
    engineio_logger=False,
)


@sio.event
async def connect(sid, environ, auth):
    print(f"[Socket.IO] Client connected: {sid}")


@sio.event
async def disconnect(sid):
    print(f"[Socket.IO] Client disconnected: {sid}")


@sio.event
async def join_room(sid, data):
    """Client joins a room (e.g., 'auction', 'player_<id>', 'team_<id>')."""
    room = data.get("room")
    if room:
        await sio.enter_room(sid, room)
        print(f"[Socket.IO] {sid} joined room: {room}")


@sio.event
async def leave_room(sid, data):
    room = data.get("room")
    if room:
        await sio.leave_room(sid, room)


# ── Emission helpers ────────────────────────────────────────────────────────

async def emit_player_verified(player_data: dict):
    await sio.emit("player_verified", player_data, room="auction")


async def emit_auction_started(pool_data: dict):
    await sio.emit("auction_started", pool_data, room="auction")


async def emit_player_selected(player_data: dict):
    await sio.emit("player_selected", player_data, room="auction")


async def emit_player_sold(data: dict):
    await sio.emit("player_sold", data, room="auction")
    # Also notify the player directly
    player_id = data.get("player_id")
    if player_id:
        await sio.emit("player_sold", data, room=f"player_{player_id}")


async def emit_player_unsold(data: dict):
    await sio.emit("player_unsold", data, room="auction")
    player_id = data.get("player_id")
    if player_id:
        await sio.emit("player_unsold", data, room=f"player_{player_id}")


async def emit_team_updated(team_data: dict):
    await sio.emit("team_updated", team_data, room="auction")
