# Low-Level Design (LLD): Marathon Management System

## 1. System Architecture & Directory Structure

The application uses a decoupled architecture on a shared server. The frontend consumes the backend via asynchronous `fetch()` requests.

```
/public_html (or root directory)
├── /frontend
│   ├── index.html            # Public homepage (Grid & Filters)
│   ├── register.html         # Checkout/Registration form
│   ├── /admin
│   │   ├── index.html        # Admin Dashboard
│   │   └── login.html        # Admin login page
│   ├── /assets
│   │   ├── /css
│   │   │   └── style.css     # Custom CSS (Tailwind overrides, RTL config)
│   │   └── /js
│   │       ├── main.js       # Global scripts, auth state
│   │       ├── api.js        # Fetch wrappers for API calls
│   │       ├── admin.js      # Admin dashboard logic
│   │       └── utils.js      # Date formatting, RTL helpers
├── /backend
│   ├── /config
│   │   └── db.php            # PDO MySQL connection
│   ├── /api
│   │   ├── marathons.php     # GET (list/single), POST, PUT, DELETE
│   │   ├── register.php      # POST (handle student signup)
│   │   ├── auth.php          # POST (admin login, session management)
│   │   └── admin.php         # GET/POST (manage registrations, approve payments)
│   ├── /uploads              # Secure folder for PDF materials
│   └── /utils
│       └── mailer.php        # Resend API integration for emails
└── database.sql              # Initial DB schema dump
```

---

## 2. Database Schema (MySQL)

### Table: `users`
Handles both registered students and the admin. Guests who register for a marathon will be created here with a guest flag to avoid duplication.

| Column | Type | Notes |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | |
| role | ENUM('admin', 'student') | Default: 'student' |
| is_guest | BOOLEAN | Default: 1 |
| name | VARCHAR(100) | |
| email | VARCHAR(150) | UNIQUE |
| phone | VARCHAR(20) | |
| password_hash | VARCHAR(255) | Nullable for guests |
| created_at | TIMESTAMP | |

### Table: `marathons`

| Column | Type | Notes |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | |
| title | VARCHAR(255) | |
| lecturer_name | VARCHAR(100) | |
| event_date | DATE | |
| start_time | TIME | |
| price | DECIMAL(10,2) | |
| format_type | ENUM('physical', 'zoom') | |
| location | VARCHAR(255) | Nullable |
| zoom_link | VARCHAR(255) | Nullable |
| max_capacity | INT | Nullable — only enforced if 'physical' |
| pdf_file_path | VARCHAR(255) | Nullable |
| is_active | BOOLEAN | Default: 1 |

### Table: `registrations`
Links students to marathons and tracks payment/waitlist status.

| Column | Type | Notes |
|---|---|---|
| id | INT, PK, AUTO_INCREMENT | |
| marathon_id | INT, FK | -> marathons.id |
| user_id | INT, FK | -> users.id |
| payment_status | ENUM('pending', 'approved', 'rejected') | Default: 'pending' |
| waitlist_status | BOOLEAN | Default: 0 (0 = Active, 1 = Waitlisted) |
| created_at | TIMESTAMP | |

---

## 3. API Endpoints (RESTful)

All endpoints return JSON (`Content-Type: application/json`).

### Public Endpoints

**`GET /backend/api/marathons.php`**
- Params: `?filter=upcoming`, `?subject=X`
- Returns: Array of active marathons.
- **Crucial:** The `zoom_link` must be omitted from the SQL `SELECT` statement here to prevent exposure.

**`GET /backend/api/marathons.php?id={id}`**
- Returns: Single marathon details.

**`POST /backend/api/register.php`**
- Payload: `{ marathon_id, name, email, phone, is_guest }`
- Action: Checks capacity. Inserts into `users` (if not exists). Inserts into `registrations`. Returns payment instructions (Bit/Paybox phone number).

### Protected Endpoints (Requires Admin PHP Session)

**`POST /backend/api/marathons.php`** — Create marathon

**`PUT /backend/api/marathons.php?id={id}`** — Update marathon

**`DELETE /backend/api/marathons.php?id={id}`** — Delete/Deactivate marathon

**`GET /backend/api/admin.php?action=registrations&marathon_id={id}`** — List registrations

**`POST /backend/api/admin.php?action=approve_payment`**
- Payload: `{ registration_id, status: 'approved' }`
- Action: Updates DB. Triggers `mailer.php` to send approval email.

---

## 4. Core Algorithmic Flows

### A. Capacity & Waitlist Logic (in `register.php`)

1. Receive registration request for `marathon_id`.
2. Query `marathons` table to check `format_type` and `max_capacity`.
3. If `format_type == 'zoom'`, set `waitlist_status = 0` *(bypass limit)*.
4. If `format_type == 'physical'`:
   - Query: `SELECT COUNT(*) FROM registrations WHERE marathon_id = X AND waitlist_status = 0`
   - If `COUNT >= max_capacity`, set `waitlist_status = 1` *(Waitlist)*.
   - Else, set `waitlist_status = 0`.
5. Execute `INSERT` into `registrations`.

### B. Zoom Link Reveal Logic (in `marathons.php` & `mailer.php`)

- **Database Check:** The backend compares `NOW()` to `event_date + start_time`.
- **Logic:** `IF (NOW() >= (event_time - INTERVAL 30 MINUTE)) AND payment_status == 'approved'`
- **Execution:** Only if this condition is true, the GET request for a registered student returns the `zoom_link` string. Otherwise, it returns `null`. A cron job or triggered script will fire the emails at this exact timestamp.
