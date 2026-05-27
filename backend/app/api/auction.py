"""Auction router — pool management, shuffle, mark-sold/unsold, events history.
This is the most critical part of the platform.
"""
import asyncio
import random
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.models.models import User, Player, Team, AuctionPool, AuctionEvent, Notification
from app.schemas.schemas import (
    AuctionPoolOut,
    AuctionEventOut,
    StartPoolRequest,
    ShuffleRequest,
    MarkSoldRequest,
    MarkUnsoldRequest,
    PlayerOut,
)
from app.auth.jwt import require_role, get_current_user
from app.sockets.socket_manager import (
    emit_auction_started,
    emit_player_selected,
    emit_player_sold,
    emit_player_unsold,
)
from app.services.notification_service import (
    send_sold_email,
    send_sold_whatsapp,
)

router = APIRouter(prefix="/auction", tags=["Auction"])
AuctioneerDep = Depends(require_role("auctioneer", "admin"))


# ── POOLS ──────────────────────────────────────────────────────────────────

@router.get("/pools", response_model=List[AuctionPoolOut])
async def list_pools(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(select(AuctionPool).order_by(AuctionPool.order_number))
    return result.scalars().all()


@router.post("/start-pool")
async def start_pool(body: StartPoolRequest, db: AsyncSession = Depends(get_db), _=AuctioneerDep):
    """Mark a pool as active; deactivate others. Creates pool row if not exists."""
    pool_name = f"Pool {chr(64 + body.pool_number)}"  # Pool A, Pool B ...

    # Deactivate all pools
    all_pools_res = await db.execute(select(AuctionPool))
    for p in all_pools_res.scalars().all():
        p.is_active = False

    # Upsert pool
    result = await db.execute(select(AuctionPool).where(AuctionPool.order_number == body.pool_number))
    pool = result.scalar_one_or_none()
    if not pool:
        pool = AuctionPool(
            id=uuid.uuid4(),
            pool_name=pool_name,
            order_number=body.pool_number,
            is_active=True,
            is_completed=False,
        )
        db.add(pool)
    else:
        pool.is_active = True
        pool.is_completed = False

    await db.flush()

    await emit_auction_started({
        "pool_name": pool_name,
        "pool_number": body.pool_number,
    })

    return {"detail": f"{pool_name} started", "pool": pool_name}


# ── SHUFFLE ────────────────────────────────────────────────────────────────

@router.post("/shuffle", response_model=PlayerOut)
async def shuffle_next_player(body: ShuffleRequest, db: AsyncSession = Depends(get_db), _=AuctioneerDep):
    """
    Randomly pick the next unvisited player from the active pool.
    pool_number=0  → Unsold round (pick from all unsold players regardless of pool).
    """
    if body.pool_number == 0:
        # Unsold round — all unsold players
        result = await db.execute(
            select(Player).where(Player.auction_status == "unsold")
        )
    else:
        # Normal pool round — verified, in_pool, not yet auctioned
        result = await db.execute(
            select(Player).where(
                and_(
                    Player.current_pool == body.pool_number,
                    Player.auction_status == "in_pool",
                    Player.payment_verified == True,
                )
            )
        )

    available = result.scalars().all()
    if not available:
        raise HTTPException(
            status_code=404,
            detail="No more players available in this pool. Pool complete!",
        )

    selected = random.choice(available)
    selected.auction_status = "currently_auctioning"
    await db.flush()

    player_data = {
        "player_id": str(selected.id),
        "full_name": selected.full_name,
        "department": selected.department,
        "pref_position_1": selected.pref_position_1,
        "pref_position_2": selected.pref_position_2,
        "pref_position_3": selected.pref_position_3,
        "about": selected.about,
        "avatar_url": selected.avatar_url,
        "base_price": selected.base_price,
        "pool": body.pool_number,
    }
    asyncio.create_task(emit_player_selected(player_data))

    return selected


# ── MARK SOLD ──────────────────────────────────────────────────────────────

@router.post("/mark-sold", response_model=PlayerOut)
async def mark_player_sold(body: MarkSoldRequest, db: AsyncSession = Depends(get_db), _=AuctioneerDep):
    # Fetch player
    p_result = await db.execute(select(Player).where(Player.id == body.player_id))
    player = p_result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")

    # Fetch team
    t_result = await db.execute(select(Team).where(Team.id == body.team_id))
    team = t_result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    if team.purse_remaining < body.sold_price:
        raise HTTPException(status_code=400, detail="Team doesn't have enough purse")

    # Update player
    player.is_sold = True
    player.auction_status = "sold"
    player.sold_to_team = team.id
    player.sold_price = body.sold_price

    # Deduct from team purse
    team.purse_remaining -= body.sold_price

    # Auction event
    db.add(AuctionEvent(
        id=uuid.uuid4(),
        player_id=player.id,
        event_type="sold",
        captain_id=team.captain_id,
        sold_price=body.sold_price,
    ))

    # Notification for player
    db.add(Notification(
        user_id=player.user_id,
        title=f"🎉 Sold to {team.team_name}!",
        message=f"Congratulations! You've been sold to {team.team_name} for ₹{body.sold_price}.",
        is_read=False,
    ))

    await db.flush()

    # Emit real-time events
    event_data = {
        "player_id": str(player.id),
        "full_name": player.full_name,
        "team_id": str(team.id),
        "team_name": team.team_name,
        "sold_price": body.sold_price,
        "purse_remaining": team.purse_remaining,
    }
    asyncio.create_task(emit_player_sold(event_data))
    asyncio.create_task(send_sold_email(player.email, player.full_name, team.team_name, body.sold_price))
    asyncio.create_task(asyncio.to_thread(
        send_sold_whatsapp, player.phone, player.full_name, team.team_name, body.sold_price
    ))

    return player


# ── MARK UNSOLD ────────────────────────────────────────────────────────────

@router.post("/mark-unsold", response_model=PlayerOut)
async def mark_player_unsold(body: MarkUnsoldRequest, db: AsyncSession = Depends(get_db), _=AuctioneerDep):
    result = await db.execute(select(Player).where(Player.id == body.player_id))
    player = result.scalar_one_or_none()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")

    player.auction_status = "unsold"
    player.is_sold = False

    db.add(AuctionEvent(
        id=uuid.uuid4(),
        player_id=player.id,
        event_type="unsold",
    ))

    db.add(Notification(
        user_id=player.user_id,
        title="Unsold — Stay Tuned",
        message="You were not sold in this round. You may be re-entered in the unsold round.",
        is_read=False,
    ))

    await db.flush()

    asyncio.create_task(emit_player_unsold({
        "player_id": str(player.id),
        "full_name": player.full_name,
    }))

    return player


# ── COMPLETE POOL ──────────────────────────────────────────────────────────

@router.post("/complete-pool")
async def complete_pool(body: StartPoolRequest, db: AsyncSession = Depends(get_db), _=AuctioneerDep):
    result = await db.execute(select(AuctionPool).where(AuctionPool.order_number == body.pool_number))
    pool = result.scalar_one_or_none()
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")
    pool.is_active = False
    pool.is_completed = True
    await db.flush()
    return {"detail": f"Pool {pool.pool_name} marked complete"}


# ── AUCTION EVENTS HISTORY ─────────────────────────────────────────────────

@router.get("/events", response_model=List[AuctionEventOut])
async def get_auction_events(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    result = await db.execute(
        select(AuctionEvent)
        .order_by(AuctionEvent.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()


# ── CURRENTLY AUCTIONING ───────────────────────────────────────────────────

@router.get("/current-player", response_model=Optional[PlayerOut])
async def get_current_player(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    """Returns the player currently being auctioned (for live screens)."""
    result = await db.execute(
        select(Player).where(Player.auction_status == "currently_auctioning")
    )
    player = result.scalar_one_or_none()
    return player


# ── STATS ──────────────────────────────────────────────────────────────────

@router.get("/stats")
async def auction_stats(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    from sqlalchemy import func
    total = (await db.execute(select(func.count()).select_from(Player).where(Player.auction_status != "pending"))).scalar() or 0
    sold = (await db.execute(select(func.count()).select_from(Player).where(Player.is_sold == True))).scalar() or 0
    unsold = (await db.execute(select(func.count()).select_from(Player).where(Player.auction_status == "unsold"))).scalar() or 0
    remaining = (await db.execute(select(func.count()).select_from(Player).where(Player.auction_status == "in_pool"))).scalar() or 0

    team_res = await db.execute(select(Team).order_by(Team.purse_remaining.desc()))
    teams = [{"team_name": t.team_name, "purse_remaining": t.purse_remaining} for t in team_res.scalars().all()]

    return {
        "total_in_auction": total,
        "sold": sold,
        "unsold": unsold,
        "remaining_in_pool": remaining,
        "teams": teams,
    }
