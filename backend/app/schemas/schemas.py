from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr


# ── AUTH ───────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str


class UserMe(BaseModel):
    id: UUID
    email: str
    role: str
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


# ── PLAYER REGISTRATION ────────────────────────────────────────────────────

class PlayerRegisterRequest(BaseModel):
    full_name: str
    phone: str
    email: EmailStr
    password: str
    year_of_study: Optional[str] = None
    department: Optional[str] = None
    pref_position_1: Optional[str] = None
    pref_position_2: Optional[str] = None
    pref_position_3: Optional[str] = None
    about: Optional[str] = None
    payment_screenshot: Optional[str] = None  # Cloudinary URL


class PlayerOut(BaseModel):
    id: UUID
    user_id: UUID
    full_name: str
    phone: str
    email: str
    year_of_study: Optional[str]
    department: Optional[str]
    pref_position_1: Optional[str]
    pref_position_2: Optional[str]
    pref_position_3: Optional[str]
    about: Optional[str]
    avatar_url: Optional[str]
    payment_screenshot: Optional[str]
    payment_verified: bool
    verification_time: Optional[datetime]
    registration_order: Optional[int]
    auction_status: str
    sold_to_team: Optional[UUID]
    current_pool: Optional[int]
    base_price: int
    sold_price: Optional[int]
    is_sold: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class PlayerUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    year_of_study: Optional[str] = None
    department: Optional[str] = None
    pref_position_1: Optional[str] = None
    pref_position_2: Optional[str] = None
    pref_position_3: Optional[str] = None
    about: Optional[str] = None
    avatar_url: Optional[str] = None
    base_price: Optional[int] = None
    current_pool: Optional[int] = None


# ── TEAM ───────────────────────────────────────────────────────────────────

class TeamOut(BaseModel):
    id: UUID
    team_name: str
    logo_url: Optional[str]
    captain_id: Optional[UUID]
    manager_id: Optional[UUID]
    purse_remaining: int

    class Config:
        from_attributes = True


class TeamUpdateRequest(BaseModel):
    team_name: Optional[str] = None
    logo_url: Optional[str] = None


# ── AUCTION ────────────────────────────────────────────────────────────────

class AuctionPoolOut(BaseModel):
    id: UUID
    pool_name: str
    order_number: int
    is_active: bool
    is_completed: bool

    class Config:
        from_attributes = True


class StartPoolRequest(BaseModel):
    pool_number: int  # 1 = Pool A, 2 = Pool B, etc.


class ShuffleRequest(BaseModel):
    pool_number: int  # 0 = unsold round


class MarkSoldRequest(BaseModel):
    player_id: str
    team_id: str
    sold_price: int


class MarkUnsoldRequest(BaseModel):
    player_id: str


class AssignPoolRequest(BaseModel):
    player_id: str
    pool_number: int
    base_price: Optional[int] = 250


# ── ADMIN ──────────────────────────────────────────────────────────────────

class VerifyPlayerRequest(BaseModel):
    player_id: str


class RejectPlayerRequest(BaseModel):
    player_id: str


class AdminAnalyticsOut(BaseModel):
    total_registrations: int
    verified_players: int
    pending_players: int
    sold_players: int
    unsold_players: int
    total_amount_collected: int  # count * 250
    departments: dict
    positions: dict
    pool_distribution: dict


# ── NOTIFICATION ───────────────────────────────────────────────────────────

class NotificationOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    message: str
    is_read: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


# ── AUCTION EVENT ──────────────────────────────────────────────────────────

class AuctionEventOut(BaseModel):
    id: UUID
    player_id: UUID
    event_type: str
    captain_id: Optional[UUID]
    sold_price: Optional[int]
    created_at: Optional[datetime]

    class Config:
        from_attributes = True
