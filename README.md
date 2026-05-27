# Heritage Premier League (HPL) 2026 🏏

A complete, full-stack application designed to host and manage a live, real-time campus cricket auction. The platform is built with a premium "Cyber Sports" aesthetic, featuring glassmorphism elements, neon accents, and real-time updates.

## 🚀 Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, Vanilla CSS (Custom Design System), `socket.io-client`
- **Backend:** FastAPI, SQLAlchemy (Async), PostgreSQL (via Supabase), PyJWT
- **Real-time Engine:** `python-socketio` (ASGI)
- **Asset Management:** Cloudinary API

---

## ✨ Features Implemented

### 1. Thematic Cyber Sports UI
- High-fidelity **Dark Mode** interface with electric pink and cyan blue accents.
- Dynamic **Live Countdown Timer** on the landing page leading up to the draft.
- Custom reusable UI components (`Card`, `Button`, `Input`) enhanced with glassmorphism and micro-animations.

### 2. Comprehensive Role-Based Access Control (RBAC)
Secure JWT-based authentication supporting 5 distinct roles:
- **Admin:** System overseers who verify payments and assign pools.
- **Auctioneer:** The host who controls the live bidding war.
- **Manager:** Team owners who configure team branding.
- **Captain:** Team leaders managing the squad and auction purse.
- **Player:** Registered participants tracking their auction status.

### 3. Dedicated Role Dashboards
- **Player Dashboard:** Allows registered players to view their profile, preferred positions, and track their real-time auction status (e.g., Verification Pending, In Pool, Sold). Instantly updates with team details once sold.
- **Admin Control Center:** Provides full oversight of analytics, pending registrations, and a comprehensive player management table. Admins can verify/reject players via uploaded screenshots and assign verified players to specific auction pools with base prices.
- **Captain & Manager Dashboard:** Displays the team's remaining virtual purse and current 15-man squad. **Managers** receive exclusive controls to update the team name and upload custom team logos via Cloudinary. Features a full Player Database table for scouting before the auction.
- **Auctioneer Dashboard:** The nerve center for the live event. Auctioneers can start specific pools, shuffle the player queue, and mark players as Sold (to a specific team for a set price) or Unsold.

### 4. Real-time Live Public View (`/live`)
- A fully public dashboard that anyone can access to watch the auction unfold.
- Connects directly to the WebSocket server. When the auctioneer marks a player as sold, this screen instantly flashes the update and re-fetches the latest state without requiring a page refresh.

### 5. Media Management
- Seamless integration with **Cloudinary** using `next-cloudinary`.
- Players upload mandatory **Payment Screenshots** during registration.
- Managers upload **Team Logos** directly from their dashboard.

---

## 🛠️ How to Run Locally

### Prerequisites
- Python 3.10+
- Node.js 18+
- Supabase (PostgreSQL) Database URL
- Cloudinary Account Credentials

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Activate your virtual environment and install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```
   *The backend will be available at `http://localhost:8000`*

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the Next.js development server:
   ```bash
   npm run dev
   ```
   *The frontend will be available at `http://localhost:3000`*

---

## 🧪 Testing the Flows

The database comes pre-seeded with specific roles. Use these credentials to test the various dashboards:

- **Admin Login:** `admin@hpl.com` / `HplAdmin@2026`
- **Auctioneer Login:** `auctioneer@hpl.com` / `Auctioneer@2026`
- **Manager Login:** `manager_csk@hpl.com` / `Manager@2026`
- **Captain Login:** `captain_csk@hpl.com` / `Captain@2026`

To test the **Player Flow**, simply register a new account on the landing page, then log in as an Admin to verify and assign them to a pool!
