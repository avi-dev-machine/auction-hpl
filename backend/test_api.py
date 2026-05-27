import asyncio
import time
from httpx import AsyncClient, ASGITransport
from app.main import fastapi_app

async def test_flow():
    transport = ASGITransport(app=fastapi_app)
    
    # We use lifespan=True to trigger database initialization if needed
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        print("Running backend tests...\n")
        
        # 1. Health check
        res = await client.get("/health")
        assert res.status_code == 200, f"Health check failed: {res.text}"
        print("[OK] Health check passed")

        # 2. Login Admin
        res = await client.post("/auth/login", json={
            "email": "admin@hpl.com",
            "password": "HplAdmin@2026"
        })
        assert res.status_code == 200, f"Admin login failed: {res.text}"
        admin_token = res.json()["access_token"]
        print("[OK] Admin login passed")

        # 3. Register Player
        player_email = f"testplayer_{int(time.time())}@example.com"
        res = await client.post("/auth/register", json={
            "full_name": "Test Player",
            "phone": "9999999999",
            "email": player_email,
            "password": "TestPassword123"
        })
        assert res.status_code == 201, f"Player registration failed: {res.text}"
        player_id = res.json()["id"]
        print("[OK] Player registration passed")

        # 4. Player Login
        res = await client.post("/auth/login", json={
            "email": player_email,
            "password": "TestPassword123"
        })
        assert res.status_code == 200
        player_token = res.json()["access_token"]
        print("[OK] Player login passed")

        # 5. Admin Verifies Player
        res = await client.post("/admin/verify-player", json={
            "player_id": player_id
        }, headers={"Authorization": f"Bearer {admin_token}"})
        assert res.status_code == 200, f"Player verification failed: {res.text}"
        assert res.json()["payment_verified"] == True
        print("[OK] Admin verified player")

        # 6. Admin assigns pool
        res = await client.post("/admin/assign-pool", json={
            "player_id": player_id,
            "pool_number": 1,
            "base_price": 500
        }, headers={"Authorization": f"Bearer {admin_token}"})
        assert res.status_code == 200
        print("[OK] Admin assigned pool")

        # 7. Auctioneer Login
        res = await client.post("/auth/login", json={
            "email": "auctioneer@hpl.com",
            "password": "HplAuction@2026"
        })
        auctioneer_token = res.json()["access_token"]
        print("[OK] Auctioneer login passed")
        
        # 8. Start Pool
        res = await client.post("/auction/start-pool", json={
            "pool_number": 1
        }, headers={"Authorization": f"Bearer {auctioneer_token}"})
        assert res.status_code == 200
        print("[OK] Auction pool started")

        # 9. Shuffle
        res = await client.post("/auction/shuffle", json={
            "pool_number": 1
        }, headers={"Authorization": f"Bearer {auctioneer_token}"})
        assert res.status_code == 200, f"Shuffle failed: {res.text}"
        print("[OK] Auction shuffle picked a player")

        # 10. Get Teams
        res = await client.get("/teams", headers={"Authorization": f"Bearer {admin_token}"})
        assert res.status_code == 200
        teams = res.json()
        assert len(teams) > 0, "No teams found"
        team_id = teams[0]["id"]
        team_name = teams[0]["team_name"]
        print(f"[OK] Found {len(teams)} teams")

        # 11. Mark Sold
        res = await client.post("/auction/mark-sold", json={
            "player_id": player_id,
            "team_id": team_id,
            "sold_price": 1000
        }, headers={"Authorization": f"Bearer {auctioneer_token}"})
        assert res.status_code == 200, f"Mark sold failed: {res.text}"
        print(f"[OK] Player sold to {team_name} for 1000")

        # 12. Admin Analytics
        res = await client.get("/admin/analytics", headers={"Authorization": f"Bearer {admin_token}"})
        assert res.status_code == 200
        print("[OK] Analytics fetched successfully")

        print("\n[SUCCESS] ALL TESTS PASSED! Backend is fully functional.")

if __name__ == "__main__":
    asyncio.run(test_flow())
