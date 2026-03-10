# Product Requirements Document (PRD): Marathon Management System

## 1. Project Overview

**Objective:** Build a lightweight, scalable web application for university students to browse, register, and pay for academic prep marathons. The system must accommodate hybrid formats (physical and Zoom) and be fully manageable by a single administrator.

**Target Audience:** University students.

**Primary Language:** Hebrew (RTL UI).

---

## 2. Technical Architecture

**Constraints:** Must run on a Hostinger Shared Server without Node.js runtime.

- **Frontend:** HTML5, Vanilla JavaScript, Tailwind CSS (via CDN for local dev), Lucide Icons.
- **Backend:** Plain PHP (REST API architecture).
- **Database:** MySQL.
- **UI/UX:** Modern, clean, student-focused, strictly RTL (`<html dir="rtl" lang="he">`).

---

## 3. User Roles

- **Student (User/Guest):** Can browse marathons, register, upload manual payment proof, and access links/materials.
- **Admin (Owner):** Full CRUD (Create, Read, Update, Delete) access to marathons, student registrations, and payment approvals.

> **Note:** Lecturers do not have system access.

---

## 4. Core Business Logic & Rules

**Registration Types:** Users can check out as a "Guest" or create a persistent account.

**Capacity Management:**
- Physical Marathons: Have a hard attendee limit. Once reached, new registrants are placed on a "Waitlist".
- Zoom Marathons: Unlimited capacity.

**Payment Flow:** Manual payments only via Bit or Paybox. Upon registration, the user's status is set to "Pending Payment". The Admin must manually verify the transfer and update the status to "Approved".

**Content Access:**
- **Zoom Links:** Strictly hidden. Only revealed in the UI and sent via email 30 minutes before the start time to approved students.
- **Study Materials:** Approved students can download PDF materials associated with their registered marathon.

---

## 5. Feature Requirements by Page

### 5.1 Public Homepage
- **Dynamic Grid:** Displays upcoming marathons.
- **Filtering System:** Filter by date, subject, and format (Zoom/Physical).
- **Marathon Card Data:** Title, Date, Time, Price, Lecturer Name, Hybrid/Zoom tag. *(Zoom links must be excluded from the frontend payload).*

### 5.2 Registration & Checkout Flow
- **Data Collection:** Form requesting Name, Email, and Phone number.
- **Payment Instructions:** Clear UI showing the Admin's Bit/Paybox phone number and instructions on how to pay.
- **Confirmation:** A success screen explaining the pending approval process.

### 5.3 Admin Dashboard (Protected Route)

**Marathons Management:**
- Add / Edit / Delete marathons.
- Fields: Title, Date, Time, Price, Lecturer, Location/Zoom Link, Capacity Limit, PDF Upload.

**Student Management:**
- View all registrations per marathon.
- Toggle payment status (Pending → Approved).
- Move students from Waitlist to Active (if a physical spot opens).

**Communications:**
- Manually or automatically trigger emails (e.g., "Payment Approved", "Zoom Link is Live").

---

## 6. High-Level Database Schema (MySQL)

| Table | Core Fields |
|---|---|
| Users | id, name, email, phone, role (admin/student), created_at |
| Marathons | id, title, lecturer, date, time, price, type (zoom/physical), capacity, zoom_link, pdf_url |
| Registrations | id, marathon_id, user_id (or guest details), status (pending/approved/waitlist), created_at |

---

## 7. Future Scope (V2)

- Integration with WhatsApp/SMS API for automated reminders and link distribution.
- Automated credit card clearing.
