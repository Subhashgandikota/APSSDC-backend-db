# CLOUD GRADE — Backend & Database API

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Status](https://img.shields.io/badge/status-active--development-blue)

REST API powering **CLOUD GRADE** (CG), a cloud-based student result management system built for the APSSDC internship program. Handles authentication, student/staff/admin roles, bulk result uploads, SGPA/CGPA computation, publish/approve workflows, and PDF result card generation.

> Frontend repo: [APSSDC-frontend](https://github.com/Subhashgandikota/APSSDC-frontend)

---

## Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Seeded Credentials](#seeded-credentials)
- [API Reference](#api-reference)
- [Roles & Permissions](#roles--permissions)

---

## Features

- 🔐 Custom HMAC-based token authentication (role-aware: admin / staff / student)
- 📊 Bulk result upload via CSV / Excel (`csv-parse`, `exceljs`)
- 🧮 Credit-weighted SGPA & CGPA calculation, with grace-mark bridging logic
- ✅ Draft → pending-approval → published result workflow
- 📄 On-the-fly, streamed PDF result cards (`pdfkit`)
- 🔎 Filterable result search (student, semester, academic year, exam type, department, pass status)
- 🏫 University & department/curriculum management
- 📚 Study material upload & access control

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express 5 |
| Database | MongoDB via Mongoose |
| Auth | Custom HMAC tokens (JWT-style) |
| File parsing | csv-parse, exceljs |
| File uploads | Multer |
| PDF generation | PDFKit |

## Project Structure

```
backend/
├── config/          # Database connection setup
├── controllers/     # Route handlers (auth, students, academic, reports, materials)
├── db/               # Seed script for demo data
├── middleware/        # Auth & upload middleware
├── models/            # Mongoose schemas (User, Result, Student, Department, University, Material, LoginLog)
├── routes/             # Express route definitions
├── utils/              # Grade calculation, SGPA/CGPA logic, file parsing
└── server.js            # App entry point
```

## Getting Started

```bash
npm install
cp .env.example .env   # then edit values, see below
npm run seed             # populates demo data
npm start
```

## Environment Variables

Set these in `.env` (copied from `.env.example`):

| Variable | Description |
|---|---|
| `PORT` | Port the API listens on (default `5000`) |
| `MONGO_URI` | MongoDB connection string. Use a local instance for development, or a managed endpoint (e.g. MongoDB Atlas) for production. |

## Seeded Credentials

Running `npm run seed` creates demo accounts for local testing:

| Role | Username | Password |
|---|---|---|
| Admin | `admin@apssdc.edu` | `Admin@123` |
| Staff | `staff@apssdc.edu` | `Staff@123` |
| Student | `24cse101@student.apssdc.edu` | `24CSE101` |

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Requires `username`, `password`, optional `role` |
| `POST` | `/api/auth/signup` | Requires `username`, `password`, optional `role` |
| `POST` | `/api/auth/forgot-password` | Sends a verification code to the registered mail ID |
| `POST` | `/api/auth/reset-password` | Verifies reset code and updates password |
| `GET` | `/api/auth/stats` | Login/signup counts |

### Students
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/students` | List students |
| `POST` | `/api/students` | Create a student |

### Academic
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/academic/universities` | List affiliated universities & curriculum |
| `GET` | `/api/academic/departments` | List departments |

### Materials
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/materials` | List readable/downloadable materials |
| `POST` | `/api/materials` | Upload material (admin/staff only) |

### Reports & Results
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reports` | Students see only their own **published** results; admin/staff see all. Supports `student`, `semester`, `academicYear`, `examType`, `passStatus`, `status`, `department`, `search` filters. |
| `POST` | `/api/reports` | Manual single result entry (admin/staff only). Grade, grade point, pass/fail and grace-mark handling are computed automatically from `internal`/`external`/`graceMarks`. |
| `PUT` | `/api/reports/:id` | Edit a result (admin/staff only) |
| `DELETE` | `/api/reports/:id` | Delete a result (admin only) |
| `POST` | `/api/reports/bulk-upload` | Multipart upload (`file` field), accepts `.csv`/`.xlsx`/`.xls`. Expected columns (case/space-insensitive): `rollNo, subjectCode, subjectName, semester, academicYear, examType, credits, internal, external, graceMarks, remarks` |
| `POST` | `/api/reports/submit-for-approval` | Body `{ ids: [...] }` — moves drafts to `pending_approval` |
| `POST` | `/api/reports/publish` | Body `{ ids: [...] }` — publishes results, visible to students (admin only) |
| `POST` | `/api/reports/unpublish` | Body `{ ids: [...] }` — reverts results to draft (admin only) |
| `GET` | `/api/reports/summary/:rollNo` | SGPA per semester + overall CGPA (published results only) |
| `GET` | `/api/reports/:rollNo/pdf` | Streams a PDF result card (published results only) |

## Roles & Permissions

| Action | Student | Staff | Admin |
|---|:---:|:---:|:---:|
| View own results | ✅ | — | — |
| View all results | ❌ | ✅ | ✅ |
| Add/bulk-upload results | ❌ | ✅ | ✅ |
| Edit results | ❌ | ✅ | ✅ |
| Publish/unpublish results | ❌ | ❌ | ✅ |
| Delete results | ❌ | ❌ | ✅ |
| Manage students | ❌ | ✅ | ✅ |
| Upload materials | ❌ | ✅ | ✅ |
