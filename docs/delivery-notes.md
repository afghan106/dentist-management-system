# 🦷 Dentist Management System

A complete management system for a dental clinic. It runs on the clinic's own
PC — **no internet needed** for daily work.

**Built with:** React (frontend) + Node.js / Express (backend) + SQLite
(database) — and it can be packaged as a Windows **.exe** with Electron.

## What it does

- **Dashboard** — today's appointments, income today / this month, money still owed
- **Patients** — name, phone, age, address, medical notes; each patient has a full
  page with treatment history, payments, appointments and their balance
- **Appointments** — book by date & time with a doctor and treatment; finish a
  visit in one click (records the treatment, the tooth, the cost, and any payment)
- **Doctors** — add / edit / deactivate
- **Treatments & prices** — cleaning, filling, root canal, extraction, crown,
  braces, whitening, implant… (comes with 10 ready prices, all editable)
- **Payments** — record payments, see who still owes money
- **Reports** — income of the last 14 days, most common treatments, all balances
- **Print a patient statement** — from any patient's page: a clean bill with all
  treatments, payments and the balance, ready to print or save as PDF
- **Backup** — one click in Settings downloads the whole database as one file

## Languages, theme and currency

Use the small buttons in the left menu, or the **Settings** page:

- 🌙 / ☀️ — **dark and light theme**
- **پښتو / English** — full language switch; Pashto also flips the app
  right-to-left, like a real Pashto app
- **$ / ؋** — show and type money in **Dollars or Afghani**. In Settings you
  set the exchange rate (1 $ = how many ؋, default 70). Money is always
  *stored* in dollars in the database — the Afghani view converts with your
  rate, so switching back and forth never breaks your numbers.
- **Clinic name** — shown in the menu, the login page and printed statements.

Your choices are remembered on that PC.

## First login

- Username: **admin**
- Password: **admin123**

## Activation (license)

A fresh copy of the app opens on an **activation screen** first:

1. The screen shows the PC's **Hardware ID** and a request code
   (`DM-REQ.…`) — send it to the developer.
2. The developer creates a license code (`DM-LIC.…`) with the
   separate **License Creator** tool.
3. Paste the license code → the app unlocks. The license works
   only on that one PC. Plans: trial / monthly / yearly / lifetime.

Your current license is shown in **Settings → License** (there is
also a Remove license button there).

## Expenses & profit

The **Expenses** page records clinic costs (rent, salaries,
materials, …). The Dashboard and Reports show this month's
expenses and **profit = income − expenses**.

## Excel report

**Dashboard → Export Excel** (or on the Reports page) downloads a
formatted `.xlsx` file with sheets: Summary, Patients,
Appointments, Treatments Done, Payments, Expenses — in the
currency you are viewing ($ or ؋).

## Cloud Sync (optional, needs a license with Cloud Sync)

1. Run the small cloud server on a PC/server with internet
   (folder `cloud-server`): `node cloud-server.js` (port 5959).
2. In the app: **Settings → Cloud Sync** — enter the server address
   (e.g. `http://123.45.67.89:5959`) and choose a secret sync key.
3. **Push** sends a full backup of this PC's data to the cloud;
   **Pull** replaces this PC's data with the cloud backup.

If your license does not include Cloud Sync, this section stays
locked.

The app starts with small demo data (Dr. Demo + 2 demo patients) so you can see
how everything works. Delete them any time from the Doctors / Patients pages.

## Run it for testing (development)

You need Node.js installed. Open **two** terminals:

**Terminal 1 — backend** (port 4848):

```
cd dentist-management\backend
npm install
npm start
```

**Terminal 2 — frontend** (port 5173):

```
cd dentist-management\frontend
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser and log in.

Other PCs or phones on the **same Wi-Fi** can also open it:
`http://<the-PC's-IP-address>:5173`

## Your data

All data is saved in one file: `dentist-management\data\dental.db`
It lives **outside** the code folders, so replacing the backend or frontend
folder never deletes your patients. To back up, just copy that one file.

## Build the Windows .exe (Electron)

Do this once the system is finished and tested, on your Windows PC:

```
cd dentist-management
npm install
npm run dist
```

The installer is created in the `dist` folder. Install it like any Windows
program — it puts a **Dentist Management System** shortcut on the desktop.
In the .exe version the database is kept in your Windows app-data folder,
so reinstalling or updating the app never deletes the clinic's data.

> The first `npm install` needs internet (it downloads Electron, ~a few
> minutes). After that, building again works offline.

## Folder guide

| Folder | What it is |
|---|---|
| `backend` | Node.js + Express server and the API (port 4848) |
| `frontend` | React app (the screens) |
| `electron` | The desktop shell used only for the .exe |
| `data` | Your database file (created automatically) |
