import asyncio
import time
from httpx import AsyncClient, ASGITransport
from app.main import fastapi_app

async def seed_players():
    transport = ASGITransport(app=fastapi_app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Login Admin
        res = await client.post("/auth/login", json={
            "email": "admin@hpl.com",
            "password": "HplAdmin@2026"
        })
        admin_token = res.json()["access_token"]

        for i in range(1, 4):
            # Register Player
            player_email = f"mockplayer{i}_{int(time.time())}@example.com"
            res = await client.post("/auth/register", json={
                "full_name": f"Mock Player {i}",
                "phone": "9999999999",
                "email": player_email,
                "password": "TestPassword123"
            })
            player_id = res.json()["id"]

            # Admin Verifies Player
            await client.post("/admin/verify-player", json={
                "player_id": player_id
            }, headers={"Authorization": f"Bearer {admin_token}"})

            # Admin assigns pool
            await client.post("/admin/assign-pool", json={
                "player_id": player_id,
                "pool_number": 1,
                "base_price": 500
            }, headers={"Authorization": f"Bearer {admin_token}"})
            print(f"Created and assigned Mock Player {i} to Pool 1")

if __name__ == "__main__":
    asyncio.run(seed_players())
