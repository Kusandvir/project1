# PROGRESS.md — Marathon Management System

Single source of truth for project status. Updated after every completed task.

---

## MVP Scope Definition

The MVP delivers the core student-to-admin flow:
**Student browses → registers → pays manually → Admin approves → Student gets confirmation.**

| Feature | MVP | Post-MVP |
|---|---|---|
| Browse & filter marathons | ✅ | |
| Guest registration + payment instructions | ✅ | |
| Admin login (protected dashboard) | ✅ | |
| Admin: add/edit/delete marathons | ✅ | |
| Admin: view registrations + approve/reject payment | ✅ | |
| Email: payment approved notification | ✅ | |
| Physical capacity + waitlist detection | ✅ | |
| Persistent student accounts | | ✅ |
| Admin: promote from waitlist UI | | ✅ |
| PDF study material upload & download | | ✅ |
| Zoom link auto-reveal at T-30 min (cron) | | ✅ |
| "Zoom Link is Live" email automation | | ✅ |
| WhatsApp/SMS reminders | | ✅ |
| Automated credit card payments | | ✅ |

---

## Phase 1: Architecture & Setup — ✅ Done

### Documentation
- [x] PRD written (`documents/PRD.md`)
- [x] LLD written (`documents/LLD.md`)
- [x] CLAUDE.md created with project rules and guidance
- [x] PROGRESS.md created

### Project Scaffolding
- [x] Full directory structure created per LLD
- [x] All files created (HTML, PHP, JS, CSS)
- [x] `.htaccess` in `/backend/uploads/` — blocks direct public access
- [x] `database.sql` — full MVP schema with `users`, `marathons`, `registrations` tables + seeded admin user

**Phase 1 complete. Next step:** Phase 2 — wire up backend API logic (already scaffolded, needs DB connection tested on server).

---

## Phase 2: Database & Backend API — ✅ Done (MVP)

### Database (`database.sql`)
- [x] `users` table — id, name, email, phone, role, is_guest, password_hash, created_at
- [x] `marathons` table — id, title, lecturer_name, event_date, start_time, price, format_type, location, zoom_link, max_capacity, pdf_file_path, is_active
- [x] `registrations` table — id, marathon_id, user_id, payment_status, waitlist_status, created_at
- [x] Foreign key constraints
- [x] Seed one admin user (role = 'admin', hashed password)

### `backend/config/db.php`
- [x] PDO MySQL connection
- [x] `PDO::ERRMODE_EXCEPTION` error mode
- [x] DB credentials via config array (not hardcoded)

### `backend/api/marathons.php` — MVP Endpoints
- [x] `GET` — Return all active marathons (exclude `zoom_link` from public payload)
- [x] `GET?id={id}` — Return single marathon details
- [x] `GET` with filters — `?format=zoom|physical`
- [x] `POST` (admin) — Create new marathon
- [x] `PUT?id={id}` (admin) — Update marathon fields
- [x] `DELETE?id={id}` (admin) — Soft delete (`is_active = 0`)

### `backend/api/register.php` — MVP
- [x] Accept `POST`: `{ marathon_id, name, email, phone }`
- [x] Check if user exists by email — insert or reuse
- [x] Capacity check for `physical` marathons → set `waitlist_status` accordingly
- [x] Zoom marathons → always `waitlist_status = 0`
- [x] Insert into `registrations` with `payment_status = 'pending'`
- [x] Return Bit/Paybox payment instructions in response

### `backend/api/auth.php` — MVP
- [x] `POST` — Validate admin credentials with `password_verify()`
- [x] Start PHP session on success
- [x] Return 401 on failure
- [x] `GET?action=check` — Session check for dashboard guard
- [x] `POST?action=logout` — Destroy session

### `backend/api/admin.php` — MVP
- [x] Session guard — reject if no active admin session
- [x] `GET?action=registrations&marathon_id={id}` — List registrations for a marathon
- [x] `POST?action=approve_payment` — Update status to `approved`, trigger approval email
- [x] `POST?action=reject_payment` — Update status to `rejected`, trigger rejection email

### `backend/utils/mailer.php` — MVP
- [x] Resend API integration (HTTP POST with API key)
- [x] Template: "Payment Approved" — includes marathon name, date, time, location (HTML-escaped)
- [x] Template: "Payment Rejected" — includes support message (HTML-escaped)

---

## Phase 3: Frontend Homepage — ✅ Done (MVP)

### Base Setup
- [x] All HTML pages: `<html dir="rtl" lang="he">`, Tailwind CDN, Lucide CDN
- [x] `style.css` — RTL overrides and card styles

### `frontend/index.html`
- [x] Responsive marathon card grid
- [x] Card displays: Title, Date, Time, Price, Lecturer, Format tag (Zoom / Physical)
- [x] "Fully Booked" badge when physical capacity is reached
- [x] Filter bar: by Format (Zoom / Physical) — date/subject filter is Post-MVP
- [x] Empty state when no marathons found
- [x] CTA button → `register.html?id={marathon_id}`

### JavaScript (`api.js`, `main.js`, `utils.js`)
- [x] `api.js` — `getMarathons()`, `getMarathon(id)`, `registerStudent(data)`, `adminLogin(data)`, `approvePayment(id)`, `rejectPayment(id)`
- [x] `main.js` — fetch marathons on load, render cards, bind filter events
- [x] `utils.js` — `formatDate()`, `formatTime()`, `formatPrice()`, `escapeHtml()` helpers

---

## Phase 4: Registration Flow & Admin Dashboard — ✅ Done (MVP)

### `frontend/register.html` + `register.js`
- [x] Display selected marathon details via `?id=` query param
- [x] Form: Full Name, Email, Phone (guest checkout only for MVP)
- [x] Client-side validation: required fields, valid email format
- [x] On submit → `POST /backend/api/register.php`
- [x] Payment Instructions screen: Bit/Paybox number + transfer steps
- [x] Waitlist notice if student is waitlisted
- [x] Confirmation screen: "Registration received — pending payment approval"

### `frontend/admin/login.html`
- [x] Email + Password form (RTL)
- [x] Call `POST /backend/api/auth.php`
- [x] Redirect to `admin/index.html` on success
- [x] Hebrew error message on failure

### `frontend/admin/index.html` + `admin.js`
- [x] Session check on load — redirect to login if unauthenticated
- [x] **Marathons Tab:** List all marathons, Add/Edit/Delete with modal form
- [x] **Registrations Tab:** Select marathon → show registration table with Name, Email, Phone, Status
- [x] Approve / Reject / Delete buttons per registration → updates status + sends email
- [x] Logout button
- [x] XSS-safe rendering via event delegation (no inline `onclick`)

---

## Phase 4.5: UI/UX Full Redesign — ✅ Done

### Design System
- [x] Heebo font (best Hebrew font) + Deep Indigo + Orange CTA color palette
- [x] Global CSS rewrite: navbar, sidebar, cards, buttons, badges, toasts, admin nav
- [x] Toast notification system (floating, auto-dismiss, error/success/info)
- [x] Hover animations on cards + buttons

### Pages Updated/Created
- [x] `index.html` — Sticky navbar, hero with live search, RTL sidebar with format + price filters, footer
- [x] `main.js` — Live search (debounced), price range filter, format filter, all synced
- [x] `marathon.html` (NEW) — Single marathon detail page + embedded 3-step registration flow
- [x] `marathon.js` (NEW) — Fetch marathon, render details, full registration flow with toasts
- [x] `dashboard.html` (NEW) — Student personal area: email lookup → show registrations + video embeds
- [x] `dashboard.js` (NEW) — Email lookup, status cards, YouTube/Vimeo video embed for approved students
- [x] `register.html` — Redirects to `marathon.html` for backward compatibility
- [x] `admin/login.html` — Dark professional redesign
- [x] `admin/index.html` — Dark sidebar layout, styled table, video_url field in modal
- [x] `admin.js` — Toast feedback, video_url support, improved card styling

### Backend additions (required for new UI features)
- [x] `register.php` — GET by email for student dashboard
- [x] `marathons.php` — video_url field support in all endpoints
- [x] `database.sql` — video_url column added to marathons table

---

## Phase 5: MVP Testing & Deployment — 🔲 Todo

- [ ] End-to-end test: student registers → admin approves → approval email received
- [ ] Physical marathon capacity test: registration beyond limit → waitlist flag set
- [ ] Admin CRUD test: create, edit, delete marathon
- [ ] Upload files to Hostinger via FTP
- [ ] Create MySQL DB on Hostinger, import `database.sql`
- [ ] Update `db.php` with production credentials
- [ ] Verify `/backend/uploads/` is not publicly accessible
- [ ] Final RTL/UI review on mobile and desktop

---

## Post-MVP Backlog (V2)

- [ ] Persistent student accounts (login, registration history)
- [ ] Admin: promote student from waitlist UI + email
- [ ] PDF upload in marathon form + download for approved students
- [ ] Zoom link auto-reveal at T-30 min via cron job
- [ ] "Zoom Link is Live" automated email
- [ ] Advanced filters: by date, subject
- [ ] WhatsApp/SMS API reminders
- [ ] Automated credit card payment clearing

---

_Last updated: Phases 1–4.5 complete (full UI/UX redesign done). Phase 5 (Testing & Deployment) is next._
