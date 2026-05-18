# Suryami Portal - Tasks



##  PHASE 1 — Project Setup

*  Create project folder
*  Create backend and frontend folders
*  Initialize backend (npm init)
*  Install dependencies (express, prisma, etc.)
*  Initialize Prisma
*  Setup PostgreSQL database (Supabase/Neon)
*  Add DATABASE_URL in .env
*  Test DB connection


##  PHASE 2 — Database

*  Generate Prisma schema from spec.md
*  Add enums (Role, BookingStatus, TransactionType)
*  Define relations (User ↔ Wallet ↔ Booking)
*  Run migration (create tables)
*  Generate Prisma client
*  Open Prisma Studio and verify tables


##  PHASE 3 — Seeding

*  Create seed script
*  Add default ADMIN user
*  Add sample zones
*  Run seed script
*  Verify data in DB


##  PHASE 4 — Authentication

*  Setup Express server
*  Create auth module
*  Implement signup (Agent)
*  Implement login (Agent/Admin)
*  Hash passwords (bcrypt)
*  Generate JWT token
*  Create auth middleware
*  Test auth endpoints


##  PHASE 5 — Wallet System

*  Create wallet on signup
*  GET wallet balance API
*  Create mock top-up API
*  Add CREDIT transaction logic
*  Verify wallet updates correctly


##  PHASE 6 — Pricing Engine

*  Create pricing service
*  Implement zone-based pricing
*  Implement full-day pricing
*  Create calculate-price API
*  Test pricing logic


##  PHASE 7 — Booking Engine (CRITICAL)

*  Create booking API
*  Validate input fields
*  Check wallet balance
*  Deduct wallet balance
*  Create DEBIT transaction
*  Create booking (PENDING)
*  Test full booking flow


##  PHASE 8 — Admin Controls

*  Get pending bookings API
*  Confirm booking API
*  Start ride API (ONGOING)
*  Complete ride API (COMPLETED)
*  Test booking lifecycle


##  PHASE 9 — Frontend Integration

*  Setup React app
*  Setup routing
*  Create auth pages
*  Create agent dashboard
*  Create booking form
*  Connect APIs to frontend
*  Create admin dashboard


##  PHASE 10 — Real-time System

*  Setup WebSocket / Socket.io
*  Emit event on booking creation
*  Emit event on status change
*  Connect admin dashboard to sockets



##  PHASE 11 — Email System

*  Setup email service
*  Send email on booking confirmation
*  Test email flow



##  PHASE 12 — Payments (Final)

*  Integrate Stripe/Razorpay
*  Replace mock top-up
*  Handle payment success
*  Update wallet on payment
*  Store transaction reference



##  FINAL CHECK

*  Agent flow works end-to-end
*  Admin flow works end-to-end
*  Booking lifecycle correct
*  Wallet system consistent
*  No broken APIs

