# `AGENT.md` — Heritage Premier League Auction Platform

*FastAPI + Supabase + Cloudinary Full Stack Architecture*

---

# PROJECT OVERVIEW

Build a **real-time football auction management platform** for:

# THE HERITAGE PREMIER LEAGUE

Date: 6th June 2026

The platform manages:

* Player registrations
* Payment verification
* Auction system
* Team management
* Live player status
* Captain & manager dashboards
* Auctioneer controls
* Admin analytics
* Real-time updates

---

# CORE TECH STACK

## Frontend

* Next.js 15 (App Router)
* TypeScript
* TailwindCSS
* Framer Motion
* ShadCN UI
* Zustand (state management)
* React Query / Tanstack Query
* Socket.IO Client

---

## Backend

* FastAPI
* SQLAlchemy
* Pydantic
* JWT Authentication
* Socket.IO / WebSockets
* Celery + Redis (notifications/jobs)
* Supabase PostgreSQL
* Cloudinary (image uploads)
* SMTP / WhatsApp API

---

# DEPLOYMENT

## Frontend

* Vercel

## Backend

* Railway / Render / EC2

## Database

* Supabase

## Media Storage

* Cloudinary

## Realtime

* Supabase Realtime OR Socket.IO server

---

# USER ROLES

| Role       | Access                       |
| ---------- | ---------------------------- |
| Player     | Register, Dashboard          |
| Admin      | Full control                 |
| Captain    | View players, bought players |
| Manager    | View players, edit team      |
| Auctioneer | Conduct auction              |

---

# AUTHENTICATION SYSTEM

Use JWT Authentication.

## Login Flow

System auto-detects role after login.

Example:

```python
if email in CAPTAIN_EMAILS:
    role = "captain"

elif email in MANAGER_EMAILS:
    role = "manager"

elif email == AUCTIONEER_EMAIL:
    role = "auctioneer"

else:
    role = "player"
```

---

# HARDCODED USERS

## Captains

8 hardcoded emails/passwords.

## Managers

8 hardcoded emails/passwords.

## Auctioneer

Single account.

## Admin

Single master admin.

Store inside:

```python
config/auth_roles.py
```

---

# DATABASE DESIGN

# TABLES

---

# 1. USERS TABLE

```sql
users
```

| Column        | Type      |
| ------------- | --------- |
| id            | UUID      |
| role          | TEXT      |
| email         | TEXT      |
| password_hash | TEXT      |
| created_at    | TIMESTAMP |

---

# 2. PLAYERS TABLE

```sql
players
```

| Column             | Type      |
| ------------------ | --------- |
| id                 | UUID      |
| user_id            | UUID      |
| full_name          | TEXT      |
| phone              | TEXT      |
| email              | TEXT      |
| year_of_study      | TEXT      |
| department         | TEXT      |
| pref_position_1    | TEXT      |
| pref_position_2    | TEXT      |
| pref_position_3    | TEXT      |
| about              | TEXT      |
| avatar_url         | TEXT      |
| payment_screenshot | TEXT      |
| payment_verified   | BOOLEAN   |
| verification_time  | TIMESTAMP |
| registration_order | INTEGER   |
| auction_status     | TEXT      |
| sold_to_team       | UUID      |
| current_pool       | INTEGER   |
| base_price         | INTEGER   |
| sold_price         | INTEGER   |
| is_sold            | BOOLEAN   |
| created_at         | TIMESTAMP |

---

# 3. TEAMS TABLE

```sql
teams
```

| Column          | Type    |
| --------------- | ------- |
| id              | UUID    |
| team_name       | TEXT    |
| logo_url        | TEXT    |
| captain_id      | UUID    |
| manager_id      | UUID    |
| purse_remaining | INTEGER |

---

# 4. AUCTION POOLS TABLE

```sql
auction_pools
```

| Column       | Type    |
| ------------ | ------- |
| id           | UUID    |
| pool_name    | TEXT    |
| order_number | INTEGER |

---

# 5. AUCTION EVENTS TABLE

Tracks history.

```sql
auction_events
```

| Column     | Type      |
| ---------- | --------- |
| id         | UUID      |
| player_id  | UUID      |
| event_type | TEXT      |
| captain_id | UUID      |
| sold_price | INTEGER   |
| created_at | TIMESTAMP |

---

# 6. NOTIFICATIONS TABLE

```sql
notifications
```

| Column  | Type    |
| ------- | ------- |
| id      | UUID    |
| user_id | UUID    |
| title   | TEXT    |
| message | TEXT    |
| is_read | BOOLEAN |

---

# PLAYER REGISTRATION FLOW

# Registration Form Fields

* Full Name
* Phone Number
* Email
* Year of Study
* Department
* Preferred Position 1
* Preferred Position 2
* Preferred Position 3
* About Yourself
* Payment Screenshot Upload

---

# QR PAYMENT FLOW

QR code is hardcoded in frontend.

Player uploads screenshot after payment.

---

# REGISTRATION LOGIC

After submit:

```python
payment_verified = False
auction_status = "pending"
```

Player CANNOT access dashboard until admin verifies payment.

---

# ADMIN VERIFICATION FLOW

Admin dashboard shows:

* Pending registrations
* Ordered FIFO
* Earliest registrations first
* Screenshot preview
* Verify button

When clicked:

```python
payment_verified = True
```

Then:

* Email notification sent
* WhatsApp notification sent
* Dashboard unlocked

---

# NOTIFICATION SYSTEM

## Email

Use:

* Resend
  OR
* SendGrid

---

## WhatsApp

Use:

* Twilio WhatsApp API

Message Example:

```txt
You have been verified for Heritage Premier League.
Login to access your dashboard.
```

---

# PLAYER DASHBOARD

# Features

## 1. Profile Card

Shows:

* Avatar
* Name
* Department
* Positions
* About

---

## 2. Auto Avatar Generation

Use:

* DiceBear API
  OR
* Random avatar dataset

Flow:

```python
avatar = random.choice(avatar_dataset)
```

Store in DB.

---

## 3. Auction Status LIVE

Realtime status:

```txt
Pending
In Auction
Sold
Unsold
```

---

## 4. Team Details

If sold:

Display:

* Team Name
* Captain Name
* Manager Name

---

## 5. Notification Center

* Verification approved
* Auction started
* Sold to team

---

# ADMIN DASHBOARD

# Core Features

---

# Analytics

## Metrics Cards

* Total Registrations
* Verified Players
* Pending Players
* Total Amount Collected
* Players Per Department
* Position Statistics

---

# Graphs

Use:

* Recharts

Charts:

* Registration trend
* Verified vs Pending
* Department distribution
* Pool-wise players

---

# Registration Queue

FIFO ordered list.

Columns:

* Name
* Time
* Screenshot
* Verify button

---

# PLAYER MANAGEMENT TABLE

Searchable table.

Filters:

* Department
* Position
* Verified

Actions:

* Verify
* Reject
* Edit
* Assign Pool

---

# CAPTAIN DASHBOARD

Captain auto-detected from email.

---

# Features

## 1. Team Details

* Team name
* Manager name
* Logo

---

## 2. Player Database

Can view ALL players.

Search + filters:

* Position
* Department
* Verified

---

## 3. Player Cards

Each card:

* Avatar
* Name
* About
* Positions
* Verified Badge

---

## 4. Bought Players Section

Shows:

* Bought players
* Sold price
* Team squad

Updates in realtime.

---

# MANAGER DASHBOARD

Everything captain sees PLUS:

## Editable Team Details

Can edit:

* Team Name
* Team Logo

Upload to Cloudinary.

---

# AUCTIONEER DASHBOARD (MOST IMPORTANT)

# MAIN CONTROL CENTER

---

# AUCTION FLOW

---

# STEP 1 — Create Pools

Auctioneer assigns players:

```txt
Pool A
Pool B
Pool C
```

based on:

* Skill
* Position
* Year

---

# STEP 2 — Set Base Prices

Each player:

```txt
₹250
₹500
₹1000
```

---

# STEP 3 — Start Pool

Auctioneer clicks:

```txt
START POOL A
```

---

# STEP 4 — Shuffle System

ONLY unsold + unvisited players.

Animation like jackpot machine.

Logic:

```python
random.choice(unvisited_players)
```

---

# STEP 5 — Live Auction Screen

Display:

* Huge player card
* Avatar
* Name
* Department
* Positions
* Base price
* About

---

# STEP 6 — Finalize Sale

Auctioneer selects:

Dropdown:

* Team
* Sold price

Clicks:

```txt
MARK SOLD
```

Then:

```python
is_sold = True
auction_status = "sold"
```

Realtime updates pushed to:

* Player dashboard
* Captain dashboard
* Manager dashboard

---

# UNSOLD FLOW

If unsold:

```python
auction_status = "unsold"
```

Can be re-added later.

---

# FINAL UNSOLD ROUND

After all pools:

Auctioneer opens:

```txt
UNSOLD ROUND
```

Only unsold players available.

---

# AUCTION STATES

```txt
pending
in_pool
currently_auctioning
sold
unsold
```

---

# REALTIME ARCHITECTURE

Use WebSockets.

## Events

```txt
player_verified
auction_started
player_selected
player_sold
player_unsold
team_updated
```

---

# SOCKET FLOW

Backend emits:

```python
socket.emit("player_sold", data)
```

Frontend auto updates.

---

# LANDING PAGE

# HERO SECTION

Use attached poster theme.

Visual Theme:

* Neon football aesthetic
* Electric pink + blue
* Stadium glow
* Cyber sports UI

---

# HERO CONTENT

```txt
THE HERITAGE PREMIER LEAGUE
Honor the Past. Play for the Legacy.
```

---

# EVENT DETAILS

| Item            | Value             |
| --------------- | ----------------- |
| Date            | 6th June 2026     |
| Venue           | Gods Turf         |
| Format          | League + Knockout |
| Team Size       | 7+3               |
| Teams           | 8                 |
| Entry           | ₹250              |
| Manager Entry   | ₹300              |
| Early Bird      | ₹280              |
| Minimum Matches | 3                 |
| Format          | Auctioned         |

---

# COUNTDOWN TIMER

Realtime countdown till:

```txt
6 June 2026
```

---

# LANDING PAGE SECTIONS

## 1. Hero

## 2. Tournament Details

## 3. Prize Section

* Winner Trophy
* Runner Trophy
* Optional 3rd Place

## 4. Auction Format Explanation

## 5. Registration CTA

## 6. FAQs

## 7. Sponsors/Footer

---

# FILE STRUCTURE

# FRONTEND

```txt
frontend/
│
├── app/
│   ├── login/
│   ├── register/
│   ├── dashboard/
│   ├── admin/
│   ├── captain/
│   ├── manager/
│   ├── auctioneer/
│
├── components/
├── hooks/
├── lib/
├── store/
├── types/
├── services/
└── utils/
```

---

# BACKEND

```txt
backend/
│
├── app/
│   ├── api/
│   ├── core/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   ├── sockets/
│   ├── utils/
│   ├── auth/
│   └── main.py
│
├── alembic/
└── requirements.txt
```

---

# IMPORTANT APIs

# AUTH

```txt
POST /auth/login
POST /auth/register
GET /auth/me
```

---

# PLAYER

```txt
GET /players
GET /players/:id
POST /players/register
```

---

# ADMIN

```txt
POST /admin/verify-player
POST /admin/reject-player
GET /admin/analytics
```

---

# AUCTION

```txt
POST /auction/start-pool
POST /auction/shuffle
POST /auction/mark-sold
POST /auction/mark-unsold
```

---

# TEAM

```txt
POST /team/update-logo
POST /team/update-name
```

---

# CLOUDINARY STRUCTURE

```txt
/player-payments
/team-logos
/player-avatars
```

---

# SECURITY

* JWT authentication
* Role guards
* Rate limiting
* File upload validation
* Supabase Row Level Security
* HTTPS only

---

# FUTURE FEATURES

* Live bidding system
* Auction display screen
* TV mode
* Match scheduling
* Fixtures
* Live leaderboard
* AI player recommendations
* OTP verification

---

# UI/UX STYLE GUIDE

# Design Language

* FIFA Ultimate Team inspired
* Neon sports theme
* Dark background
* Glow cards
* Glassmorphism
* Animated transitions

---

# COLORS

```txt
Primary Pink: #ff0088
Electric Blue: #00cfff
Dark BG: #050816
```

---

# FONT PAIRING

Headings:

* Bebas Neue

Body:

* Inter

---

# PRIORITY IMPLEMENTATION ORDER

# PHASE 1

* Auth
* Registration
* Admin verification
* Supabase integration

# PHASE 2

* Dashboards
* Team systems
* Cloudinary uploads

# PHASE 3

* Auction engine
* Realtime sockets

# PHASE 4

* Analytics
* Polish UI
* Landing page animations

---

# FINAL PRODUCT GOAL

A fully professional:

* Real-time football auction platform
* With live player tracking
* Auction control system
* Beautiful sports UI
* Realtime updates
* Admin analytics
* Team management
* Production-ready architecture

Suitable for:

* College football leagues
* Esports auctions
* IPL-style tournaments
* Franchise tournaments
.env:


Target File,Variable Name,Exact Value
frontend/.env.local,NEXT_PUBLIC_SUPABASE_URL,https://racuhnjmjrnvunblnnkp.supabase.co
frontend/.env.local,NEXT_PUBLIC_SUPABASE_ANON_KEY,sb_publishable_eeuuEaLD6HfvHOzZmuQ4pQ_nDmRHcJJ
frontend/.env.local,NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,dsrnrr0he
frontend/.env.local,NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,hpl_frontend_upload
backend/.env,DATABASE_URL,postgresql+asyncpg://postgres.racuhnjmjrnvunblnnkp:Heritage%402026prem@aws-1-ap-southeast-2.pooler.supabase.com:6543/postgres
backend/.env,CLOUDINARY_URL,cloudinary://181669317462742:UZZ9GeU4kU4ZVG-qyqtwWcJgRjs@dsrnrr0he


additoonal image compression:
That is the absolute best way to protect your free tier. By compressing and resizing images the moment they are uploaded, you drastically reduce both your storage and bandwidth consumption.

Since we set up an **Unsigned Upload Preset** in Cloudinary, you can enforce these limits directly on their servers. This guarantees that even if a user tries to upload a massive 10MB photo from their phone, Cloudinary will shrink it down to a few kilobytes *before* saving it to your vault.

Here are the two steps to lock down your image upload sizes.

### Method 1: Enforce Compression on the Cloudinary Preset (Crucial)

This is the most important step because it handles the actual file reduction on Cloudinary's side via "Incoming Transformations."

1. Log into your Cloudinary Dashboard and click the **Gear Icon (Settings)**.
2. Go to the **Upload** tab and scroll down to **Upload presets**.
3. Click **Edit** next to your `hpl_frontend_upload` preset.
4. On the left sidebar of the edit screen, click on **Upload Manipulations**.
5. Under **Incoming Transformations**, click **Edit** and set the following:
* **Width:** 800 (or 1000 — plenty large for web avatars and logos).
* **Height:** 800
* **Crop:** Limit (This ensures it only scales down images larger than 800x800, but won't stretch smaller ones).
* **Format:** Auto (`f_auto`) - Converts heavy PNGs/JPGs into highly efficient formats like WebP or AVIF.
* **Quality:** Auto (`q_auto`) - Cloudinary's AI will compress the image to the smallest size possible without visible quality loss.


6. Click **OK**, then click **Save** at the top of the preset screen.

*Result: A 5MB smartphone photo will now automatically be stored as a ~50KB WebP file.*

---

### Method 2: Restrict the Frontend Upload Widget (Client-Side)

While Cloudinary handles the compression, it's good UX to prevent users from selecting absurdly large files (like 50MB raw files) in their browser in the first place.

When you implement the Cloudinary Upload Widget in your Next.js frontend, pass the `maxImageFileSize` parameter.

Here is how your widget configuration should look:

```javascript
const widgetOptions = {
  cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
  sources: ['local', 'camera'],
  multiple: false,       // Only allow one image at a time
  maxImageFileSize: 5000000, // 5MB limit (in bytes)
  clientAllowedFormats: ['images'], // Only allow image files
  styles: {
    palette: {
      window: "#09090b", // Matches your zinc-950 dark mode
      windowBorder: "#06b6d4", // Matches your cyan-500 accent
      tabIcon: "#d946ef", // Matches your magenta-500 accent
      textDark: "#ffffff",
      textLight: "#ffffff",
    }
  }
};

```

By combining these two methods, your application will only accept standard image sizes and will aggressively compress them before storage, virtually guaranteeing you will never hit the 25-credit limit for this tournament.