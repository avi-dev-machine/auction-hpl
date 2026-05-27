"""Heritage Premier League — FastAPI Backend Entry Point."""
import socketio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.database import engine, Base

# Routers
from app.api.auth import router as auth_router
from app.api.players import router as players_router
from app.api.admin import router as admin_router
from app.api.teams import router as teams_router
from app.api.auction import router as auction_router
from app.api.notifications import router as notifications_router

# Socket.IO server
from app.sockets.socket_manager import sio


# ── Lifespan (startup / shutdown) ──────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (for dev; use Alembic in prod)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✅  Database tables created / verified")
    yield
    await engine.dispose()
    print("✅  Database connections closed")


# ── Rate Limiter ───────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])


# ── FastAPI App ────────────────────────────────────────────────────────────

fastapi_app = FastAPI(
    title="Heritage Premier League API",
    description="Real-time football auction management platform for HPL 2026",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

fastapi_app.state.limiter = limiter
fastapi_app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS ───────────────────────────────────────────────────────────────────
fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ─────────────────────────────────────────────────────────────────
fastapi_app.include_router(auth_router)
fastapi_app.include_router(players_router)
fastapi_app.include_router(admin_router)
fastapi_app.include_router(teams_router)
fastapi_app.include_router(auction_router)
fastapi_app.include_router(notifications_router)


@fastapi_app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "Heritage Premier League API", "version": "1.0.0"}


# ── Combine FastAPI + Socket.IO as single ASGI app ─────────────────────────
# Socket.IO runs at /socket.io/*; all other routes go to FastAPI
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path="socket.io")
