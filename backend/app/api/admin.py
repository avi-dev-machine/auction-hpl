"""Admin router — verify/reject players, FIFO queue, analytics, pool assignment."""
import asyncio
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.models import User, Player, Team, Notification
from app.schemas.schemas import (
    PlayerOut,
    AdminAnalyticsOut,
    VerifyPlayerRequest,
    RejectPlayerRequest,
    AssignPoolRequest,
    PlayerUpdate,
)
from app.auth.jwt import require_role
from app.services.notification_service import (
    send_verification_email,
    send_verification_whatsapp,
)
from app.sockets.socket_manager import emit_player_verified

router = APIRouter(prefix="/admin", tags=["Admin"])
AdminDep = Depends(require_role("admin"))


@router.get("/players/pending", response_model=List[PlayerOut])
async def get_pending_players(db: AsyncSession = Depends(get_db), _=AdminDep):
    """FIFO ordered pending registrations awaiting payment verification."""
    result = await db.execute(
        select(Player)
        .where(Player.payment_verified == False)
        .order_by(Player.registration_order)
    )
    return result.scalars().all()


@router.get("/players", response_model=List[PlayerOut])
async def get_all_players(db: AsyncSession = Depends(get_db), _=AdminDep):
    result = await db.execute(select(Player).order_by(Player.registration_order))
    return result.scalars().all()


@router.post("/verify-player", response_model=PlayerOut)
async def verify_player(body: VerifyPlayerRequest, db: AsyncSession = Depends(get_db), _=AdminDep):
    result = await db.execute(select(Player).where(Player.id == body.player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    if player.payment_verified:
        raise HTTPException(status_code=400, detail="Player already verified")

    player.payment_verified = True
    player.verification_time = datetime.now(timezone.utc)
    player.auction_status = "pending"  # now eligible for pool assignment

    # Add in-app notification
    notif = Notification(
        user_id=player.user_id,
        title="Payment Verified ✅",
        message="Your payment has been verified! You are now registered for Heritage Premier League.",
        is_read=False,
    )
    db.add(notif)
    await db.flush()

    # Async: send email + WhatsApp + socket event
    asyncio.create_task(send_verification_email(player.email, player.full_name))
    asyncio.create_task(asyncio.to_thread(send_verification_whatsapp, player.phone, player.full_name))
    asyncio.create_task(emit_player_verified({
        "player_id": str(player.id),
        "full_name": player.full_name,
        "email": player.email,
    }))

    return player


@router.post("/reject-player")
async def reject_player(body: RejectPlayerRequest, db: AsyncSession = Depends(get_db), _=AdminDep):
    result = await db.execute(select(Player).where(Player.id == body.player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")

    player.auction_status = "rejected"

    notif = Notification(
        user_id=player.user_id,
        title="Registration Rejected",
        message="Your payment could not be verified. Please contact the admin.",
        is_read=False,
    )
    db.add(notif)
    await db.flush()
    return {"detail": "Player rejected", "player_id": body.player_id}


@router.post("/assign-pool", response_model=PlayerOut)
async def assign_player_to_pool(body: AssignPoolRequest, db: AsyncSession = Depends(get_db), _=AdminDep):
    """Assign a verified player to an auction pool and set their base price."""
    result = await db.execute(select(Player).where(Player.id == body.player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    if not player.payment_verified:
        raise HTTPException(status_code=400, detail="Player not verified yet")

    player.current_pool = body.pool_number
    player.base_price = body.base_price or 250
    player.auction_status = "in_pool"
    await db.flush()
    return player


@router.patch("/players/{player_id}", response_model=PlayerOut)
async def admin_edit_player(player_id: str, body: PlayerUpdate, db: AsyncSession = Depends(get_db), _=AdminDep):
    result = await db.execute(select(Player).where(Player.id == player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(player, field, value)
    await db.flush()
    return player


@router.get("/analytics", response_model=AdminAnalyticsOut)
async def get_analytics(db: AsyncSession = Depends(get_db), _=AdminDep):
    total = (await db.execute(select(func.count()).select_from(Player))).scalar() or 0
    verified = (await db.execute(select(func.count()).select_from(Player).where(Player.payment_verified == True))).scalar() or 0
    pending = (await db.execute(select(func.count()).select_from(Player).where(Player.payment_verified == False))).scalar() or 0
    sold = (await db.execute(select(func.count()).select_from(Player).where(Player.is_sold == True))).scalar() or 0
    unsold = (await db.execute(select(func.count()).select_from(Player).where(Player.auction_status == "unsold"))).scalar() or 0

    # Department distribution
    dept_result = await db.execute(
        select(Player.department, func.count().label("count"))
        .where(Player.payment_verified == True)
        .group_by(Player.department)
    )
    departments = {row.department or "Unknown": row.count for row in dept_result}

    # Position distribution
    pos_result = await db.execute(
        select(Player.pref_position_1, func.count().label("count"))
        .where(Player.payment_verified == True)
        .group_by(Player.pref_position_1)
    )
    positions = {row.pref_position_1 or "Unknown": row.count for row in pos_result}

    # Pool distribution
    pool_result = await db.execute(
        select(Player.current_pool, func.count().label("count"))
        .where(Player.current_pool.isnot(None))
        .group_by(Player.current_pool)
    )
    pool_distribution = {f"Pool {row.current_pool}": row.count for row in pool_result}

    return AdminAnalyticsOut(
        total_registrations=total,
        verified_players=verified,
        pending_players=pending,
        sold_players=sold,
        unsold_players=unsold,
        total_amount_collected=verified * 250,
        departments=departments,
        positions=positions,
        pool_distribution=pool_distribution,
    )
