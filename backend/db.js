// ============================================================
//  Database layer - one local SQLite file (local-first).
//  Uses Node's built-in node:sqlite (Node 22.5+), so the
//  backend needs almost no downloaded packages.
//  The database file lives in ../data/dental.db - OUTSIDE the
//  backend and frontend folders, so replacing code never
//  touches the clinic's data.
// ============================================================
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DENTAL_DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'dental.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS doctors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  specialization TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  age INTEGER,
  gender TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS treatments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER REFERENCES doctors(id),
  treatment_id INTEGER REFERENCES treatments(id),
  appt_date TEXT NOT NULL,
  appt_time TEXT NOT NULL DEFAULT '09:00',
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER REFERENCES doctors(id),
  treatment_id INTEGER REFERENCES treatments(id),
  appointment_id INTEGER REFERENCES appointments(id),
  tooth TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  cost REAL NOT NULL DEFAULT 0,
  visit_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  visit_id INTEGER REFERENCES visits(id),
  amount REAL NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'cash',
  paid_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  amount REAL NOT NULL DEFAULT 0,
  expense_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// ---------- Seed data (only on a completely fresh database) ----------
const { hashPassword } = require('./auth');

const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
if (userCount === 0) {
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run('admin', hashPassword('admin123'), 'admin');
}

const treatmentCount = db.prepare('SELECT COUNT(*) AS n FROM treatments').get().n;
if (treatmentCount === 0) {
  const defaults = [
    ['Dental Checkup', 20],
    ['Cleaning & Polish', 50],
    ['X-Ray', 15],
    ['Filling', 80],
    ['Root Canal', 250],
    ['Tooth Extraction', 60],
    ['Crown', 300],
    ['Braces Visit', 150],
    ['Teeth Whitening', 120],
    ['Implant', 800],
  ];
  const insert = db.prepare('INSERT INTO treatments (name, price) VALUES (?, ?)');
  for (const [name, price] of defaults) insert.run(name, price);
}

// A small demo so a fresh install does not open empty. The clinic can
// delete these from the app (Doctors / Patients pages).
const doctorCount = db.prepare('SELECT COUNT(*) AS n FROM doctors').get().n;
if (doctorCount === 0) {
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const doc = db.prepare('INSERT INTO doctors (name, specialization, phone) VALUES (?, ?, ?)')
    .run('Dr. Demo', 'General Dentist', '0700000000');
  const doctorId = Number(doc.lastInsertRowid);
  const pat = db.prepare('INSERT INTO patients (name, phone, age, gender, address, notes) VALUES (?, ?, ?, ?, ?, ?)');
  const p1 = Number(pat.run('Demo Patient One', '0700111222', 28, 'Male', 'Kabul', 'No allergies').lastInsertRowid);
  const p2 = Number(pat.run('Demo Patient Two', '0700333444', 35, 'Female', 'Kabul', '').lastInsertRowid);
  const cleaning = db.prepare("SELECT id, price FROM treatments WHERE name = 'Cleaning & Polish'").get();
  const appt = db.prepare('INSERT INTO appointments (patient_id, doctor_id, treatment_id, appt_date, appt_time, status) VALUES (?, ?, ?, ?, ?, ?)');
  appt.run(p1, doctorId, cleaning.id, iso(today), '09:30', 'scheduled');
  appt.run(p2, doctorId, cleaning.id, iso(today), '10:30', 'scheduled');
  const visit = db.prepare('INSERT INTO visits (patient_id, doctor_id, treatment_id, tooth, description, cost, visit_date) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const v1 = Number(visit.run(p2, doctorId, cleaning.id, '', 'Cleaning & Polish', cleaning.price, iso(today)).lastInsertRowid);
  db.prepare('INSERT INTO payments (patient_id, visit_id, amount, method, paid_date) VALUES (?, ?, ?, ?, ?)')
    .run(p2, v1, 30, 'cash', iso(today));
}

module.exports = db;
module.exports.DB_PATH = DB_PATH;
module.exports.DATA_DIR = DATA_DIR;
