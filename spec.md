# Suryami Airport Transfers Portal

## 1. Overview

Suryami Airport Transfers Portal = B2B platform. Travel agents book rides pickup→destination via prepaid wallet. Agents create/manage bookings. Admins control confirmations, pricing, ride lifecycle, and refunds. Built for non-technical users.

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

* B2B portal. Travel agents + Suryami admins.
* Two roles:
  * Agent (Client)
  * Admin (System controller)
* Agents:
  * Signup / Login
  * Maintain wallet
  * Create bookings
  * Cancel bookings (triggers refund request)
  * File service complaints (within 24h of pickup)
* Admin:
  * Login via master credentials
  * Control bookings, pricing, ride lifecycle
  * Approve / reject all refund requests
  * Adjust wallet balances

---

## 4. User Roles

### Agent
* Signup / Login
* Wallet management
* Create bookings
* Cancel bookings
* File service complaints
* View booking history
* View refund request status

### Admin
* Login
* View bookings
* Confirm bookings
* Manage pricing & zones
* Control ride lifecycle
* Review and approve/reject refund requests
* Adjust wallet balances (with audit trail)

---

## 5. V1 Scope

### INCLUDED

#### Agent
* Signup / Login
* Wallet top-up (mock initially)
* Create booking
* Cancel booking (auto-creates refund request)
* File service complaint (within 24h window)
* View booking history
* View booking details
* View refund request status
* View refund policy

#### Admin
* Login
* View pending bookings
* Confirm booking
* View today's bookings
* Mark ride as ONGOING
* Mark ride as COMPLETED
* Manage zones and pricing
* View pending refund requests
* Approve / reject refund requests (with optional adjustment)
* Add admin notes to refund decisions

#### System
* Wallet deduction on booking
* Booking lifecycle
* Refund request workflow
* Auto-calculate refund tier based on time before pickup
* Auto-reject service complaints filed > 24h after pickup
* Email on confirmation
* Email on refund approval/rejection
* Real-time notification (basic)

### NOT INCLUDED (V2+)
* GPS tracking
* WhatsApp integration
* Driver assignment automation
* Analytics dashboards
* Multi-admin roles
* Direct booking amendments (V1 uses cancel + rebook)

---

## 6. Core Business Rules

* Agent need enough wallet balance before booking
* Booking created only after wallet deduction succeed
* Initial booking status = PENDING
* Admin manually confirms booking
* Booking lifecycle:
  PENDING → CONFIRMED → ONGOING → COMPLETED
* Cancellation flow:
  Any status → REFUND_PENDING → CANCELLED (after admin approval)
* Completed bookings are NOT cancellable
* All wallet transactions recorded
* Every booking need transaction reference
* All refunds require admin approval
* Refund amount auto-calculated based on time-tier policy
* Admin may adjust suggested refund amount
* Service complaints must be filed within 24 hours of scheduled pickup
* Amendments not directly supported — agents cancel + rebook

---

## 7. Booking Types

### Airport Transfer
* Price via zones

### Full Day Ride
* Fixed price (admin set)

---

## 8. Wallet Rules

* Wallet auto-created on agent signup
* Top-up increase balance
* Booking deduct balance
* Each wallet action → transaction record
* Refunds ONLY via admin approval (no self-service refund)
* Refunds always credited to wallet (never cash/bank)
* Wallet balance non-transferable, non-withdrawable

Transaction types:
* CREDIT (top-up)
* DEBIT (booking deduction)
* CREDIT_REFUND (admin-approved refund)
* DEBIT_AMENDMENT (extra charge from amendment - V2)
* CREDIT_AMENDMENT (partial refund from amendment - V2)

---

## 9. Refund Policy Rules (Auto-Calculation Tiers)

When agent cancels, system suggests refund based on time before scheduled pickup:

| Time Before Pickup | Refund % |
|--------------------|----------|
| > 24 hours         | 100%     |
| 12 to 24 hours     | 75%      |
| 6 to 12 hours      | 50%      |
| < 6 hours          | 0%       |
| No-show            | 0%       |

**Company-side cancellation:** Always 100% refund (admin manually triggers).

**Service complaints:** Reviewed individually; admin decides 0-100% refund.

**Auto-reject:** Service complaints filed > 24 hours after scheduled pickup are automatically rejected.

Full policy text served at: `GET /policies/refund` (markdown file).

---

## 10. Database Models

### User
* id
* name
* email
* passwordHash
* role (AGENT / ADMIN)
* companyName
* createdAt
* updatedAt

### Wallet
* id
* userId
* balance
* createdAt
* updatedAt

### Transaction
* id
* walletId
* type (CREDIT / DEBIT / CREDIT_REFUND / DEBIT_AMENDMENT / CREDIT_AMENDMENT)
* amount
* status (SUCCESS / FAILED)
* bookingId (nullable)
* refundRequestId (nullable, for refund traceability)
* createdAt

### Zone
* id
* pickupZone
* dropZone
* price
* active

### Booking
* id
* agentId
* bookingType (AIRPORT_TRANSFER / FULL_DAY)
* pickupLocation
* dropLocation
* passengerCount
* price
* status (PENDING / CONFIRMED / ONGOING / COMPLETED / CANCELLED / REFUND_PENDING)
* rideDate
* createdAt
* updatedAt

### RideTracking
* id
* bookingId
* statusNote
* updatedAt

### RefundRequest (NEW)
* id
* bookingId
* agentId (who requested)
* requestType (CANCELLATION / SERVICE_ISSUE / COMPANY_CANCELLATION)
* reason (text)
* suggestedAmount (auto-calculated by system)
* approvedAmount (admin-set, may differ from suggested)
* status (PENDING / APPROVED / REJECTED)
* adminId (who reviewed, nullable)
* adminNote (nullable)
* createdAt
* reviewedAt (nullable)

### Enums

Role:
- AGENT
- ADMIN

BookingStatus:
- PENDING
- CONFIRMED
- ONGOING
- COMPLETED
- CANCELLED
- REFUND_PENDING

BookingType:
- AIRPORT_TRANSFER
- FULL_DAY

TransactionType:
- CREDIT
- DEBIT
- CREDIT_REFUND
- DEBIT_AMENDMENT
- CREDIT_AMENDMENT

TransactionStatus:
- SUCCESS
- FAILED

RefundRequestType:
- CANCELLATION
- SERVICE_ISSUE
- COMPANY_CANCELLATION

RefundStatus:
- PENDING
- APPROVED
- REJECTED

---

## 11. API Contract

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
* POST /bookings/:id/cancel (agent-initiated cancellation)
* POST /bookings/:id/complaint (agent files service complaint)

### Admin
* GET /admin/bookings/pending
* PATCH /admin/bookings/:id/confirm
* PATCH /admin/bookings/:id/start
* PATCH /admin/bookings/:id/complete
* POST /admin/bookings/:id/company-cancel (company-side cancellation)

### Refunds
* GET /refunds (agent: own requests / admin: all pending)
* GET /refunds/:id
* PATCH /admin/refunds/:id/approve (with optional approvedAmount + adminNote)
* PATCH /admin/refunds/:id/reject (with adminNote)

### Zones
* GET /zones
* POST /zones
* PATCH /zones/:id

### Policies
* GET /policies/refund (returns markdown)

---

## 12. Booking Flow

### Agent Side - Create Booking
1. Agent enter booking details
2. System calculate price
3. System check wallet balance
4. If enough:
   * Deduct wallet
   * Create DEBIT transaction
   * Create booking (PENDING)
5. Notify admin

### Agent Side - Cancel Booking
1. Agent click cancel on booking
2. System checks booking status (must NOT be COMPLETED)
3. System auto-calculates refund % based on time before pickup
4. System creates RefundRequest with status PENDING
5. Booking status → REFUND_PENDING
6. Admin notified

### Agent Side - File Service Complaint
1. Agent file complaint with reason
2. System checks: pickup time was within last 24h
3. If > 24h: auto-reject (status REJECTED, adminNote: "Auto-rejected: outside 24h window")
4. If within 24h: create RefundRequest (PENDING)
5. Admin notified

### Admin Side - Booking Lifecycle
1. Admin see pending booking
2. Admin confirm → CONFIRMED
3. Admin start ride → ONGOING
4. Admin complete ride → COMPLETED

### Admin Side - Refund Approval
1. Admin sees pending refund request
2. Admin reviews suggested amount + reason
3. Admin can:
   * Approve as-is
   * Approve with adjusted amount (with note)
   * Reject (with note)
4. On approve:
   * Wallet credited with approvedAmount
   * CREDIT_REFUND transaction created
   * Booking status → CANCELLED
   * RefundRequest status → APPROVED
5. On reject:
   * Booking status reverts to original (or stays as appropriate)
   * RefundRequest status → REJECTED
   * No wallet change

### Admin Side - Company Cancellation
1. Admin uses company-cancel endpoint
2. System creates RefundRequest (type COMPANY_CANCELLATION, suggestedAmount = full price)
3. Auto-approved (no separate admin review needed since admin initiated)
4. Wallet credited 100%
5. Booking status → CANCELLED

---

## 13. Backend Architecture

backend/
src/
modules/
auth/
users/
wallets/
transactions/
bookings/
refunds/        ← NEW
policies/       ← NEW
zones/
admin/
middleware/
lib/
config/
docs/             ← NEW (refund-policy.md)
app.ts
server.ts
prisma/
schema.prisma

---

## 14. Frontend Pages

### Agent
* Login / Signup
* Dashboard
* Create Booking
* Wallet Page
* Booking History
* Booking Details (with cancel button)
* Refund Requests (status tracking)
* Refund Policy Page

### Admin
* Login
* Dashboard
* Pending Bookings
* Today's Bookings
* Completed Rides
* Zone Management
* Pending Refunds Queue
* Refund Detail (approve/reject UI)

### Shared
* Navbar
* Sidebar
* Notifications

---

## 15. Implementation Order

### Phase 1 
* Setup backend + Prisma
* Create DB schema (with refund tables)
* Seed admin + zones

### Phase 2 
* Auth system

### Phase 3 (CURRENT)
* Wallet (mock topup, view balance, transaction history)

### Phase 4
* Pricing engine
* Refund tier calculation

### Phase 5
* Booking engine (create, view, lifecycle)

### Phase 5.5 (NEW)
* Refund request engine
* Cancellation flow (agent)
* Service complaint flow (24h window check)
* Admin approve/reject endpoints
* Auto-reject logic

### Phase 6
* Admin controls (booking + refund queues)

### Phase 7
* Frontend integration

### Phase 8
* Real-time updates (booking + refund notifications)

### Phase 9
* Email system (booking + refund emails)

### Phase 10
* Payment gateway

---

## 16. Acceptance Criteria

* Agent can signup & login
* Agent can top-up wallet
* Agent can create booking
* Wallet deduction works
* Booking appears in admin dashboard
* Admin can confirm booking
* Admin can mark ride ongoing & completed
* Booking lifecycle works fully
* Agent can cancel booking (creates refund request)
* System correctly calculates refund tier
* Agent can file service complaint within 24h window
* Service complaints > 24h auto-rejected
* Admin can approve refund (wallet credited, booking cancelled)
* Admin can reject refund (no wallet change)
* Admin can adjust refund amount before approving
* Refund policy accessible via API
* No inconsistent states (no booking cancelled without refund decision)

---

## 17. Future Scope (V2+)

* GPS tracking
* WhatsApp notifications
* Automated booking confirmation
* Analytics dashboards
* Driver assignment system
* Advanced reporting
* Direct amendment workflow (date/time/location changes without cancel-rebook)
* Bulk wallet adjustments by admin
* Refund analytics dashboard

---

## 18. Refund & Wallet Adjustment Policy (Reference)

The full Refund & Wallet Adjustment Policy is served via `GET /policies/refund` and stored at `docs/refund-policy.md`.

Summary of key rules:
- Refunds only as wallet credits (no cash/bank transfer)
- Time-tier based: 100% (>24h) / 75% (12-24h) / 50% (6-12h) / 0% (<6h)
- Service complaints: 24h reporting window, individual review
- Company-side cancellation: 100% refund
- All refunds require admin approval
- Refund processing: 24-48 hours
- Wallet balance non-transferable, non-withdrawable

See full policy document for legal text.