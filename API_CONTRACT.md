
# Smart Hospital Management System — Frontend Handoff & API Contract

## 1. Project Overview
A role-based Hospital Management System web application connecting three portals in a single React (Vite) app:
- **Patient Portal (`/patient/*`):** Register/login, browse departments & doctors, check dynamically available time slots, book appointments, complete mock payment, and view past appointments & prescriptions.
- **Doctor Portal (`/doctor/*`):** Configure weekly working hours, submit leave requests, view daily/past appointments, inspect patient medical history, and write prescriptions.
- **Super Admin Portal (`/admin/*`):** Add/edit/deactivate doctors, approve/reject leave requests (with monthly & department limits), reschedule conflicting appointments, and view department/doctor visit dashboards.

### Tech Stack
- **Frontend:** React (Vite), React Router, Axios
- **Backend:** Java, Spring Boot, Spring Data JPA (Hibernate), Spring Security (JWT + Refresh Token), MySQL, JUnit 5
- **Deployment:** Docker containers (`docker-compose.yml`)

### Design & UX Guidelines
- **Theme:** Clean, light-themed UI (white/slate backgrounds, subtle borders, teal/blue primary accent).
- **Status Badge Colors:**
  - `PENDING` / `PENDING_PAYMENT` → Amber
  - `CONFIRMED` / `APPROVED` / `COMPLETED` → Green
  - `REJECTED` / `CANCELLED` → Red
  - `RESCHEDULED` → Blue

---

## 2. Authentication Flow (JWT + Refresh Token)
The backend uses **stateless JWT authentication**:
- **`accessToken`:** Short-lived (`15 minutes` / `900s`). Send in every protected request header:
  `Authorization: Bearer <accessToken>`
- **`refreshToken`:** Long-lived (`7 days`). Stored in the database for rotation and revocation. Used to get a new `accessToken` when it expires.

### Axios Setup & Interceptor (Frontend)
- Base URL: `http://localhost:8080/api`
- CORS: Backend allows `http://localhost:5173` (default Vite dev port).

```js
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: { "Content-Type": "application/json" },
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh token on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem("refreshToken");
        const { data } = await axios.post("http://localhost:8080/api/auth/refresh", { refreshToken });
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.clear();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 3. Enums (Use Exact Strings)
- **Role:** `PATIENT` | `DOCTOR` | `ADMIN`
- **Appointment Status:** `PENDING_PAYMENT` | `CONFIRMED` | `COMPLETED` | `CANCELLED` | `RESCHEDULED`
- **Payment Status:** `UNPAID` | `PAID` | `REFUNDED`
- **Leave Status:** `PENDING` | `APPROVED` | `REJECTED`
- **Day of Week:** `MONDAY` | `TUESDAY` | `WEDNESDAY` | `THURSDAY` | `FRIDAY` | `SATURDAY` | `SUNDAY`

---

## 4. Standard Error Response Format
All backend errors (`400`, `401`, `403`, `404`, `409`) are handled centrally via `@RestControllerAdvice` and return this exact JSON structure:

```json
{
  "timestamp": "2026-12-27T12:55:00",
  "status": 409,
  "error": "Conflict",
  "message": "Selected time slot is already booked.",
  "fieldErrors": null
}
```

For **`400 Bad Request` validation failures** (e.g., invalid email or missing required fields), `fieldErrors` contains key-value pairs you can display directly under form inputs:
```json
{
  "timestamp": "2026-12-27T12:55:00",
  "status": 400,
  "error": "Validation Failed",
  "message": "One or more fields are invalid.",
  "fieldErrors": {
    "email": "Must be a valid email address",
    "password": "Password must be at least 8 characters"
  }
}
```

---

## 5. API Endpoints Contract

### A. Authentication (`/api/auth`)

#### 1. Register Patient
`POST /api/auth/register` *(Public)*
```json
// Request
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "password": "StrongPassword123",
  "phone": "9876543210",
  "age": 24,
  "bloodGroup": "O+"
}
// Response 201 Created
{
  "id": 10,
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "role": "PATIENT",
  "phone": "9876543210"
}
```

#### 2. Login
`POST /api/auth/login` *(Public)*
```json
// Request
{
  "email": "rahul@example.com",
  "password": "StrongPassword123"
}
// Response 200 OK
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "refreshToken": "d3f4a1b2-8c9d-4e5f-9a1b-2c3d4e5f6a7b",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {
    "id": 10,
    "name": "Rahul Sharma",
    "email": "rahul@example.com",
    "role": "PATIENT"
  }
}
```

#### 3. Refresh Access Token
`POST /api/auth/refresh` *(Public)*
```json
// Request
{
  "refreshToken": "d3f4a1b2-8c9d-4e5f-9a1b-2c3d4e5f6a7b"
}
// Response 200 OK
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9.new...",
  "refreshToken": "a9b8c7d6-5e4f-3a2b-1c0d-9e8f7a6b5c4d",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

#### 4. Logout (Revokes Refresh Token)
`POST /api/auth/logout` *(Authenticated)*
```json
// Request
{
  "refreshToken": "a9b8c7d6-5e4f-3a2b-1c0d-9e8f7a6b5c4d"
}
// Response 200 OK
{ "message": "Logged out successfully." }
```

#### 5. Get Current User
`GET /api/auth/me` *(Authenticated)*
```json
// Response 200 OK
{
  "id": 10,
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "role": "PATIENT"
}
```

---

### B. Public / Patient Browsing (`/api/departments`, `/api/doctors`)

#### 6. List Departments
`GET /api/departments` *(Public)*
```json
// Response 200 OK
[
  { "id": 1, "name": "Cardiology", "description": "Heart and vascular care" },
  { "id": 2, "name": "Pediatrics", "description": "Child healthcare" }
]
```

#### 7. List Doctors (Optional filter by department)
`GET /api/doctors?departmentId=1` *(Public)*
```json
// Response 200 OK
[
  {
    "doctorId": 3,
    "userId": 5,
    "name": "Dr. Ananya Rao",
    "email": "ananya@hospital.com",
    "departmentId": 1,
    "departmentName": "Cardiology",
    "specialization": "Interventional Cardiologist",
    "consultationFee": 500.0,
    "slotDurationMins": 30,
    "active": true
  }
]
```

#### 8. Get Available Slots for a Doctor on a Date
`GET /api/doctors/{doctorId}/slots?date=2026-12-30` *(Public / Authenticated)*
```json
// Response 200 OK
{
  "doctorId": 3,
  "date": "2026-12-30",
  "onLeave": false,
  "slots": [
    { "startTime": "09:00", "endTime": "09:30", "available": true },
    { "startTime": "09:30", "endTime": "10:00", "available": false },
    { "startTime": "10:00", "endTime": "10:30", "available": true }
  ]
}
```

---

### C. Appointments & Payments (`/api/appointments`)

#### 9. Book Appointment
`POST /api/appointments` *(Role: `PATIENT`)*
```json
// Request
{
  "doctorId": 3,
  "appointmentDate": "2026-12-30",
  "startTime": "09:00",
  "reason": "Routine heart checkup"
}
// Response 201 Created
{
  "id": 101,
  "patientId": 10,
  "patientName": "Rahul Sharma",
  "doctorId": 3,
  "doctorName": "Dr. Ananya Rao",
  "departmentName": "Cardiology",
  "appointmentDate": "2026-12-30",
  "startTime": "09:00",
  "endTime": "09:30",
  "status": "PENDING_PAYMENT",
  "paymentStatus": "UNPAID",
  "amount": 500.0,
  "reason": "Routine heart checkup"
}
```

#### 10. Mock Payment Checkout
`POST /api/appointments/{appointmentId}/pay` *(Role: `PATIENT`)*
```json
// Request
{ "paymentMethod": "UPI" }
// Response 200 OK
{
  "appointmentId": 101,
  "status": "CONFIRMED",
  "paymentStatus": "PAID",
  "transactionRef": "TXN-8F3K9L2M",
  "amountPaid": 500.0
}
```

#### 11. Get My Appointments (Patient)
`GET /api/appointments/my?status=CONFIRMED` *(Role: `PATIENT` — `status` param optional)*
- Returns array of appointment objects (same shape as #9).

#### 12. Cancel Appointment (Patient)
`PUT /api/appointments/{appointmentId}/cancel` *(Role: `PATIENT`)* → `200 OK`

#### 13. View My Prescriptions (Patient)
`GET /api/patient/prescriptions` *(Role: `PATIENT`)*
```json
// Response 200 OK
[
  {
    "prescriptionId": 55,
    "appointmentId": 101,
    "appointmentDate": "2026-12-30",
    "doctorName": "Dr. Ananya Rao",
    "diagnosis": "Viral Fever",
    "notes": "Rest and drink plenty of fluids.",
    "items": [
      { "medicineName": "Paracetamol", "dosage": "500mg", "frequency": "1-0-1", "durationDays": 3 }
    ]
  }
]
```

---

### D. Doctor Portal (`/api/doctor`)

#### 14. Get / Update Working Hours
`GET /api/doctor/working-hours` *(Role: `DOCTOR`)*
`PUT /api/doctor/working-hours` *(Role: `DOCTOR`)*
```json
// Request (PUT replaces doctor's weekly schedule)
[
  { "dayOfWeek": "MONDAY", "startTime": "09:00", "endTime": "13:00", "active": true },
  { "dayOfWeek": "MONDAY", "startTime": "14:00", "endTime": "17:00", "active": true },
  { "dayOfWeek": "TUESDAY", "startTime": "09:00", "endTime": "13:00", "active": true }
]
```

#### 15. View Doctor's Appointments
`GET /api/doctor/appointments?date=2026-12-30` *(Role: `DOCTOR` — `date` param optional)*

#### 16. Update Appointment Status
`PUT /api/doctor/appointments/{appointmentId}/status` *(Role: `DOCTOR`)*
```json
// Request
{ "status": "COMPLETED" }
```

#### 17. View Patient Medical History
`GET /api/doctor/patients/{patientId}/history` *(Role: `DOCTOR`)*
```json
// Response 200 OK
{
  "patientId": 10,
  "patientName": "Rahul Sharma",
  "age": 24,
  "bloodGroup": "O+",
  "pastPrescriptions": [
    {
      "prescriptionId": 55,
      "appointmentDate": "2026-11-12",
      "doctorName": "Dr. Ananya Rao",
      "diagnosis": "Mild Hypertension",
      "notes": "Reduce salt intake and walk 30 mins daily.",
      "items": [
        { "medicineName": "Amlodipine", "dosage": "5mg", "frequency": "1-0-0", "durationDays": 30 }
      ]
    }
  ]
}
```

#### 18. Write Prescription
`POST /api/doctor/prescriptions` *(Role: `DOCTOR`)*
```json
// Request
{
  "appointmentId": 101,
  "diagnosis": "Viral Fever",
  "notes": "Rest and drink plenty of fluids.",
  "items": [
    { "medicineName": "Paracetamol", "dosage": "500mg", "frequency": "1-0-1", "durationDays": 3 },
    { "medicineName": "Cetirizine", "dosage": "10mg", "frequency": "0-0-1", "durationDays": 5 }
  ]
}
// Response 201 Created -> returns saved prescription object
```

#### 19. Submit & View Leave Requests (Doctor)
`POST /api/doctor/leaves` *(Role: `DOCTOR`)*
```json
// Request
{
  "startDate": "2027-01-05",
  "endDate": "2027-01-06",
  "reason": "Family function"
}
// Response 201 Created
{
  "id": 14,
  "doctorId": 3,
  "doctorName": "Dr. Ananya Rao",
  "startDate": "2027-01-05",
  "endDate": "2027-01-06",
  "reason": "Family function",
  "status": "PENDING",
  "adminComment": null
}
```
`GET /api/doctor/leaves` *(Role: `DOCTOR`)* → Returns array of the doctor's leave requests.

---

### E. Super Admin Portal (`/api/admin`)

#### 20. Add New Doctor
`POST /api/admin/doctors` *(Role: `ADMIN`)*
```json
// Request
{
  "name": "Dr. Vikram Patel",
  "email": "vikram@hospital.com",
  "password": "TempPassword123",
  "phone": "9988776655",
  "departmentId": 2,
  "specialization": "Pediatrician",
  "consultationFee": 400.0,
  "slotDurationMins": 30,
  "monthlyLeaveLimit": 4
}
```

#### 21. Deactivate / Activate Doctor
`PUT /api/admin/doctors/{doctorId}/status` *(Role: `ADMIN`)*
```json
// Request
{ "active": false }
```

#### 22. View Leave Requests
`GET /api/admin/leaves?status=PENDING` *(Role: `ADMIN`)*
- Returns array of leave requests including `doctorName`, `departmentName`, `monthlyLeavesUsed`, `monthlyLeaveLimit`, and `conflictingAppointmentCount`.

#### 23. Approve / Reject Leave Request
`PUT /api/admin/leaves/{leaveId}/decision` *(Role: `ADMIN`)*
```json
// Request
{
  "status": "APPROVED",
  "adminComment": "Approved within monthly limit."
}
```
*(Returns `409 Conflict` if the doctor exceeded their `monthlyLeaveLimit` or the department max-on-leave limit.)*

#### 24. Reschedule Appointment
`PUT /api/admin/appointments/{appointmentId}/reschedule` *(Role: `ADMIN`)*
```json
// Request
{
  "newDoctorId": 3,
  "newDate": "2027-01-08",
  "newStartTime": "10:00"
}
```

#### 25. Dashboard Analytics Summary
`GET /api/admin/dashboard/summary` *(Role: `ADMIN`)*
```json
// Response 200 OK
{
  "totalDoctors": 6,
  "totalPatients": 42,
  "totalAppointments": 118,
  "pendingLeaveRequests": 2,
  "totalRevenue": 54500.0,
  "visitsByDepartment": [
    { "departmentName": "Cardiology", "visitCount": 45 },
    { "departmentName": "Pediatrics", "visitCount": 38 }
  ],
  "visitsByDoctor": [
    { "doctorName": "Dr. Ananya Rao", "visitCount": 29 },
    { "doctorName": "Dr. Vikram Patel", "visitCount": 22 }
  ]
}
```

---

## 6. Seed Accounts (For Local Testing)
| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@hospital.com` | `Admin@123` |
| Doctor | `ananya@hospital.com` | `Doctor@123` |
| Patient | `rahul@example.com` | `Patient@123` |
```