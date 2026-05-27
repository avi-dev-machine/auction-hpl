"""
Hardcoded role-based users for Heritage Premier League.
Captains, Managers, Auctioneer, and Admin are pre-seeded.
Players register themselves dynamically.
"""

# ── ADMIN ──────────────────────────────────────────────────────────────────
ADMIN_EMAIL = "admin@hpl.com"
ADMIN_PASSWORD = "HplAdmin@2026"  # Change before production

# ── AUCTIONEER ─────────────────────────────────────────────────────────────
AUCTIONEER_EMAIL = "auctioneer@hpl.com"
AUCTIONEER_PASSWORD = "HplAuction@2026"

# ── CAPTAINS ───────────────────────────────────────────────────────────────
# Format: { email: { password, team_name } }
CAPTAIN_ACCOUNTS = {
    "captain1@hpl.com": {"password": "CaptainOne@2026", "team": "Team Alpha"},
    "captain2@hpl.com": {"password": "CaptainTwo@2026", "team": "Team Bravo"},
    "captain3@hpl.com": {"password": "CaptainThree@2026", "team": "Team Charlie"},
    "captain4@hpl.com": {"password": "CaptainFour@2026", "team": "Team Delta"},
    "captain5@hpl.com": {"password": "CaptainFive@2026", "team": "Team Echo"},
    "captain6@hpl.com": {"password": "CaptainSix@2026", "team": "Team Foxtrot"},
    "captain7@hpl.com": {"password": "CaptainSeven@2026", "team": "Team Golf"},
    "captain8@hpl.com": {"password": "CaptainEight@2026", "team": "Team Hotel"},
}

# ── MANAGERS ───────────────────────────────────────────────────────────────
MANAGER_ACCOUNTS = {
    "manager1@hpl.com": {"password": "ManagerOne@2026", "team": "Team Alpha"},
    "manager2@hpl.com": {"password": "ManagerTwo@2026", "team": "Team Bravo"},
    "manager3@hpl.com": {"password": "ManagerThree@2026", "team": "Team Charlie"},
    "manager4@hpl.com": {"password": "ManagerFour@2026", "team": "Team Delta"},
    "manager5@hpl.com": {"password": "ManagerFive@2026", "team": "Team Echo"},
    "manager6@hpl.com": {"password": "ManagerSix@2026", "team": "Team Foxtrot"},
    "manager7@hpl.com": {"password": "ManagerSeven@2026", "team": "Team Golf"},
    "manager8@hpl.com": {"password": "ManagerEight@2026", "team": "Team Hotel"},
}

CAPTAIN_EMAILS = set(CAPTAIN_ACCOUNTS.keys())
MANAGER_EMAILS = set(MANAGER_ACCOUNTS.keys())

# Team names (8 teams)
TEAM_NAMES = [
    "Team Alpha",
    "Team Bravo",
    "Team Charlie",
    "Team Delta",
    "Team Echo",
    "Team Foxtrot",
    "Team Golf",
    "Team Hotel",
]

# Starting purse per team (in INR)
TEAM_STARTING_PURSE = 10000


def detect_role(email: str) -> str:
    if email == ADMIN_EMAIL:
        return "admin"
    if email == AUCTIONEER_EMAIL:
        return "auctioneer"
    if email in CAPTAIN_EMAILS:
        return "captain"
    if email in MANAGER_EMAILS:
        return "manager"
    return "player"


def get_hardcoded_password(email: str) -> str | None:
    if email == ADMIN_EMAIL:
        return ADMIN_PASSWORD
    if email == AUCTIONEER_EMAIL:
        return AUCTIONEER_PASSWORD
    if email in CAPTAIN_ACCOUNTS:
        return CAPTAIN_ACCOUNTS[email]["password"]
    if email in MANAGER_ACCOUNTS:
        return MANAGER_ACCOUNTS[email]["password"]
    return None
