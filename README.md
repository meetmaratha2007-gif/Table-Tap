# TableTap — Restaurant QR Ordering & Operations Platform

TableTap is a contactless QR table-ordering and live restaurant management platform designed for restaurants, cafes, and bars.

---

## Architecture Overview

- **`client/`**: React + Vite + Tailwind CSS + React Router + Socket.io client
  - **Marketing landing page** at `/` (3D hero with Three.js / React Three Fiber, GSAP, Framer Motion)
  - **Customer table menu page** at `/r/:restaurantSlug/t/:tableNumber` (ultra-lightweight, mobile-first, zero 3D/heavy dependencies, code-split with `React.lazy`)
  - **Admin operations portal** at `/admin` (code-split lightweight dashboard for owner, manager, reception, and floor staff):
    - `/admin/login`: role-aware login with quick-fill demo buttons
    - `/admin/orders`: 3-column Kanban order dispatch board with Web Audio API chime alerts
    - `/admin/service`: floor staff & waiter view grouped by table with quick-touch status buttons
    - `/admin/tables`: live table grid, drawer breakdown, printable thermal bills, and checkout payments
    - `/admin/availability`: 86'd dish availability toggle with instant customer-facing WebSocket sync
- **`server/`**: Node.js (ES modules), Express, MongoDB (Mongoose), Socket.io, JWT Authentication
  - Multi-tenant data isolation (`restaurantId` enforced via `tenantScope` middleware)
  - Role-based authorization (`superadmin`, `owner`, `manager`, `reception`, `staff`)
  - Real-time event broadcasting (`order:new`, `order:updated`, `session:closed`, `menu:availability`)
  - Public menu API with in-memory 10-second TTL caching and per-IP rate limiting

---

## Quick Start: Run the Whole Demo

### 1. Configure Environment

Ensure `server/.env` is configured (or copy from `server/.env.example`):
```env
PORT=5001
USE_MEMORY_DB=true
JWT_SECRET=super_secret_tabletap_jwt_key_2026
CLIENT_URL=http://localhost:5173

SUPERADMIN_EMAIL=superadmin@tabletap.in
SUPERADMIN_PASSWORD=SuperAdmin@TableTap2026!

DEMO_OWNER_EMAIL=owner@democafe.in
DEMO_OWNER_PASSWORD=Demo1234
DEMO_MANAGER_EMAIL=manager@democafe.in
DEMO_MANAGER_PASSWORD=Demo1234
DEMO_RECEPTION_EMAIL=reception@democafe.in
DEMO_RECEPTION_PASSWORD=Demo1234
DEMO_STAFF_EMAIL=waiter@democafe.in
DEMO_STAFF_PASSWORD=Demo1234
```

> **PORT NOTE (macOS AirPlay Compatibility):**
> macOS Monterey, Ventura, Sonoma, and Sequoia bind port 5000 by default for Control Center AirPlay Receiver. TableTap defaults to port **5001** for the backend server across all configurations.

### 2. Start Backend & Frontend

In terminal 1 (server):
```bash
cd server
npm run dev
```
*(When `USE_MEMORY_DB=true`, an in-memory MongoDB instance spins up automatically and auto-seeds Demo Cafe with 10 tables, 6 categories, 28 dishes, and demo staff accounts).*

In terminal 2 (client):
```bash
cd client
npm run dev
```

### 3. Demo Credentials

| Role | Email | Password | Allowed Dashboards |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@democafe.in` | `Demo1234` | Orders, Service, Tables, Availability |
| **Manager** | `manager@democafe.in` | `Demo1234` | Orders, Service, Tables, Availability |
| **Reception** | `reception@democafe.in` | `Demo1234` | Orders, Service, Tables, Availability |
| **Staff (Waiter)** | `waiter@democafe.in` | `Demo1234` | Service, Availability |

---

## Two-Window Walkthrough (Live Order to Payment)

Test the end-to-end real-time restaurant flow by opening two browser windows side by side:

### Window 1 (Customer Phone View)
- Open: **`http://localhost:5173/r/demo-cafe/t/1`**
- Represents a guest sitting at **Table 1** scanning the table QR code.

### Window 2 (Staff / Counter View)
- Open: **`http://localhost:5173/admin/login`**
- Click **"Demo Reception"** (or **"Demo Owner"**) to fill credentials, then click **"Sign In"**.
- You will land on the **Live Orders Counter** (`/admin/orders`). Click **"Enable Sound Alerts"** to activate the Web Audio API chime.

---

### Step-by-Step Interactive Flow:

1. **Place Customer Order (Window 1)**:
   - Select dishes (e.g. *Classic Cold Coffee*, *Paneer Tikka Roll*), choose spice level, add notes, and tap **"Place Order"**.
   - Window 1 shows the live order tracker: status is **"Order Received"**.

2. **Instant Audio Alert & Kanban Placement (Window 2)**:
   - Window 2 immediately plays a dual-tone synthetic Web Audio chime and displays a toast: `🔔 New Order #1 placed for Table 1!`.
   - The browser tab updates to `(1) New Orders • TableTap`.
   - The order card appears in the **New Orders** column with live elapsed timer.

3. **Kitchen / Floor Dispatch**:
   - On Window 2 (`/admin/orders`), tap **"👨‍🍳 Send to Staff"**.
   - The card transitions to the **With Staff** column.
   - Switch to or open **`/admin/service`** (logged in as waiter or reception) to see the order grouped under **TABLE 1**.
   - Tap **"🔔 Mark Ready"** when food is plated.
   - Tap **"✅ Mark Served to Table"** once served to the guests.

4. **Table Grid & Billing (`/admin/tables`)**:
   - Navigate to **`/admin/tables`**.
   - **Table 1** card is highlighted as **Occupied** with elapsed time, order count, and running total (₹).
   - Tap **Table 1** to open the slide-over side drawer.
   - View all session orders and breakdown (Subtotal, GST, Grand Total).
   - Tap **"🖨️ Print Bill"** to preview a thermal receipt.

5. **Atomic Payment & Session Close**:
   - Tap **"💳 Take Payment & Close"**.
   - Select payment method (**Cash**, **UPI**, or **Card**) and tap **"Complete Payment"**.
   - If unserved orders remain, the server returns `409 ORDERS_PENDING`; click **"Close Anyway"** to force close, or serve them first.
   - Payment completes atomically: Table 1 turns green (**Free**), and Socket.io broadcasts `"session:closed"`.
   - The customer screen (Window 1) updates to inform the guest that the visit is completed.

6. **86'd Dish Availability (`/admin/availability`)**:
   - In Window 2, go to **`/admin/availability`**.
   - Toggle any dish (e.g. *Cold Coffee*) to **Unavailable**.
   - In Window 1 (Customer Menu), the dish instantly switches to disabled/out-of-stock without refreshing the page!

---

## Production Bundle & Performance

The client app strictly code-splits heavy 3D/animation libraries away from customer and admin pages:

```
dist/assets/index-DKgzKw5f.css                    51.58 kB │ gzip:   8.63 kB
dist/assets/PlaceholderPage-CtKWNgbb.js            0.72 kB │ gzip:   0.41 kB
dist/assets/audioAlert-D85FJe6_.js                 1.02 kB │ gzip:   0.50 kB
dist/assets/AdminLayout-DEx9hNxU.js                5.19 kB │ gzip:   1.58 kB
dist/assets/AdminLoginPage-LA5N9zif.js             5.44 kB │ gzip:   1.76 kB
dist/assets/AdminServicePage-452ReiPF.js           7.60 kB │ gzip:   2.66 kB
dist/assets/AdminAvailabilityPage-CLDyFOzR.js      7.61 kB │ gzip:   2.69 kB
dist/assets/AdminOrdersPage-I1pspKKk.js           15.56 kB │ gzip:   3.98 kB
dist/assets/AdminTablesPage-ar1C6B9m.js           16.95 kB │ gzip:   4.53 kB
dist/assets/CustomerMenuPage-DItwzr9E.js          35.66 kB │ gzip:   9.34 kB
dist/assets/index-DTNVoqz5.js                    291.39 kB │ gzip:  97.09 kB
dist/assets/App-Bao94kqb.js                    1,098.05 kB │ gzip: 314.79 kB
```

- **Customer Menu Page Chunk**: ~35 kB (9.3 kB gzipped) — zero Three.js, zero GSAP.
- **Admin Dashboards**: ~5–17 kB per screen (1.5–4.5 kB gzipped).
- **Three.js & GSAP**: strictly isolated inside `App-*.js` (marketing landing page only).

---

## Automated Backend Verification Suite

Run the full curl automated test suite covering authentication, permissions, pending order safety, and multi-tenant isolation:

```bash
# 1. Login Reception
RECEPTION_TOKEN=$(curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "reception@democafe.in", "password": "Demo1234"}' | jq -r .token)

# 2. Staff user token
STAFF_TOKEN=$(curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "waiter@democafe.in", "password": "Demo1234"}' | jq -r .token)

# Test (a): GET /api/tables/status as reception -> 200 OK
curl -i -X GET http://localhost:5001/api/tables/status \
  -H "Authorization: Bearer $RECEPTION_TOKEN"

# Test (b): Pay session with unserved orders -> 409 ORDERS_PENDING, then force: true -> 200 OK
curl -i -X POST http://localhost:5001/api/sessions/<SESSION_ID>/pay \
  -H "Authorization: Bearer $RECEPTION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method": "cash"}'

curl -i -X POST http://localhost:5001/api/sessions/<SESSION_ID>/pay \
  -H "Authorization: Bearer $RECEPTION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method": "cash", "force": true}'

# Test (c): Paying same session twice -> 409 Conflict
curl -i -X POST http://localhost:5001/api/sessions/<SESSION_ID>/pay \
  -H "Authorization: Bearer $RECEPTION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method": "cash", "force": true}'

# Test (d): Staff role blocked from tables status & session checkout -> 403 Forbidden
curl -i -X GET http://localhost:5001/api/tables/status \
  -H "Authorization: Bearer $STAFF_TOKEN"

curl -i -X POST http://localhost:5001/api/sessions/<SESSION_ID>/pay \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"method": "cash"}'

# Test (e): Owner of another tenant getting 404 on someone else's session
curl -i -X GET http://localhost:5001/api/sessions/<DEMO_CAFE_SESSION_ID> \
  -H "Authorization: Bearer $OTHER_TENANT_OWNER_TOKEN"
```

---

## Production Deploy Checklist

Follow this checklist before launching TableTap in a live production environment.

### 1. Production Environment Variables

Ensure these environment variables are configured in your production environment settings (e.g. Render / Railway dashboard). **Never commit real secrets or `.env` files to git.**

#### Backend (`server/.env`)
| Variable Name | Description | Production Requirement |
| :--- | :--- | :--- |
| `PORT` | HTTP server listening port | e.g. `5001` or provided automatically by Render (`10000`) |
| `NODE_ENV` | Application environment mode | Must be set to `production` |
| `MONGO_URI` | MongoDB connection string | Production Atlas connection URI (starts with `mongodb+srv://`) |
| `USE_MEMORY_DB` | Flag for in-memory database | Must be set to `false` in production |
| `JWT_SECRET` | Secret key for signing JSON Web Tokens | Must be a strong, random key of **at least 32 characters** |
| `CLIENT_URL` | Allowed frontend origin for CORS | Exact frontend URL(s), comma-separated (e.g. `https://app.yourdomain.com`) |
| `PUBLIC_APP_URL` | Public base URL used for customer QR scan codes | **Must start with `https://`** (e.g. `https://app.yourdomain.com`) |
| `SUPERADMIN_EMAIL` | Initial super-administrator email | Valid superadmin email |
| `SUPERADMIN_PASSWORD` | Initial super-administrator password | Strong password (at least 10 chars, not common) |

> ⚠️ **CRITICAL REMINDER: SET `PUBLIC_APP_URL` BEFORE PRINTING QR CODES**
> Customer QR codes encode the base URL configured in `PUBLIC_APP_URL`. If this variable points to `localhost`, a private LAN IP (e.g., `192.168.x.x`), or an unencrypted `http://` domain, customer smartphones will be unable to open the menu. Always configure `PUBLIC_APP_URL` to your production HTTPS domain (e.g. `https://yourrestaurant.com`) before printing QR cards. The QR Print page (`/admin/setup/qr-print`) will display a red safety banner and block printing if `PUBLIC_APP_URL` is unsafe.

#### Frontend (`client/.env.production`)
| Variable Name | Description | Production Requirement |
| :--- | :--- | :--- |
| `VITE_API_URL` | Public URL of the backend API | Full HTTPS URL of deployed backend (e.g. `https://api.yourdomain.com`) |

---

### 2. MongoDB Atlas Setup Steps

1. **Create Cluster**:
   - Log in to [MongoDB Atlas](https://cloud.mongodb.com).
   - Create a free (M0) or dedicated production cluster.
2. **Database User & Permissions**:
   - Go to **Security > Database Access**.
   - Create a user with `Read and write to any database` permission.
   - Choose **Password** authentication and generate a strong password without special characters that break URI encoding (or URL-encode them).
3. **Network Access / IP Allow-list**:
   - Go to **Security > Network Access**.
   - For cloud platforms (Render, Railway), add `0.0.0.0/0` (Allow Access from Anywhere) or configure static outbound IPs if your hosting tier supports it.
4. **Obtain Connection String**:
   - Click **Connect > Drivers > Node.js**.
   - Copy connection string (`mongodb+srv://...`) and replace placeholders.
5. **Synchronize Database Indexes**:
   - After deploying, run:
     ```bash
     cd server && npm run sync-indexes
     ```
   - This ensures all compound, multi-tenant, and unique indexes are active.

---

### 3. Render.com Backend Deploy Steps

1. Create a new **Web Service** on [Render](https://render.com).
2. Connect your TableTap Git repository.
3. Configure service settings:
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (or leave default for Render)
   - `MONGO_URI`: `mongodb+srv://<username>:<password>@cluster.mongodb.net/tabletap?retryWrites=true&w=majority`
   - `USE_MEMORY_DB`: `false`
   - `JWT_SECRET`: *(32+ character random secret)*
   - `CLIENT_URL`: `https://your-frontend.vercel.app`
   - `PUBLIC_APP_URL`: `https://your-frontend.vercel.app`
5. Click **Create Web Service**.
6. Verify deployment by visiting `https://<your-render-service>.onrender.com/api/health` — should return `{"status":"ok","db":"up","uptime":...}`.

---

### 4. Vercel Frontend Deploy Steps

1. Create a new Project on [Vercel](https://vercel.com).
2. Import your TableTap Git repository.
3. Configure project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Configure Environment Variables:
   - `VITE_API_URL`: `https://<your-render-service>.onrender.com` (HTTPS URL of your backend)
5. Deploy project.
6. Verify that single-page application (SPA) routing works across all paths via `client/vercel.json` rewrites.
7. Update `CLIENT_URL` and `PUBLIC_APP_URL` on Render with your final Vercel domain.
