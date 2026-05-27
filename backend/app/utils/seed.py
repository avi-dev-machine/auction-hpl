"""
Seed script — seeds all 8 teams with captain/manager links.
Run once after first startup: python -m app.utils.seed
"""
import asyncio
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import AsyncSessionLocal, engine, Base
from app.models.models import User, Team
from app.config.auth_roles import (
    CAPTAIN_ACCOUNTS,
    MANAGER_ACCOUNTS,
    TEAM_NAMES,
    TEAM_STARTING_PURSE,
)


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        for team_name in TEAM_NAMES:
            # Find captain email for this team
            captain_email = next(
                (e for e, v in CAPTAIN_ACCOUNTS.items() if v["team"] == team_name), None
            )
            manager_email = next(
                (e for e, v in MANAGER_ACCOUNTS.items() if v["team"] == team_name), None
            )

            # Upsert captain user
            captain_user = None
            if captain_email:
                res = await db.execute(select(User).where(User.email == captain_email))
                captain_user = res.scalar_one_or_none()
                if not captain_user:
                    captain_user = User(id=uuid.uuid4(), email=captain_email, role="captain")
                    db.add(captain_user)
                    await db.flush()

            # Upsert manager user
            manager_user = None
            if manager_email:
                res = await db.execute(select(User).where(User.email == manager_email))
                manager_user = res.scalar_one_or_none()
                if not manager_user:
                    manager_user = User(id=uuid.uuid4(), email=manager_email, role="manager")
                    db.add(manager_user)
                    await db.flush()

            # Upsert team
            res = await db.execute(select(Team).where(Team.team_name == team_name))
            team = res.scalar_one_or_none()
            if not team:
                team = Team(
                    id=uuid.uuid4(),
                    team_name=team_name,
                    purse_remaining=TEAM_STARTING_PURSE,
                    captain_id=captain_user.id if captain_user else None,
                    manager_id=manager_user.id if manager_user else None,
                )
                db.add(team)
                print(f"  [OK] Created team: {team_name}")
            else:
                if captain_user and not team.captain_id:
                    team.captain_id = captain_user.id
                if manager_user and not team.manager_id:
                    team.manager_id = manager_user.id
                print(f"  [SKIP] Team already exists: {team_name}")

        await db.commit()
        print("\n[OK] Seed complete!")


if __name__ == "__main__":
    asyncio.run(seed())
