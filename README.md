# Dentist Management System

A complete management system for a dental clinic that runs on the clinic's own PC — no internet needed for daily work. Patients, appointments, treatments, payments and balances are all in one place, with bilingual English/Pashto support and USD/AFN currency handling.

## Key Features

- **Dashboard** — today's appointments, income today/this month, outstanding balances
- **Patients** — full profile page with visits, treatments, payments, appointments and balance (billed − paid)
- **Appointments** — book by date/time with doctor and treatment; one-click "Finish visit"
- **Doctors & treatments** — staff management and a priced treatment list
- **Payments & expenses** — partial payments, expense tracking, profit view
- **Reports** — income charts, top treatments, debtors list, styled Excel export
- **Dual currency** — USD/AFN display and entry at a configurable exchange rate
- **Bilingual UI** — English / Pashto with RTL, light/dark themes, printable patient statements
- **Licensing & cloud sync** — Ed25519 hardware-locked licenses; optional cloud backup server in `cloud-server/`
- **Windows desktop app** — Electron packaging

## Tech Stack

React (Vite) · Node.js · Express · SQLite (`node:sqlite`) · Electron

## Run Locally

```bash
# terminal 1 — backend (http://localhost:4848)
cd backend && npm install && npm start

# terminal 2 — frontend (http://localhost:5173)
cd frontend && npm install && npm run dev
```

Default login (seeded): **admin / admin123**.

---

Developed by **Shakir Afghan** — Full Stack Web Developer
[LinkedIn](https://www.linkedin.com/in/shakir-afghan-91b302310/) · [Fiverr](https://www.fiverr.com/shakir808106)
