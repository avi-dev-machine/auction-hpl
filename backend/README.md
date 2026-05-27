# Heritage Premier League Backend
# FastAPI + SQLAlchemy + Supabase + Socket.IO

## Quick Start

### 1. Setup virtual environment

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment

Copy `.env` and fill in any missing values (SMTP, Twilio are optional for dev):

```bash
# .env is already pre-filled with Supabase + Cloudinary creds
```

### 4. Run the server

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 5. Seed initial teams (run once)

```bash
python -m app.utils.seed
```

---

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health: http://localhost:8000/health

---

## Socket.IO Events

Connect via: `http://localhost:8000` (path: `/socket.io`)

| Event | Direction | Description |
|-------|-----------|-------------|
| `player_verified` | Server → Client | Admin verified a player's payment |
| `auction_started` | Server → Client | A pool auction has started |
| `player_selected` | Server → Client | Auctioneer shuffled a player |
| `player_sold` | Server → Client | Player sold to a team |
| `player_unsold` | Server → Client | Player marked unsold |
| `team_updated` | Server → Client | Team name/logo changed |

**Rooms:** Join `auction` room to receive all events. Join `player_<id>` to receive personal events.

---

## Role Credentials (Dev)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@hpl.com | HplAdmin@2026 |
| Auctioneer | auctioneer@hpl.com | HplAuction@2026 |
| Captain 1 | captain1@hpl.com | CaptainOne@2026 |
| Captain 2 | captain2@hpl.com | CaptainTwo@2026 |
| Manager 1 | manager1@hpl.com | ManagerOne@2026 |
| ... | ... | ... |

Full list in `app/config/auth_roles.py`

---

## File Structure

```
backend/
├── app/
│   ├── api/
│   │   ├── auth.py          # POST /auth/login, /auth/register, GET /auth/me
│   │   ├── players.py       # GET/PATCH /players, uploads
│   │   ├── admin.py         # Admin verification, analytics
│   │   ├── teams.py         # Team CRUD, logo uploads
│   │   ├── auction.py       # Pool control, shuffle, sold/unsold
│   │   └── notifications.py # Notification inbox
│   ├── auth/
│   │   └── jwt.py           # JWT + role guards
│   ├── config/
│   │   └── auth_roles.py    # Hardcoded credentials
│   ├── core/
│   │   ├── config.py        # Settings from .env
│   │   └── database.py      # Async SQLAlchemy engine
│   ├── models/
│   │   └── models.py        # ORM models
│   ├── schemas/
│   │   └── schemas.py       # Pydantic v2 schemas
│   ├── services/
│   │   ├── cloudinary_service.py  # Image uploads
│   │   └── notification_service.py # Email + WhatsApp
│   ├── sockets/
│   │   └── socket_manager.py # Socket.IO events
│   ├── utils/
│   │   └── seed.py          # DB seed script
│   └── main.py              # FastAPI + Socket.IO ASGI app
├── alembic/
│   ├── env.py
│   └── versions/
├── alembic.ini
├── requirements.txt
└── .env
```

---

## Alembic Migrations (Production)

```bash
# Generate migration
alembic revision --autogenerate -m "initial"

# Apply migrations
alembic upgrade head
```
