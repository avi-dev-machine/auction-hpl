"""Auth router — login (all roles) + player self-registration + /me endpoint."""
import uuid
import random
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.models import User, Player, Team
from app.schemas.schemas import LoginRequest, TokenResponse, UserMe, PlayerRegisterRequest, PlayerOut
from app.auth.jwt import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)
from app.config.auth_roles import (
    detect_role,
    get_hardcoded_password,
    CAPTAIN_ACCOUNTS,
    MANAGER_ACCOUNTS,
    TEAM_NAMES,
    TEAM_STARTING_PURSE,
)

router = APIRouter(prefix="/auth", tags=["Auth"])

# DiceBear avatar styles
AVATAR_STYLES = [
    "adventurer", "avataaars", "big-ears", "big-smile",
    "bottts", "croodles", "fun-emoji", "icons",
    "identicon", "initials", "lorelei", "micah",
    "miniavs", "notionists", "open-peeps", "personas",
    "pixel-art", "shapes", "thumbs",
]


def _generate_avatar_url(seed: str) -> str:
    style = random.choice(AVATAR_STYLES)
    return f"https://api.dicebear.com/8.x/{style}/svg?seed={seed}"


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    email = body.email.lower().strip()
    role = detect_role(email)

    if role != "player":
        # Hardcoded user — verify password directly (no DB hash)
        correct_password = get_hardcoded_password(email)
        if not correct_password or body.password != correct_password:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        # Upsert user in DB so we can issue a JWT
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user:
            user = User(id=uuid.uuid4(), email=email, role=role)
            db.add(user)
            await db.flush()

            # If captain or manager, ensure their team row exists
            await _ensure_team_for_hardcoded_user(email, role, user, db)

        token = create_access_token({"sub": str(user.id), "role": role})
        return TokenResponse(access_token=token, token_type="bearer", role=role, user_id=str(user.id))

    else:
        # Regular player — lookup by email, verify bcrypt hash
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user or not user.password_hash:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        if not verify_password(body.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid credentials")

        token = create_access_token({"sub": str(user.id), "role": "player"})
        return TokenResponse(access_token=token, token_type="bearer", role="player", user_id=str(user.id))


async def _ensure_team_for_hardcoded_user(email: str, role: str, user: User, db: AsyncSession):
    """Create team row for captain/manager if it doesn't exist yet."""
    if role == "captain":
        team_name = CAPTAIN_ACCOUNTS[email]["team"]
    elif role == "manager":
        team_name = MANAGER_ACCOUNTS[email]["team"]
    else:
        return

    result = await db.execute(select(Team).where(Team.team_name == team_name))
    team = result.scalar_one_or_none()
    if not team:
        team = Team(
            id=uuid.uuid4(),
            team_name=team_name,
            purse_remaining=TEAM_STARTING_PURSE,
            captain_id=user.id if role == "captain" else None,
            manager_id=user.id if role == "manager" else None,
        )
        db.add(team)
    else:
        if role == "captain" and not team.captain_id:
            team.captain_id = user.id
        if role == "manager" and not team.manager_id:
            team.manager_id = user.id


@router.post("/register", response_model=PlayerOut, status_code=201)
async def register_player(body: PlayerRegisterRequest, db: AsyncSession = Depends(get_db)):
    email = body.email.lower().strip()

    # Check duplicate
    existing = await db.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    # Registration order (FIFO)
    count_result = await db.execute(select(func.count()).select_from(Player))
    reg_order = (count_result.scalar() or 0) + 1

    # Create user
    user = User(
        id=uuid.uuid4(),
        email=email,
        password_hash=hash_password(body.password),
        role="player",
    )
    db.add(user)
    await db.flush()

    # Generate avatar
    avatar_url = _generate_avatar_url(body.full_name + str(user.id)[:8])

    # Create player profile
    player = Player(
        id=uuid.uuid4(),
        user_id=user.id,
        full_name=body.full_name,
        phone=body.phone,
        email=email,
        year_of_study=body.year_of_study,
        department=body.department,
        pref_position_1=body.pref_position_1,
        pref_position_2=body.pref_position_2,
        pref_position_3=body.pref_position_3,
        about=body.about,
        avatar_url=avatar_url,
        payment_screenshot=body.payment_screenshot,
        payment_verified=False,
        auction_status="pending",
        registration_order=reg_order,
        base_price=250,
        is_sold=False,
    )
    db.add(player)
    await db.flush()

    return player


@router.get("/me", response_model=UserMe)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
