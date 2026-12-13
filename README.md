# Project 45 — Municipal Complaint & Civic Issue Tracking Platform

**Assigned Student:** Santosh Kumar Kurmi  
**Platform Name:** CivicPulse Municipal Portal  
**Stack:** MERN (MongoDB Atlas, Express.js, React.js + Vite, Node.js)

---

## Project Overview

A full-stack digital civic-tech governance platform that enables citizens to report municipal infrastructure and sanitation complaints, upload photo evidence, track grievance resolution in real time, and submit post-resolution feedback. Municipal administrators assign complaints to specialized departments and officers, while department officers update field progress and upload completion photos. The **AI Civic Issue Insights** module analyzes live MongoDB complaint records using transparent rule-based algorithms and Recharts visualizations.

---

## Technology Stack

- **Frontend:** React 19, Vite 8, React Router DOM, Axios, Lucide React, Recharts, Modern Responsive CSS
- **Backend:** Node.js, Express.js 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Multer (with optional Cloudinary support)
- **Database:** MongoDB Atlas (`users`, `complaints`, `departments`, `notifications`, `feedbacks`)

---

## Folder Structure

```text
municipal-complaint-system/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── upload.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── analyticsController.js
│   │   ├── authController.js
│   │   └── complaintController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Complaint.js
│   │   ├── Department.js
│   │   ├── Feedback.js
│   │   ├── Notification.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── analyticsRoutes.js
│   │   ├── authRoutes.js
│   │   └── complaintRoutes.js
│   ├── uploads/
│   ├── utils/
│   │   └── defaults.js
│   ├── .env
│   ├── .gitignore
│   ├── package.json
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── constants/
    │   ├── context/
    │   ├── pages/
    │   ├── services/
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env
    ├── index.html
    └── package.json
```

---

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
```

Ensure `backend/.env` contains your configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret

# Optional: Auto-create first admin on server startup
# ADMIN_EMAIL=admin@municipal.gov.in
# ADMIN_PASSWORD=your_secure_admin_password
# ADMIN_NAME=Municipal Commissioner Admin

# Optional: Cloudinary (local uploads/ folder is used automatically if omitted)
# CLOUDINARY_CLOUD_NAME=
# CLOUDINARY_API_KEY=
# CLOUDINARY_API_SECRET=
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Ensure `frontend/.env` points to the backend API:

```env
VITE_API_URL=https://civicpluse-backend-828o.onrender.com/api
```

---

## Database Seed Command

Populate 6 Municipal Departments, 1 Administrator, 6 Department Officers, 4 Citizens, and 24 realistic Indian municipal complaints (`CMP-2026-0001` – `CMP-2026-0024`) without overwriting existing users:

```bash
cd backend
npm run seed
```

---

## Running the Application

Start Backend (`https://civicpluse-backend-828o.onrender.com`) and Frontend (`http://localhost:5173`) in separate terminals:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

---

## Demo Login Credentials (Created by `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@municipal.gov.in` | `Admin@123` |
| **Department Officer (Road)** | `road.officer@municipal.gov.in` | `Officer@123` |
| **Department Officer (Sanitation)** | `sanitation.officer@municipal.gov.in` | `Officer@123` |
| **Department Officer (Water)** | `water.officer@municipal.gov.in` | `Officer@123` |
| **Department Officer (Drainage)** | `drainage.officer@municipal.gov.in` | `Officer@123` |
| **Department Officer (Lighting)** | `lighting.officer@municipal.gov.in` | `Officer@123` |
| **Department Officer (Health)** | `health.officer@municipal.gov.in` | `Officer@123` |
| **Citizen** | `santosh.kurmi@example.com` | `Citizen@123` |
| **Citizen** | `priya.sharma@example.com` | `Citizen@123` |

---

## Implemented REST API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new citizen account
- `POST /api/auth/login` — Authenticate citizen, officer, or admin and issue JWT
- `GET /api/auth/me` — Fetch authenticated user profile and unread notification count
- `PUT /api/auth/profile` — Update user contact details
- `GET /api/auth/notifications` — List notifications for logged-in user
- `PUT /api/auth/notifications/:id/read` — Mark a notification read
- `PUT /api/auth/notifications/read-all` — Mark all notifications read

### Complaints (`/api/complaints`)
- `GET /api/complaints/public/recent` — Public home statistics, departments, and recent complaints
- `GET /api/complaints/track/:complaintId` — Public tracking by reference number (e.g., `CMP-2026-0001`)
- `POST /api/complaints` — Submit a new complaint with optional image upload (Protected)
- `GET /api/complaints` — Role-scoped complaint list (Citizen: own, Officer: department, Admin: all)
- `GET /api/complaints/:id` — Detailed complaint record (Role-authorized)
- `PUT /api/complaints/:id/assign` — Assign department, officer, and priority (Admin only)
- `PUT /api/complaints/:id/status` — Update status, remarks, resolution notes, and resolution photo (Admin & Officer)
- `POST /api/complaints/:id/feedback` — Submit citizen rating & feedback on resolved complaint (Citizen owner only)

### Administration (`/api/admin`)
- `GET /api/admin/dashboard` — KPI summary, priority breakdown, and department workload
- `GET /api/admin/users` — List registered users (Admin only)
- `GET /api/admin/complaints` — Filtered complaint management list (Admin & Officer)
- `GET /api/admin/departments` — Department directory with assigned officers and statistics

### Rule-Based Civic Analytics (`/api/analytics`)
- `GET /api/analytics/overview` — Total, pending, resolved, rejected, resolution rate, avg resolution hours
- `GET /api/analytics/categories` — Category frequency and resolution breakdown
- `GET /api/analytics/wards` — Ward-wise complaint counts and high-complaint zones
- `GET /api/analytics/departments` — Department performance and average resolution time
- `GET /api/analytics/trends` — Monthly reported vs. resolved trends
- `GET /api/analytics/insights` — Dynamic rule-based civic intelligence messages, recurring category suggestions, and live description classification (`?description=...`)
