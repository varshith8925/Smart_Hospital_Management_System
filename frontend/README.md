# Smart Hospital Management System — Frontend

A React application for the Patient, Doctor, and Super Admin portals. The frontend follows the supplied API contract and does not contain mock business records.

## Technology

- React, TypeScript, and Vite
- React Router DOM
- Redux Toolkit and React Redux
- Axios
- Tailwind CSS v4
- React Hook Form and Zod
- Lucide React, Recharts, and React Hot Toast
- Vitest, Testing Library, and Axios Mock Adapter

## Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- The hospital API for live integration (default local URL: `http://localhost:8080/api`)

## Setup

```sh
npm install
```

Create a local environment file from the safe example if one does not already exist:

```powershell
Copy-Item .env.example .env
```

Set the API base URL in `.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api
```

`VITE_*` values are embedded in the browser bundle. Configure only public URLs here; never put credentials, API keys, or backend secrets in frontend environment variables. Production builds must provide `VITE_API_BASE_URL` for the deployed API.

## Commands

Run these from the `frontend/` directory:

```sh
npm run dev
npm test
npm run lint
npx tsc -b --pretty false
npm run build
npm run preview
```

`npm run build` runs the TypeScript project build before Vite creates `dist/`. Tests use isolated mocked HTTP responses; they are not evidence of live backend integration.

## Portals

- **Patient** — registration/login, department and doctor browsing, availability, appointment booking and cancellation, payment from an appointment, and prescription list/details.
- **Doctor** — dashboard, appointment management, working hours, leave requests, patient history, and prescription creation.
- **Super Admin** — dashboard analytics, doctor creation/status management, leave decisions, and appointment rescheduling.

All portal routes are protected by authentication and role checks. These client-side guards improve navigation but do not replace backend authorization.

## API integration and known limitations

The shared Axios client reads `VITE_API_BASE_URL`, attaches access tokens to protected calls, handles concurrent 401 refreshes and token rotation, and normalizes the contract error envelope. API calls use the documented authentication, department, doctor, availability, appointment, payment, working-hours, leave, medical-history, prescription, and admin endpoints.

The API contract has no:

- Admin doctor-list endpoint. The admin directory uses public `GET /doctors`; doctors omitted from that response cannot be managed there.
- Admin appointment-list endpoint. Rescheduling therefore requires an appointment ID supplied from an existing record.
- Separate patient payment-history endpoint. Payments are initiated from pending appointments.
- Admin settings endpoint or settings workflow.

The frontend does not invent endpoints for these gaps. Live integration has not been verified unless separately tested against a running backend.

## Source layout

```text
src/
  app/                 Redux store and typed hooks
  api/                 Shared Axios client and error handling
  components/          Shared UI, common components, and portal layouts
  context/             Shared light/dark theme
  features/
    auth/              Authentication, tokens, and route guards
    patient/           Departments, doctors, and availability
    appointments/      Booking, payment, history, and cancellation
    doctor/            Doctor appointments, hours, leaves, and history
    prescriptions/     Patient and doctor prescription workflows
    admin/             Admin analytics, doctor, leave, and reschedule workflows
  routes/              Lazy-loaded, role-guarded route groups
  types/               Shared contract types
  utils/               Date, currency, and domain helpers
```

## Deployment

1. Configure `VITE_API_BASE_URL` in the static host's **build environment**. Vite embeds it during the build; changing a host variable after uploading `dist/` does not change the already-built bundle.
2. Run `npm ci` and `npm run build` in `frontend/`.
3. Publish the generated `dist/` directory from the `frontend/` project.
4. Configure the host to rewrite unknown application paths to `/index.html` with a successful response so React Router routes also work on direct navigation and refresh. For example, a Netlify `_redirects` file under `public/` can contain `/* /index.html 200`; configure the equivalent SPA rewrite for other hosts.
5. Ensure the API permits the deployed frontend origin through its CORS policy and uses HTTPS in production.

For a local production-build smoke check, run `npm run build` and then `npm run preview`. No deployment platform or Docker configuration is currently included.
