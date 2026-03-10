# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Marathon Management System** — A Hebrew RTL web app for university students to browse, register, and pay for academic prep marathons. Deployed on **Hostinger Shared Hosting** (no Node.js runtime available).

## Tech Stack

- **Frontend:** HTML5, Vanilla JavaScript, Tailwind CSS (CDN), Lucide Icons
- **Backend:** Plain PHP (no frameworks) — REST API style
- **Database:** MySQL via PDO
- **Email:** Resend API (via `mailer.php`)
- **UI:** Strictly RTL — all HTML pages must include `<html dir="rtl" lang="he">`

## Project Structure

```
/
├── frontend/
│   ├── index.html          # Public homepage
│   ├── register.html       # Student registration & checkout
│   ├── admin/
│   │   ├── index.html      # Admin dashboard
│   │   └── login.html      # Admin login
│   └── assets/
│       ├── css/style.css
│       └── js/
│           ├── api.js      # All fetch() wrappers — add new API calls here
│           ├── main.js     # Global auth state
│           ├── admin.js    # Admin dashboard logic
│           └── utils.js    # Date formatting, RTL helpers
├── backend/
│   ├── config/db.php       # PDO connection — single source of truth for DB
│   ├── api/
│   │   ├── marathons.php   # Public + admin marathon CRUD
│   │   ├── register.php    # Student registration + capacity logic
│   │   ├── auth.php        # Admin login / PHP session management
│   │   └── admin.php       # Registration management + payment approval
│   ├── uploads/            # PDF study materials (secured)
│   └── utils/mailer.php    # Resend API email triggers
├── database.sql            # Schema — update this when altering tables
└── documents/
    ├── PRD.md
    └── LLD.md
```

## Critical Security Rules

- **`zoom_link` must NEVER appear in public API responses.** It must be excluded from the SQL `SELECT` in the public `GET /backend/api/marathons.php` endpoint. It is only returned when `NOW() >= (event_time - INTERVAL 30 MINUTE)` AND `payment_status = 'approved'`.
- All admin endpoints must verify an active PHP session before executing any query.
- PDF uploads must be stored in `/backend/uploads/` (not publicly web-accessible) and served only to approved registrants.

## Key Business Logic

**Capacity & Waitlist** (`register.php`):
- `zoom` format → unlimited, always `waitlist_status = 0`
- `physical` format → count active registrations; if `COUNT >= max_capacity`, set `waitlist_status = 1`

**Payment flow:** All payments are manual (Bit / Paybox). Registration always starts as `payment_status = 'pending'`. Admin manually approves → triggers email via `mailer.php`.

**User model:** Both guests and registered students share the `users` table. Guests have `is_guest = 1` and a `NULL` password_hash. Deduplication is by `email`.

## Database Tables

`users`, `marathons`, `registrations` — full schema in `documents/LLD.md`.

When modifying the schema, update both `database.sql` and the relevant `backend/api/*.php` queries.

## PRD & LLD Compliance — CRITICAL RULE

- Before starting any task, read `documents/PRD.md` and `documents/LLD.md` to verify alignment with existing rules, architecture, and constraints.
- If a new feature is added or an existing one is changed, update both `documents/PRD.md` and `documents/LLD.md` to reflect the change before considering the task complete.
- The PRD and LLD are the source of truth for business logic and technical design. Never implement something that contradicts them without explicit user instruction.

---

## Anti-Regression Protocol — CRITICAL RULE

For every new feature, function modification, or file edit:

1. **Impact Analysis:** Review the current file and any related files before writing new code (e.g., if editing a backend API endpoint, check how `api.js` calls it on the frontend).
2. **Isolate Changes:** New logic must not overwrite, break, or alter existing working features unless explicitly instructed.
3. **Self-Verification:** After editing, review the change and confirm: "Did this break anything that was working before?"
4. **Output:** When presenting a completed task, include one sentence stating what was checked to ensure nothing else broke.

---

## Progress Tracking — CRITICAL RULE

`PROGRESS.md` in the root directory is the single source of truth for project status.

**After every completed task or working feature, you must:**
1. Update `PROGRESS.md` — check off the completed item and state the immediate next step.
2. Do this before asking for the next instruction.

The file is structured in four phases:
- Phase 1: Architecture & Setup
- Phase 2: Database & Backend API
- Phase 3: Frontend Homepage
- Phase 4: Registration Flow & Admin Dashboard
