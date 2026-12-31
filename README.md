# LAKSHMI TYRES — Full-Stack E-Commerce & Automobile Service Platform

**Tagline:** *Every Journey Begins with Confidence.*  
**Location:** Velur, Namakkal, Tamil Nadu, India  
**Phone / WhatsApp:** `+91 95005 15822`  
**Languages:** English & Tamil (`EN` / `தமிழ்`)

---

## Project Structure

```text
.
├── prisma/
│   ├── schema.prisma            # Local SQLite Prisma schema
│   ├── schema.postgres.prisma   # Production PostgreSQL schema (Render / Railway)
│   ├── seed.ts                  # Idempotent sample catalogue seed script
│   └── dev.db                   # Local SQLite database file
├── server/
│   ├── auth.ts                  # scrypt password hashing + HMAC Bearer tokens
│   ├── prisma.ts                # Shared PrismaClient singleton
│   ├── uploads.ts               # Safe multer uploads (JPEG/PNG/WebP, 5 MB max)
│   ├── validation.ts            # Zod schemas for all API payloads
│   └── routes/
│       ├── public.ts            # Catalogue, tyre finder, services, bookings, enquiries, orders
│       ├── customer.ts          # Customer register/login, profile, addresses, order history
│       └── admin.ts             # RBAC-protected admin CRUD, uploads, bootstrap & analytics
├── server.ts                    # Express server + Vite middleware (dev) / static dist (prod)
├── public/assets/aistudio/      # Lakshmi Tyres emblem logo
├── uploads/                     # Uploaded product images (created automatically)
├── src/
│   ├── components/              # Navbar, Footer, HomePage, CatalogPage, ProductDetailPage,
│   │                            # CartDrawer, EnquiryModal, ServicesPage, OffersPage,
│   │                            # ContactPage, AccountPage, AdminPage
│   ├── lib/
│   │   ├── api.ts               # API client (supports VITE_API_BASE_URL)
│   │   ├── firebase.ts          # Genuine Firebase Phone OTP helper (env-gated)
│   │   └── i18n.ts              # English & Tamil translations + business constants
│   ├── App.tsx
│   ├── index.css
│   └── types.ts
├── .env.example
└── package.json
```

---

## Quick Start in VS Code (Local SQLite)

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env

# 3. Generate Prisma client, push SQLite schema, and seed sample data
npm run db:setup

# 4. Run full-stack app (Express API + Vite frontend on http://localhost:3000)
npm run dev
```

On first visit to **Admin Portal** (link in the footer), if `ADMIN_PASSCODE` is empty in `.env`, you will see a **one-time first-run Admin Setup** form to create your administrator email & password (hashed with `scrypt` in SQLite). Once initialized, that setup form locks permanently.

> **Important:** All seeded products, prices, stock levels, offers, and reviews are clearly labelled **sample demonstration data**. Replace them from the Admin Dashboard with actual Velur showroom inventory before launch.

---

## Enabling Genuine Firebase Phone OTP

Simulated OTP verification is intentionally disabled. To enable real SMS OTP authentication:

1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Phone**.
3. Add your local/production domain under **Authorized domains**.
4. Copy your Web App config into `.env`:

```env
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="..."
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_STORAGE_BUCKET="..."
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."
```

---

## Enabling Inline Google Maps Embed

Open **Contact & Location** works out of the box with a direct Google Maps search/directions link (no invented street coordinates). Once you have your exact street address & embed URL from Google Maps (*Share → Embed a map*), set:

```env
VITE_GOOGLE_MAPS_EMBED_URL="https://www.google.com/maps/embed?pb=..."
```

---

## Production Build & Deployment

### Backend (Render / Railway + PostgreSQL)

1. Provision a PostgreSQL database on Render or Railway.
2. Set environment variables on your backend service:
   - `NODE_ENV=production`
   - `DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/lakshmi_tyres?schema=public"`
   - `AUTH_SECRET="<strong-random-32-char-secret>"`
   - `ADMIN_PASSCODE="<strong-admin-passcode>"` (or claim via Admin Setup)
   - `CORS_ORIGIN="https://your-vercel-domain.vercel.app"`
3. Build & start commands:

```bash
# Push PostgreSQL schema & seed (once)
npx prisma generate --schema=prisma/schema.postgres.prisma
npx prisma db push --schema=prisma/schema.postgres.prisma
npm run db:seed

# Build & start
npm run build
npm run start
```

Attach a persistent disk mounted at `./uploads` if you upload product images via Admin.

### Frontend (Vercel)

1. Import this repository into Vercel.
2. Set Environment Variables:
   - `VITE_API_BASE_URL="https://your-backend-service.onrender.com"`
   - Optional `VITE_FIREBASE_*` and `VITE_GOOGLE_MAPS_EMBED_URL`
3. Build Command: `vite build` | Output Directory: `dist`.

---

## Security Highlights

- All SQL queries run through parameterized Prisma ORM operations.
- Customer & Admin passwords are hashed using `crypto.scrypt` with random per-user salt and verified using timing-safe comparison.
- Admin routes verify signed HMAC-SHA256 Bearer tokens held strictly in React memory (no tokens persisted in `localStorage`).
- Order totals, discounts, and stock decrements execute atomically on the server inside `prisma.$transaction`.
- Uploaded images restrict MIME types to JPEG, PNG, and WebP (max 5 MB) and serve safely from `/uploads` with path confinement checks.
