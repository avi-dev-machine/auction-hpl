"""Players router — list, get by id, update profile, upload payment screenshot."""
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import User, Player
from app.schemas.schemas import PlayerOut, PlayerUpdate
from app.auth.jwt import get_current_user, require_role
from app.services.cloudinary_service import upload_payment_screenshot, upload_player_avatar

router = APIRouter(prefix="/players", tags=["Players"])


@router.get("", response_model=List[PlayerOut])
async def list_players(
    department: Optional[str] = Query(None),
    position: Optional[str] = Query(None),
    verified: Optional[bool] = Query(None),
    auction_status: Optional[str] = Query(None),
    pool: Optional[int] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all players with optional filters. Accessible by all authenticated users."""
    query = select(Player)

    if department:
        query = query.where(Player.department.ilike(f"%{department}%"))
    if position:
        query = query.where(
            (Player.pref_position_1.ilike(f"%{position}%")) |
            (Player.pref_position_2.ilike(f"%{position}%")) |
            (Player.pref_position_3.ilike(f"%{position}%"))
        )
    if verified is not None:
        query = query.where(Player.payment_verified == verified)
    if auction_status:
        query = query.where(Player.auction_status == auction_status)
    if pool is not None:
        query = query.where(Player.current_pool == pool)

    query = query.order_by(Player.registration_order).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/me", response_model=PlayerOut)
async def get_my_player_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("player")),
):
    """Get the authenticated player's own profile."""
    result = await db.execute(select(Player).where(Player.user_id == current_user.id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player profile not found")
    return player


@router.get("/{player_id}", response_model=PlayerOut)
async def get_player(
    player_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Player).where(Player.id == player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return player


@router.patch("/me", response_model=PlayerOut)
async def update_my_profile(
    body: PlayerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("player")),
):
    """Player updates their own editable profile fields."""
    result = await db.execute(select(Player).where(Player.user_id == current_user.id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player profile not found")

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(player, field, value)

    await db.flush()
    return player


@router.post("/me/upload-payment", response_model=PlayerOut)
async def upload_payment_screenshot_endpoint(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("player")),
):
    """Upload payment screenshot to Cloudinary and attach URL to player profile."""
    result = await db.execute(select(Player).where(Player.user_id == current_user.id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player profile not found")

    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:  # 10MB guard
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    filename = f"payment_{player.id}"
    url = upload_payment_screenshot(contents, filename)
    player.payment_screenshot = url
    await db.flush()
    return player


@router.post("/me/upload-avatar", response_model=PlayerOut)
async def upload_avatar_endpoint(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("player")),
):
    """Upload a custom avatar to Cloudinary."""
    result = await db.execute(select(Player).where(Player.user_id == current_user.id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player profile not found")

    contents = await file.read()
    url = upload_player_avatar(contents, str(player.id))
    player.avatar_url = url
    await db.flush()
    return player
