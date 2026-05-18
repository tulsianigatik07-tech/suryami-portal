# Suryami Airport Transfers Portal

## 1. Overview

Suryami Airport Transfers Portal is a B2B platform where travel agents can book rides from pickup to destination using a prepaid wallet system. Agents can create bookings and manage their rides, while admins control booking confirmations, pricing, and ride lifecycle. The system is designed to simplify booking operations for non-technical users.

---

## 2. Tech Stack

* Node.js (Backend API + business logic)
* React (Frontend dashboards)
* PostgreSQL (Database via Supabase/Neon)
* Prisma (ORM)
* Stripe / Razorpay (wallet top-ups)
* Tailwind + Shadcn UI (frontend styling)
* Sentry (error monitoring)
* WebSockets (real-time updates)
* Email service (SMTP / SendGrid)

---

## 3. Architecture / Organization

* This is a B2B portal used by travel agents and Suryami admins.
* Two roles:

  * Agent (Client)
  * Admin (System controller)
* Agents:

  * Signup / Login
  * Maintain wallet
  * Create bookings
* Admin:

  * Logs in via master credentials
  * Controls bookings, pricing, and ride lifecycle

---

## 4. User Roles

### Agent

* Signup / Login
* Wallet management
* Create bookings
* View booking history

### Admin

* Login
* View bookings
* Confirm bookings
* Manage pricing & zones
* Control ride lifecycle

---

## 5. V1 Scope (STRICT)

###  INCLUDED

#### Agent

* Signup / Login
* Wallet top-up (mock initially)
* Create booking
* View booking history
* View booking details

#### Admin

* Login
* View pending bookings
* Confirm booking
* View today’s bookings
* Mark ride as ONGOING
* Mark ride as COMPLETED
* Manage zones and pricing

#### System

* Wallet deduction on booking
* Booking lifecycle
* Email on confirmation
* Real-time notification (basic)

---

###  NOT INCLUDED (V2+)

* GPS tracking
* WhatsApp integration
* Refund system
* Driver assignment automation
* Analytics dashboards
* Multi-admin roles

---

## 6. Core Business Rules

* Agent must have sufficient wallet balance before booking
* Booking is created only after successful wallet deduction
* Initial booking status = PENDING
* Admin manually confirms booking
* Booking lifecycle:
  PENDING → CONFIRMED → ONGOING → COMPLETED
* Completed bookings cannot be edited
* All wallet transactions must be recorded
* Every booking must have a transaction reference

---

## 7. Booking Types

### Airport Transfer

* Price calculated using zones

### Full Day Ride

* Fixed price (set by admin)

---

## 8. Wallet Rules

* Wallet is created automatically on agent signup
* Top-up increases wallet balance
* Booking deducts wallet balance
* Each wallet action creates a transaction record

Transaction types:

* CREDIT (top-up)
* DEBIT (booking)

---

## 9. Database Models

### User

* id
* name
* email
* passwordHash
* role (AGENT / ADMIN)
* companyName
* createdAt
* updatedAt

---

### Wallet

* id
* userId
* balance
* createdAt
* updatedAt

---

### Transaction

* id
* walletId
* type (CREDIT / DEBIT)
* amount
* status (SUCCESS / FAILED)
* bookingId (nullable)
* createdAt

---

### Zone

* id
* pickupZone
* dropZone
* price
* active

---

### Booking

* id
* agentId
* bookingType (AIRPORT_TRANSFER / FULL_DAY)
* pickupLocation
* dropLocation
* passengerCount
* price
* status (PENDING / CONFIRMED / ONGOING / COMPLETED)
* rideDate
* createdAt
* updatedAt

---

### RideTracking

* id
* bookingId
* statusNote
* updatedAt

### Enums:

Role:
- AGENT
- ADMIN

BookingStatus:
- PENDING
- CONFIRMED
- ONGOING
- COMPLETED

TransactionType:
- CREDIT
- DEBIT

TransactionStatus:
- SUCCESS
- FAILED
---

## 10. API Contract

### Auth

* POST /auth/signup
* POST /auth/login

### Wallet

* GET /wallet
* POST /wallet/topup/mock

### Pricing

* POST /bookings/calculate-price

### Booking

* POST /bookings
* GET /bookings
* GET /bookings/:id

### Admin

* GET /admin/bookings/pending
* PATCH /admin/bookings/:id/confirm
* PATCH /admin/bookings/:id/start
* PATCH /admin/bookings/:id/complete

### Zones

* GET /zones
* POST /zones
* PATCH /zones/:id

---

## 11. Booking Flow (FINAL)

### Agent Side

1. Agent enters booking details
2. System calculates price
3. System checks wallet balance
4. If sufficient:

   * Deduct wallet
   * Create DEBIT transaction
   * Create booking (PENDING)
5. Notify admin

---

### Admin Side

1. Admin sees pending booking
2. Admin confirms → CONFIRMED
3. Admin starts ride → ONGOING
4. Admin completes ride → COMPLETED

---

## 12. Backend Architecture

backend/
src/
modules/
auth/
users/
wallets/
transactions/
bookings/
zones/
admin/
middleware/
lib/
config/
app.ts
server.ts
prisma/
schema.prisma

---

## 13. Frontend Pages

### Agent

* Login / Signup
* Dashboard
* Create Booking
* Wallet Page
* Booking History
* Booking Details

### Admin

* Login
* Dashboard
* Pending Bookings
* Today’s Bookings
* Completed Rides
* Zone Management

### Shared

* Navbar
* Sidebar
* Notifications

---

## 14. Implementation Order

### Phase 1

* Setup backend + Prisma
* Create DB schema
* Seed admin + zones

### Phase 2

* Auth system

### Phase 3

* Wallet (mock)

### Phase 4

* Pricing engine

### Phase 5

* Booking engine

### Phase 6

* Admin controls

### Phase 7

* Frontend integration

### Phase 8

* Real-time updates

### Phase 9

* Email system

### Phase 10

* Payment gateway

---

## 15. Acceptance Criteria

* Agent can signup & login
* Agent can top-up wallet
* Agent can create booking
* Wallet deduction works correctly
* Booking appears in admin dashboard
* Admin can confirm booking
* Admin can mark ride ongoing & completed
* Booking lifecycle works fully
* No inconsistent states

---

## 16. Future Scope (V2+)

* GPS tracking
* WhatsApp notifications
* Automated booking confirmation
* Analytics dashboards
* Driver assignment system
* Advanced reporting
