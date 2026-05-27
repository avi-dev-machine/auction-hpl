"""Teams router — list teams, get team with squad, manager can update name/logo."""
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import User, Team, Player
from app.schemas.schemas import TeamOut, TeamUpdateRequest, PlayerOut
from app.auth.jwt import get_current_user, require_role
from app.services.cloudinary_service import upload_team_logo
from app.sockets.socket_manager import emit_team_updated

router = APIRouter(prefix="/teams", tags=["Teams"])


@router.get("", response_model=List[TeamOut])
async def list_teams(db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(select(Team).order_by(Team.team_name))
    return result.scalars().all()


@router.get("/{team_id}", response_model=TeamOut)
async def get_team(team_id: str, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(select(Team).where(Team.id == team_id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team


@router.get("/{team_id}/players", response_model=List[PlayerOut])
async def get_team_players(team_id: str, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    """Get all sold players in a team (the squad)."""
    result = await db.execute(
        select(Player)
        .where(Player.sold_to_team == team_id, Player.is_sold == True)
        .order_by(Player.sold_price.desc())
    )
    return result.scalars().all()


@router.get("/my/team", response_model=TeamOut)
async def get_my_team(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("captain", "manager")),
):
    """Captain/Manager gets their own team."""
    if current_user.role == "captain":
        result = await db.execute(select(Team).where(Team.captain_id == current_user.id))
    else:
        result = await db.execute(select(Team).where(Team.manager_id == current_user.id))

    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found for this user")
    return team


@router.patch("/my/team", response_model=TeamOut)
async def update_my_team(
    body: TeamUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("manager", "admin")),
):
    """Manager or admin can update team name/logo."""
    if current_user.role == "manager":
        result = await db.execute(select(Team).where(Team.manager_id == current_user.id))
    else:
        raise HTTPException(status_code=400, detail="Specify team_id for admin updates")

    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    if body.team_name:
        team.team_name = body.team_name
    if body.logo_url:
        team.logo_url = body.logo_url

    await db.flush()
    await emit_team_updated({"team_id": str(team.id), "team_name": team.team_name, "logo_url": team.logo_url})
    return team


@router.patch("/{team_id}", response_model=TeamOut)
async def admin_update_team(
    team_id: str,
    body: TeamUpdateRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_role("admin")),
):
    result = await db.execute(select(Team).where(Team.id == team_id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    if body.team_name:
        team.team_name = body.team_name
    if body.logo_url:
        team.logo_url = body.logo_url

    await db.flush()
    return team


@router.post("/{team_id}/upload-logo", response_model=TeamOut)
async def upload_logo(
    team_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role("manager", "admin")),
):
    result = await db.execute(select(Team).where(Team.id == team_id))
    team = result.scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    # Managers can only upload for their own team
    if current_user.role == "manager" and str(team.manager_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not your team")

    contents = await file.read()
    url = upload_team_logo(contents, team.team_name)
    team.logo_url = url
    await db.flush()

    await emit_team_updated({"team_id": str(team.id), "team_name": team.team_name, "logo_url": url})
    return team
