# Suryami — B2B Airport Transfers & Chauffeur Portal

A full-stack B2B platform for travel agents to book Dubai airport transfers and full-day chauffeur services.

## Tech stack

**Backend:** Node.js, Express, PostgreSQL (Supabase), Prisma ORM, JWT auth, Joi validation

**Frontend:** React 18, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, React Router v6, React Hook Form + Zod, Mapbox GL JS + Mapbox Draw

## Key features

**For travel agents:**
- Multi-step booking flow (airport transfer or full-day chauffeur)
- Address autocomplete with zone auto-detection
- Real-time pricing based on zone-to-vehicle matrix
- Wallet-based payment with transaction history

**For admins:**
- Interactive map dashboard with 22+ service zones (circles + polygons)
- Floating toolbar for zone customization (radius, color, visibility) with audit logging
- Polygon drawing for visual zone boundaries
- Zone pricing per vehicle per direction
- Booking and refund management

## Architecture highlights

- **Zone matching:** Address autocomplete returns lat/lng, then point-in-polygon (Turf.js) determines which zone — drives pricing.
- **Audit logging:** Every admin zone change writes to ZoneAuditLog with admin email and before/after diff.
- **Persistence-aware auth:** Zustand uses onRehydrateStorage callback to prevent protected route from redirecting to login during the brief localStorage rehydration window.
- **External system sync:** Mapbox is imperative, React is declarative. Used useRef + React Query dataUpdatedAt pattern to reliably sync data into Mapbox layers despite React Query reference equality.

## Setup

Backend:
\`\`\`
cd backend
cp .env.example .env
npm install
npx prisma generate
node src/server.js
\`\`\`

Frontend:
\`\`\`
cd frontend
cp .env.example .env
npm install
npm run dev
\`\`\`

## Project structure

\`\`\`
backend/   Node + Express + Prisma (modules/ for domains, prisma/ for schema)
frontend/  React + Vite (src/api, src/components, src/pages, src/store)
\`\`\`

## Notes

Working B2B product. On roadmap: deploy automation, test coverage, payment gateway, email notifications.
