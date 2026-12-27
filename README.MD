# Smart Hospital Management System (Backend)

A role-based REST API built with **Spring Boot**, **Spring Security (JWT)**, **Spring Data JPA**, and **PostgreSQL**.

## Roles
- **ADMIN** – Manage doctors, toggle active status, review leave requests, view dashboard analytics, and mark payments as `PAID`.
- **DOCTOR** – Manage working hours, view assigned appointments, mark appointments `COMPLETED`, and submit leave requests.
- **PATIENT** – Browse departments/doctors, check available slots, book, reschedule, and cancel appointments.

## Tech Stack
- Java, Spring Boot, Spring Security, JWT
- Spring Data JPA / Hibernate, PostgreSQL
- Swagger / OpenAPI (`http://localhost:8080/swagger-ui.html`)

## Default Seeded Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@hospital.com` | `Admin@123` |
| Doctor | `ananya@hospital.com` | `Doctor@123` |
| Patient | `rahul@example.com` | `Patient@123` |

## API Endpoints Overview
- **Auth:** `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`
- **Public Browsing:** `GET /api/departments`, `GET /api/doctors`, `GET /api/doctors/{id}/slots?date=YYYY-MM-DD`
- **Working Hours:** `GET/POST/DELETE /api/doctors/{doctorId}/working-hours`
- **Appointments:** `POST /api/appointments`, `GET /api/appointments/my`, `GET /api/appointments/doctor/my`, `PATCH /api/appointments/{id}/{cancel|reschedule|complete}`
- **Leaves:** `POST /api/leaves`, `GET /api/leaves/my`, `GET /api/leaves/admin`, `PATCH /api/leaves/admin/{id}/review`
- **Admin:** `GET /api/admin/doctors`, `POST /api/admin/doctors`, `PATCH /api/admin/doctors/{id}/toggle-active`, `GET /api/admin/dashboard`, `PATCH /api/admin/appointments/{id}/mark-paid`
