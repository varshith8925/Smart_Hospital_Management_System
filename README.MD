
# Smart Hospital Management System

A full-stack web application for booking and managing hospital appointments, with three roles: **Patient**, **Doctor** and **Admin**.

## Features

- JWT authentication with refresh token rotation and BCrypt password hashing
- Role-based access control
- Browse departments and doctors
- Slot availability generated from each doctor's working hours
- Book, view, cancel and reschedule appointments (rescheduling is API only)
- Doctor working hours and leave requests (API)
- Admin: add and activate/deactivate doctors, review leave, view statistics (parts are API only, see Project status)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Redux Toolkit, React Router, Axios, Tailwind CSS |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA |
| Database | PostgreSQL |
| API docs | Swagger UI (springdoc) |

## Architecture

```
React app -> JWT filter and security rules -> Controller -> Service -> Repository -> PostgreSQL
```

```
backend/src/main/java/com/hospital/backend/
  config/  controller/  dto/  entity/  enums/  exception/  repository/  security/  service/
frontend/src/
  api/  app/  components/  context/  features/  pages/  routes/  utils/
```

## Getting started

### Prerequisites

- JDK 21
- PostgreSQL
- Node.js (a current LTS release) and npm

### 1. Database

Create a database named `hospital_db`. Set your PostgreSQL username and password in `backend/src/main/resources/application.properties`. Tables are created automatically on startup.

### 2. Backend

```bash
cd backend
./mvnw spring-boot:run      # Windows: mvnw.cmd spring-boot:run
```

Runs on http://localhost:8080. Swagger UI is at http://localhost:8080/swagger-ui.html.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on http://localhost:5173. The API address is set in `frontend/.env`:

```
VITE_API_BASE_URL=http://localhost:8080/api
```

## Demo accounts

Created on first run, when the database has no users. For local development only.

| Role | Email | Password |
|---|---|---|
| Admin | admin@hospital.com | Admin@123 |
| Doctor | ananya@hospital.com | Doctor@123 |
| Patient | rahul@example.com | Patient@123 |

## Main API endpoints

All paths start with `/api`.

| Method and path | Access |
|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/refresh` | Public |
| `POST /auth/logout`, `GET /auth/me` | Logged in |
| `GET /departments`, `/doctors`, `/doctors/{id}`, `/doctors/{id}/slots?date=` | Public |
| `POST /appointments`, `GET /appointments/my` | Patient |
| `PATCH /appointments/{id}/cancel`, `/appointments/{id}/reschedule` | Patient |
| `GET /appointments/doctor/my`, `PATCH /appointments/{id}/complete` | Doctor |
| `POST /leaves`, `GET /leaves/my` | Doctor |
| `GET /leaves/admin`, `PATCH /leaves/admin/{id}/review` | Admin |
| `GET`, `POST /admin/doctors`, `PATCH /admin/doctors/{id}/toggle-active` | Admin |
| `GET /admin/dashboard`, `PATCH /admin/appointments/{id}/mark-paid` | Admin |

## Development checks

Run the available test and quality checks before submitting changes:

```bash
# Frontend
cd frontend
npm test
npm run lint
npm run build

# Backend
cd ../backend
./mvnw test
```

On Windows, use `mvnw.cmd test` in place of `./mvnw test`.

## Project status

This project is in progress.

- Payment, prescriptions, patient history and profile screens have no backend APIs yet.
- The doctor portal and several admin screens do not yet match the backend URLs.
- Doctor appointment endpoints currently return 403 because of a security rule.
- Simultaneous requests can double book a slot, and there is no idempotency handling.

## Planned improvements

- Database-level protection against double booking
- Idempotency keys for booking and payment
- Correct 400 and 401 error responses
- Move the database password and JWT secret to environment variables
