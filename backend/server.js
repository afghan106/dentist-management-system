// ============================================================
//  Dentist Management System - backend API
//  Node.js + Express + SQLite (built-in node:sqlite).
//  Runs on the clinic PC, port 4848, no internet needed.
// ============================================================
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { verifyPassword, newToken } = require('./auth');
const license = require('./license');

const app = express();
const PORT = process.env.PORT || 4848;
app.use(cors());
app.use(express.json());

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const todayStr = () => new Date().toISOString().slice(0, 10);

// ---------- Auth ----------
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Not logged in' });
  const session = db.prepare('SELECT s.*, u.username, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?').get(token);
  if (!session) return res.status(401).json({ error: 'Session expired, please log in again' });
  req.user = { id: session.user_id, username: session.username, role: session.role };
  next();
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

// ---------- License (activation) ----------
// These endpoints work WITHOUT a license and without login -
// they are how a fresh copy of the app gets activated.
app.get('/api/license/status', (req, res) => res.json(license.licenseStatus()));

app.post('/api/license/activate', (req, res) => {
  const { code } = req.body || {};
  const result = license.verifyLicenseCode(code || '');
  if (!result.ok) return res.status(400).json({ error: result.error });
  license.storeLicense(String(code).trim());
  res.json({ ok: true, license: result.license });
});

// Everything else under /api needs an active license first.
app.use('/api', (req, res, next) => {
  if (req.path === '/health' || req.path.startsWith('/license/')) return next();
  const st = license.licenseStatus();
  if (!st.licensed) {
    return res.status(403).json({ error: 'This copy is not activated. Please enter a license code.', licenseRequired: true });
  }
  req.license = st.license;
  next();
});

const hasFeature = (req, name) => Array.isArray(req.license && req.license.features) && req.license.features.includes(name);

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username || ''));
  if (!user || !verifyPassword(password || '', user.password_hash)) {
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  const token = newToken();
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, user.id);
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

app.post('/api/logout', requireAuth, (req, res) => {
  const token = (req.headers.authorization || '').slice(7);
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req, res) => res.json({ user: req.user }));

// Remove the license from this PC (Settings page). The app locks
// again until a license is activated.
app.post('/api/license/remove', requireAuth, (req, res) => {
  license.removeLicense();
  res.json({ ok: true });
});

// ---------- Shared helpers ----------
function patientTotals(patientId) {
  const billed = db.prepare('SELECT COALESCE(SUM(cost), 0) AS n FROM visits WHERE patient_id = ?').get(patientId).n;
  const paid = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE patient_id = ?').get(patientId).n;
  return { billed: round2(billed), paid: round2(paid), balance: round2(billed - paid) };
}

function patientRow(p) {
  return { ...p, ...patientTotals(p.id) };
}

// ---------- Dashboard ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const today = todayStr();
  const month = today.slice(0, 7);
  const todaysAppointments = db.prepare(`
    SELECT a.*, p.name AS patient_name, p.phone AS patient_phone,
           d.name AS doctor_name, t.name AS treatment_name
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    LEFT JOIN doctors d ON d.id = a.doctor_id
    LEFT JOIN treatments t ON t.id = a.treatment_id
    WHERE a.appt_date = ? ORDER BY a.appt_time`).all(today);
  const incomeToday = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE paid_date = ?').get(today).n;
  const incomeMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE substr(paid_date, 1, 7) = ?").get(month).n;
  const totalPatients = db.prepare('SELECT COUNT(*) AS n FROM patients').get().n;
  const appointmentsToday = todaysAppointments.filter((a) => a.status === 'scheduled').length;
  const totalBilled = db.prepare('SELECT COALESCE(SUM(cost), 0) AS n FROM visits').get().n;
  const totalPaid = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM payments').get().n;
  const upcoming = db.prepare(`
    SELECT a.*, p.name AS patient_name, d.name AS doctor_name, t.name AS treatment_name
    FROM appointments a JOIN patients p ON p.id = a.patient_id
    LEFT JOIN doctors d ON d.id = a.doctor_id
    LEFT JOIN treatments t ON t.id = a.treatment_id
    WHERE a.status = 'scheduled' AND a.appt_date > ?
    ORDER BY a.appt_date, a.appt_time LIMIT 5`).all(today);
  const recentPayments = db.prepare(`
    SELECT pay.*, p.name AS patient_name FROM payments pay
    JOIN patients p ON p.id = pay.patient_id
    ORDER BY pay.paid_date DESC, pay.id DESC LIMIT 5`).all();
  const debtors = db.prepare('SELECT id, name, phone FROM patients').all()
    .map(patientRow).filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance).slice(0, 5);
  const expensesMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM expenses WHERE substr(expense_date, 1, 7) = ?").get(month).n;
  res.json({
    today,
    todaysAppointments,
    upcoming,
    recentPayments,
    debtors,
    stats: {
      totalPatients,
      appointmentsToday,
      incomeToday: round2(incomeToday),
      incomeMonth: round2(incomeMonth),
      outstanding: round2(totalBilled - totalPaid),
      expensesMonth: round2(expensesMonth),
      profitMonth: round2(incomeMonth - expensesMonth),
    },
  });
});

// ---------- Doctors ----------
app.get('/api/doctors', requireAuth, (req, res) => {
  const rows = req.query.all === '1'
    ? db.prepare('SELECT * FROM doctors ORDER BY name').all()
    : db.prepare('SELECT * FROM doctors WHERE active = 1 ORDER BY name').all();
  res.json(rows);
});

app.post('/api/doctors', requireAuth, (req, res) => {
  const { name, specialization = '', phone = '' } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Doctor name is required' });
  const r = db.prepare('INSERT INTO doctors (name, specialization, phone) VALUES (?, ?, ?)')
    .run(String(name).trim(), String(specialization), String(phone));
  res.status(201).json(db.prepare('SELECT * FROM doctors WHERE id = ?').get(Number(r.lastInsertRowid)));
});

app.put('/api/doctors/:id', requireAuth, (req, res) => {
  const d = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!d) return res.status(404).json({ error: 'Doctor not found' });
  const { name = d.name, specialization = d.specialization, phone = d.phone, active = d.active } = req.body || {};
  db.prepare('UPDATE doctors SET name = ?, specialization = ?, phone = ?, active = ? WHERE id = ?')
    .run(String(name).trim(), String(specialization), String(phone), active ? 1 : 0, d.id);
  res.json(db.prepare('SELECT * FROM doctors WHERE id = ?').get(d.id));
});

// ---------- Treatments (price list) ----------
app.get('/api/treatments', requireAuth, (req, res) => {
  const rows = req.query.all === '1'
    ? db.prepare('SELECT * FROM treatments ORDER BY name').all()
    : db.prepare('SELECT * FROM treatments WHERE active = 1 ORDER BY name').all();
  res.json(rows);
});

app.post('/api/treatments', requireAuth, (req, res) => {
  const { name, price = 0 } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Treatment name is required' });
  const r = db.prepare('INSERT INTO treatments (name, price) VALUES (?, ?)')
    .run(String(name).trim(), round2(price));
  res.status(201).json(db.prepare('SELECT * FROM treatments WHERE id = ?').get(Number(r.lastInsertRowid)));
});

app.put('/api/treatments/:id', requireAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM treatments WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Treatment not found' });
  const { name = t.name, price = t.price, active = t.active } = req.body || {};
  db.prepare('UPDATE treatments SET name = ?, price = ?, active = ? WHERE id = ?')
    .run(String(name).trim(), round2(price), active ? 1 : 0, t.id);
  res.json(db.prepare('SELECT * FROM treatments WHERE id = ?').get(t.id));
});

// ---------- Patients ----------
app.get('/api/patients', requireAuth, (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = q
    ? db.prepare('SELECT * FROM patients WHERE name LIKE ? OR phone LIKE ? ORDER BY name').all(`%${q}%`, `%${q}%`)
    : db.prepare('SELECT * FROM patients ORDER BY name').all();
  res.json(rows.map(patientRow));
});

app.post('/api/patients', requireAuth, (req, res) => {
  const { name, phone = '', age = null, gender = '', address = '', notes = '' } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Patient name is required' });
  const r = db.prepare('INSERT INTO patients (name, phone, age, gender, address, notes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(String(name).trim(), String(phone), age === '' || age === null ? null : Number(age), String(gender), String(address), String(notes));
  res.status(201).json(patientRow(db.prepare('SELECT * FROM patients WHERE id = ?').get(Number(r.lastInsertRowid))));
});

app.get('/api/patients/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const visits = db.prepare(`
    SELECT v.*, d.name AS doctor_name, t.name AS treatment_name
    FROM visits v LEFT JOIN doctors d ON d.id = v.doctor_id
    LEFT JOIN treatments t ON t.id = v.treatment_id
    WHERE v.patient_id = ? ORDER BY v.visit_date DESC, v.id DESC`).all(p.id);
  const payments = db.prepare('SELECT * FROM payments WHERE patient_id = ? ORDER BY paid_date DESC, id DESC').all(p.id);
  const appointments = db.prepare(`
    SELECT a.*, d.name AS doctor_name, t.name AS treatment_name
    FROM appointments a LEFT JOIN doctors d ON d.id = a.doctor_id
    LEFT JOIN treatments t ON t.id = a.treatment_id
    WHERE a.patient_id = ? ORDER BY a.appt_date DESC, a.appt_time DESC`).all(p.id);
  res.json({ patient: patientRow(p), visits, payments, appointments });
});

app.put('/api/patients/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const b = req.body || {};
  const name = b.name !== undefined ? String(b.name).trim() : p.name;
  if (!name) return res.status(400).json({ error: 'Patient name is required' });
  db.prepare('UPDATE patients SET name = ?, phone = ?, age = ?, gender = ?, address = ?, notes = ? WHERE id = ?')
    .run(name,
      b.phone !== undefined ? String(b.phone) : p.phone,
      b.age !== undefined ? (b.age === '' || b.age === null ? null : Number(b.age)) : p.age,
      b.gender !== undefined ? String(b.gender) : p.gender,
      b.address !== undefined ? String(b.address) : p.address,
      b.notes !== undefined ? String(b.notes) : p.notes,
      p.id);
  res.json(patientRow(db.prepare('SELECT * FROM patients WHERE id = ?').get(p.id)));
});

app.delete('/api/patients/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM payments WHERE patient_id = ?').run(p.id);
    db.prepare('DELETE FROM visits WHERE patient_id = ?').run(p.id);
    db.prepare('DELETE FROM appointments WHERE patient_id = ?').run(p.id);
    db.prepare('DELETE FROM patients WHERE id = ?').run(p.id);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  res.json({ ok: true });
});

// ---------- Appointments ----------
const APPT_SELECT = `
  SELECT a.*, p.name AS patient_name, p.phone AS patient_phone,
         d.name AS doctor_name, t.name AS treatment_name, t.price AS treatment_price
  FROM appointments a
  JOIN patients p ON p.id = a.patient_id
  LEFT JOIN doctors d ON d.id = a.doctor_id
  LEFT JOIN treatments t ON t.id = a.treatment_id`;

app.get('/api/appointments', requireAuth, (req, res) => {
  const { date, from, to } = req.query;
  let rows;
  if (date) rows = db.prepare(`${APPT_SELECT} WHERE a.appt_date = ? ORDER BY a.appt_time`).all(date);
  else if (from && to) rows = db.prepare(`${APPT_SELECT} WHERE a.appt_date BETWEEN ? AND ? ORDER BY a.appt_date, a.appt_time`).all(from, to);
  else rows = db.prepare(`${APPT_SELECT} ORDER BY a.appt_date DESC, a.appt_time LIMIT 200`).all();
  res.json(rows);
});

app.post('/api/appointments', requireAuth, (req, res) => {
  const { patient_id, doctor_id = null, treatment_id = null, appt_date, appt_time = '09:00', notes = '' } = req.body || {};
  if (!patient_id) return res.status(400).json({ error: 'Patient is required' });
  if (!appt_date) return res.status(400).json({ error: 'Date is required' });
  const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(patient_id);
  if (!patient) return res.status(400).json({ error: 'Patient not found' });
  const r = db.prepare('INSERT INTO appointments (patient_id, doctor_id, treatment_id, appt_date, appt_time, notes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(patient_id, doctor_id || null, treatment_id || null, appt_date, appt_time, String(notes));
  res.status(201).json(db.prepare(`${APPT_SELECT} WHERE a.id = ?`).get(Number(r.lastInsertRowid)));
});

app.put('/api/appointments/:id', requireAuth, (req, res) => {
  const a = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Appointment not found' });
  const b = req.body || {};
  const status = b.status !== undefined ? String(b.status) : a.status;
  if (!['scheduled', 'done', 'cancelled', 'no-show'].includes(status)) {
    return res.status(400).json({ error: 'Bad status' });
  }
  db.prepare('UPDATE appointments SET doctor_id = ?, treatment_id = ?, appt_date = ?, appt_time = ?, status = ?, notes = ? WHERE id = ?')
    .run(
      b.doctor_id !== undefined ? (b.doctor_id || null) : a.doctor_id,
      b.treatment_id !== undefined ? (b.treatment_id || null) : a.treatment_id,
      b.appt_date !== undefined ? b.appt_date : a.appt_date,
      b.appt_time !== undefined ? b.appt_time : a.appt_time,
      status,
      b.notes !== undefined ? String(b.notes) : a.notes,
      a.id);
  res.json(db.prepare(`${APPT_SELECT} WHERE a.id = ?`).get(a.id));
});

app.delete('/api/appointments/:id', requireAuth, (req, res) => {
  const a = db.prepare('SELECT id FROM appointments WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Appointment not found' });
  db.prepare('DELETE FROM appointments WHERE id = ?').run(a.id);
  res.json({ ok: true });
});

// Finish an appointment: create the treatment record (visit) and mark it done.
app.post('/api/appointments/:id/complete', requireAuth, (req, res) => {
  const a = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Appointment not found' });
  if (a.status === 'done') return res.status(400).json({ error: 'Appointment is already done' });
  const b = req.body || {};
  const treatmentId = b.treatment_id !== undefined ? (b.treatment_id || null) : a.treatment_id;
  let cost = b.cost;
  if (cost === undefined || cost === null || cost === '') {
    const t = treatmentId ? db.prepare('SELECT price FROM treatments WHERE id = ?').get(treatmentId) : null;
    cost = t ? t.price : 0;
  }
  db.exec('BEGIN');
  let visit;
  try {
    const r = db.prepare('INSERT INTO visits (patient_id, doctor_id, treatment_id, appointment_id, tooth, description, cost, visit_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(a.patient_id, a.doctor_id, treatmentId, a.id, String(b.tooth || ''), String(b.description || ''), round2(cost), a.appt_date);
    visit = db.prepare('SELECT * FROM visits WHERE id = ?').get(Number(r.lastInsertRowid));
    db.prepare("UPDATE appointments SET status = 'done' WHERE id = ?").run(a.id);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  res.status(201).json({ visit, appointment: db.prepare(`${APPT_SELECT} WHERE a.id = ?`).get(a.id) });
});

// ---------- Visits (treatment records) ----------
app.post('/api/visits', requireAuth, (req, res) => {
  const { patient_id, doctor_id = null, treatment_id = null, tooth = '', description = '', cost = 0, visit_date } = req.body || {};
  if (!patient_id) return res.status(400).json({ error: 'Patient is required' });
  const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(patient_id);
  if (!patient) return res.status(400).json({ error: 'Patient not found' });
  const r = db.prepare('INSERT INTO visits (patient_id, doctor_id, treatment_id, tooth, description, cost, visit_date) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(patient_id, doctor_id || null, treatment_id || null, String(tooth), String(description), round2(cost), visit_date || todayStr());
  res.status(201).json(db.prepare('SELECT * FROM visits WHERE id = ?').get(Number(r.lastInsertRowid)));
});

app.delete('/api/visits/:id', requireAuth, (req, res) => {
  const v = db.prepare('SELECT id FROM visits WHERE id = ?').get(req.params.id);
  if (!v) return res.status(404).json({ error: 'Visit not found' });
  db.prepare('DELETE FROM visits WHERE id = ?').run(v.id);
  res.json({ ok: true });
});

// ---------- Payments ----------
app.get('/api/payments', requireAuth, (req, res) => {
  const rows = req.query.patient_id
    ? db.prepare('SELECT * FROM payments WHERE patient_id = ? ORDER BY paid_date DESC, id DESC').all(req.query.patient_id)
    : db.prepare(`SELECT pay.*, p.name AS patient_name FROM payments pay JOIN patients p ON p.id = pay.patient_id ORDER BY pay.paid_date DESC, pay.id DESC LIMIT 100`).all();
  res.json(rows);
});

app.post('/api/payments', requireAuth, (req, res) => {
  const { patient_id, visit_id = null, amount, method = 'cash', paid_date, note = '' } = req.body || {};
  if (!patient_id) return res.status(400).json({ error: 'Patient is required' });
  if (!(Number(amount) > 0)) return res.status(400).json({ error: 'Amount must be more than 0' });
  const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(patient_id);
  if (!patient) return res.status(400).json({ error: 'Patient not found' });
  const r = db.prepare('INSERT INTO payments (patient_id, visit_id, amount, method, paid_date, note) VALUES (?, ?, ?, ?, ?, ?)')
    .run(patient_id, visit_id || null, round2(amount), String(method), paid_date || todayStr(), String(note));
  res.status(201).json(db.prepare('SELECT * FROM payments WHERE id = ?').get(Number(r.lastInsertRowid)));
});

app.delete('/api/payments/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT id FROM payments WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Payment not found' });
  db.prepare('DELETE FROM payments WHERE id = ?').run(p.id);
  res.json({ ok: true });
});

// ---------- Expenses ----------
app.get('/api/expenses', requireAuth, (req, res) => {
  const { month } = req.query;
  const rows = month
    ? db.prepare('SELECT * FROM expenses WHERE substr(expense_date, 1, 7) = ? ORDER BY expense_date DESC, id DESC').all(month)
    : db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC LIMIT 200').all();
  const total = rows.reduce((s, e) => s + Number(e.amount || 0), 0);
  res.json({ expenses: rows, total: round2(total) });
});

app.post('/api/expenses', requireAuth, (req, res) => {
  const { title, category = 'Other', amount, expense_date, note = '' } = req.body || {};
  if (!title || !String(title).trim()) return res.status(400).json({ error: 'Expense title is required' });
  if (!(Number(amount) > 0)) return res.status(400).json({ error: 'Amount must be more than 0' });
  const r = db.prepare('INSERT INTO expenses (title, category, amount, expense_date, note) VALUES (?, ?, ?, ?, ?)')
    .run(String(title).trim(), String(category), round2(amount), expense_date || todayStr(), String(note));
  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(Number(r.lastInsertRowid)));
});

app.delete('/api/expenses/:id', requireAuth, (req, res) => {
  const e = db.prepare('SELECT id FROM expenses WHERE id = ?').get(req.params.id);
  if (!e) return res.status(404).json({ error: 'Expense not found' });
  db.prepare('DELETE FROM expenses WHERE id = ?').run(e.id);
  res.json({ ok: true });
});

// ---------- Reports ----------
app.get('/api/reports', requireAuth, (req, res) => {
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const income = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE paid_date = ?').get(iso).n;
    const visits = db.prepare('SELECT COUNT(*) AS n FROM visits WHERE visit_date = ?').get(iso).n;
    days.push({ date: iso, income: round2(income), visits });
  }
  const topTreatments = db.prepare(`
    SELECT t.name, COUNT(*) AS count, COALESCE(SUM(v.cost), 0) AS total
    FROM visits v JOIN treatments t ON t.id = v.treatment_id
    GROUP BY t.id ORDER BY count DESC LIMIT 8`).all()
    .map((r) => ({ ...r, total: round2(r.total) }));
  const debtors = db.prepare('SELECT id, name, phone FROM patients').all()
    .map(patientRow).filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const month = todayStr().slice(0, 7);
  const incomeMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE substr(paid_date, 1, 7) = ?").get(month).n;
  const billedMonth = db.prepare("SELECT COALESCE(SUM(cost), 0) AS n FROM visits WHERE substr(visit_date, 1, 7) = ?").get(month).n;
  const expensesMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM expenses WHERE substr(expense_date, 1, 7) = ?").get(month).n;
  const expensesByCategory = db.prepare(`
    SELECT category, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
    FROM expenses WHERE substr(expense_date, 1, 7) = ?
    GROUP BY category ORDER BY total DESC`).all(month)
    .map((r) => ({ ...r, total: round2(r.total) }));
  res.json({
    days,
    topTreatments,
    debtors,
    expensesByCategory,
    month: {
      income: round2(incomeMonth),
      billed: round2(billedMonth),
      expenses: round2(expensesMonth),
      profit: round2(incomeMonth - expensesMonth),
    },
  });
});

// ---------- Excel report ----------
// A well-formatted .xlsx workbook of the whole system.
// ?currency=AFN&rate=70 converts the amounts for the sheet.
app.get('/api/reports/excel', requireAuth, async (req, res) => {
  try {
    const ExcelJS = require('exceljs');
    const currency = req.query.currency === 'AFN' ? 'AFN' : 'USD';
    const rate = Number(req.query.rate) > 0 ? Number(req.query.rate) : 70;
    const symbol = currency === 'AFN' ? '؋' : '$';
    const conv = (usd) => (currency === 'AFN' ? Math.round((Number(usd) || 0) * rate) : round2(usd));
    const moneyFmt = currency === 'AFN' ? '#,##0' : '#,##0.00';
    const today = todayStr();
    const month = today.slice(0, 7);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Dentist Management System';
    wb.created = new Date();

    const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E7C86' } };
    const headerFont = { bold: true, color: { argb: 'FFFFFFFF' } };
    const titleFont = { bold: true, size: 14, color: { argb: 'FF0D2B2E' } };
    function sheet(name, columns) {
      const ws = wb.addWorksheet(name);
      ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width || 16 }));
      ws.getRow(1).eachCell((cell) => { cell.fill = headerFill; cell.font = headerFont; });
      ws.views = [{ state: 'frozen', ySplit: 1 }];
      return ws;
    }
    function moneyCols(ws, keys) {
      for (const k of keys) ws.getColumn(k).numFmt = moneyFmt;
    }

    // Summary
    const sum = wb.addWorksheet('Summary');
    sum.columns = [{ width: 34 }, { width: 22 }];
    sum.addRow(['Dentist Management System — Report']).font = titleFont;
    sum.addRow(['Generated', today]);
    sum.addRow(['Currency', currency === 'AFN' ? `Afghani (؋), rate 1 $ = ${rate} ؋` : 'Dollar ($)']);
    sum.addRow([]);
    const sumSection = (label) => { const r = sum.addRow([label]); r.font = { bold: true, size: 12 }; };
    const incomeMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE substr(paid_date, 1, 7) = ?").get(month).n;
    const billedMonth = db.prepare("SELECT COALESCE(SUM(cost), 0) AS n FROM visits WHERE substr(visit_date, 1, 7) = ?").get(month).n;
    const expensesMonth = db.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM expenses WHERE substr(expense_date, 1, 7) = ?").get(month).n;
    const totalBilled = db.prepare('SELECT COALESCE(SUM(cost), 0) AS n FROM visits').get().n;
    const totalPaid = db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM payments').get().n;
    const totalPatients = db.prepare('SELECT COUNT(*) AS n FROM patients').get().n;
    sumSection(`This month (${month})`);
    sum.addRow(['Income (payments received)', conv(incomeMonth)]);
    sum.addRow(['Billed (treatments done)', conv(billedMonth)]);
    sum.addRow(['Expenses', conv(expensesMonth)]);
    sum.addRow(['Profit (income − expenses)', conv(incomeMonth - expensesMonth)]).font = { bold: true };
    sum.addRow([]);
    sumSection('All time');
    sum.addRow(['Total patients', totalPatients]);
    sum.addRow(['Total billed', conv(totalBilled)]);
    sum.addRow(['Total paid', conv(totalPaid)]);
    sum.addRow(['Still owed by patients', conv(totalBilled - totalPaid)]).font = { bold: true };
    sum.getColumn(2).numFmt = moneyFmt;

    // Patients
    const patients = db.prepare('SELECT * FROM patients ORDER BY name').all().map(patientRow);
    const wsP = sheet('Patients', [
      { header: 'ID', key: 'id', width: 6 }, { header: 'Name', key: 'name', width: 26 },
      { header: 'Phone', key: 'phone', width: 16 }, { header: 'Age', key: 'age', width: 7 },
      { header: 'Gender', key: 'gender', width: 10 }, { header: 'Address', key: 'address', width: 22 },
      { header: `Billed (${symbol})`, key: 'billed', width: 14 }, { header: `Paid (${symbol})`, key: 'paid', width: 14 },
      { header: `Balance (${symbol})`, key: 'balance', width: 14 }, { header: 'Notes', key: 'notes', width: 30 },
    ]);
    for (const p of patients) wsP.addRow({ ...p, billed: conv(p.billed), paid: conv(p.paid), balance: conv(p.balance) });
    moneyCols(wsP, ['billed', 'paid', 'balance']);

    // Appointments
    const appts = db.prepare(`${APPT_SELECT} ORDER BY a.appt_date DESC, a.appt_time`).all();
    const wsA = sheet('Appointments', [
      { header: 'Date', key: 'appt_date', width: 12 }, { header: 'Time', key: 'appt_time', width: 8 },
      { header: 'Patient', key: 'patient_name', width: 24 }, { header: 'Doctor', key: 'doctor_name', width: 20 },
      { header: 'Treatment', key: 'treatment_name', width: 22 }, { header: 'Status', key: 'status', width: 12 },
      { header: 'Notes', key: 'notes', width: 26 },
    ]);
    for (const a of appts) wsA.addRow(a);

    // Treatments done (visits)
    const visits = db.prepare(`
      SELECT v.visit_date, p.name AS patient, d.name AS doctor, t.name AS treatment,
             v.tooth, v.description, v.cost
      FROM visits v JOIN patients p ON p.id = v.patient_id
      LEFT JOIN doctors d ON d.id = v.doctor_id
      LEFT JOIN treatments t ON t.id = v.treatment_id
      ORDER BY v.visit_date DESC`).all();
    const wsV = sheet('Treatments Done', [
      { header: 'Date', key: 'visit_date', width: 12 }, { header: 'Patient', key: 'patient', width: 24 },
      { header: 'Doctor', key: 'doctor', width: 20 }, { header: 'Treatment', key: 'treatment', width: 22 },
      { header: 'Tooth', key: 'tooth', width: 8 }, { header: 'Description', key: 'description', width: 30 },
      { header: `Cost (${symbol})`, key: 'cost', width: 13 },
    ]);
    for (const v of visits) wsV.addRow({ ...v, cost: conv(v.cost) });
    moneyCols(wsV, ['cost']);

    // Payments
    const payments = db.prepare(`
      SELECT pay.paid_date, p.name AS patient, pay.amount, pay.method, pay.note
      FROM payments pay JOIN patients p ON p.id = pay.patient_id
      ORDER BY pay.paid_date DESC`).all();
    const wsPay = sheet('Payments', [
      { header: 'Date', key: 'paid_date', width: 12 }, { header: 'Patient', key: 'patient', width: 24 },
      { header: `Amount (${symbol})`, key: 'amount', width: 14 }, { header: 'Method', key: 'method', width: 12 },
      { header: 'Note', key: 'note', width: 26 },
    ]);
    for (const p of payments) wsPay.addRow({ ...p, amount: conv(p.amount) });
    moneyCols(wsPay, ['amount']);

    // Expenses
    const expenses = db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC').all();
    const wsE = sheet('Expenses', [
      { header: 'Date', key: 'expense_date', width: 12 }, { header: 'Title', key: 'title', width: 30 },
      { header: 'Category', key: 'category', width: 16 }, { header: `Amount (${symbol})`, key: 'amount', width: 14 },
      { header: 'Note', key: 'note', width: 26 },
    ]);
    for (const e of expenses) wsE.addRow({ ...e, amount: conv(e.amount) });
    moneyCols(wsE, ['amount']);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="dental-report-${today}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not create the Excel file' });
  }
});

// ---------- Cloud Sync (only with the cloudSync license feature) ----------
const fs = require('fs');
const path = require('path');
const SYNC_CONFIG_FILE = path.join(db.DATA_DIR, 'sync-config.json');
function readSyncConfig() {
  try { return { cloudUrl: '', syncKey: '', lastPush: null, lastPull: null, ...JSON.parse(fs.readFileSync(SYNC_CONFIG_FILE, 'utf8')) }; }
  catch (_) { return { cloudUrl: '', syncKey: '', lastPush: null, lastPull: null }; }
}
function saveSyncConfig(cfg) {
  fs.mkdirSync(db.DATA_DIR, { recursive: true });
  fs.writeFileSync(SYNC_CONFIG_FILE, JSON.stringify(cfg, null, 2));
}
function requireSyncFeature(req, res, next) {
  if (!hasFeature(req, 'cloudSync')) {
    return res.status(403).json({ error: 'Cloud Sync is not included in your license', featureRequired: 'cloudSync' });
  }
  next();
}
const SYNC_TABLES = ['doctors', 'patients', 'treatments', 'appointments', 'visits', 'payments', 'expenses'];
function dumpTables() {
  const tables = {};
  for (const t of SYNC_TABLES) tables[t] = db.prepare(`SELECT * FROM ${t}`).all();
  return tables;
}
function restoreTables(tables) {
  db.exec('BEGIN');
  try {
    for (const t of ['payments', 'visits', 'appointments', 'expenses', 'patients', 'treatments', 'doctors']) {
      db.prepare(`DELETE FROM ${t}`).run();
    }
    for (const t of ['doctors', 'patients', 'treatments', 'appointments', 'visits', 'payments', 'expenses']) {
      for (const row of tables[t] || []) {
        const cols = Object.keys(row);
        db.prepare(`INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
          .run(...cols.map((c) => row[c]));
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

app.get('/api/sync/config', requireAuth, requireSyncFeature, (req, res) => {
  const cfg = readSyncConfig();
  res.json({ cloudUrl: cfg.cloudUrl, syncKey: cfg.syncKey, lastPush: cfg.lastPush, lastPull: cfg.lastPull });
});

app.put('/api/sync/config', requireAuth, requireSyncFeature, (req, res) => {
  const cfg = readSyncConfig();
  cfg.cloudUrl = String((req.body || {}).cloudUrl || '').replace(/\/+$/, '');
  cfg.syncKey = String((req.body || {}).syncKey || '');
  saveSyncConfig(cfg);
  res.json({ ok: true });
});

app.post('/api/sync/push', requireAuth, requireSyncFeature, async (req, res) => {
  const cfg = readSyncConfig();
  if (!cfg.cloudUrl || !cfg.syncKey) return res.status(400).json({ error: 'Set the cloud server address and sync key first' });
  try {
    const payload = { app: 'dentist-management', version: 1, exportedAt: new Date().toISOString(), tables: dumpTables() };
    const r = await fetch(`${cfg.cloudUrl}/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hwid: license.getHardwareId(), syncKey: cfg.syncKey, data: payload }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: data.error || `Cloud server answered ${r.status}` });
    cfg.lastPush = new Date().toISOString();
    saveSyncConfig(cfg);
    res.json({ ok: true, savedAt: data.savedAt, lastPush: cfg.lastPush });
  } catch (e) {
    res.status(502).json({ error: 'Cannot reach the cloud server. Check the address and your internet.' });
  }
});

app.post('/api/sync/pull', requireAuth, requireSyncFeature, async (req, res) => {
  const cfg = readSyncConfig();
  if (!cfg.cloudUrl || !cfg.syncKey) return res.status(400).json({ error: 'Set the cloud server address and sync key first' });
  try {
    const url = `${cfg.cloudUrl}/sync/pull?hwid=${encodeURIComponent(license.getHardwareId())}&syncKey=${encodeURIComponent(cfg.syncKey)}`;
    const r = await fetch(url);
    const data = await r.json().catch(() => ({}));
    if (r.status === 404) return res.status(404).json({ error: 'No backup found in the cloud for this PC yet' });
    if (!r.ok) return res.status(502).json({ error: data.error || `Cloud server answered ${r.status}` });
    if (!data.data || !data.data.tables) return res.status(502).json({ error: 'The cloud backup looks damaged' });
    restoreTables(data.data.tables);
    cfg.lastPull = new Date().toISOString();
    saveSyncConfig(cfg);
    res.json({ ok: true, cloudUpdatedAt: data.updatedAt, lastPull: cfg.lastPull });
  } catch (e) {
    if (e.message && e.message.includes('SQLITE')) return res.status(500).json({ error: 'Restore failed, your data was not changed' });
    res.status(502).json({ error: 'Cannot reach the cloud server. Check the address and your internet.' });
  }
});

// ---------- Backup ----------
// Download the whole database as one file (after a WAL checkpoint,
// so the file contains everything).
app.get('/api/backup', requireAuth, (req, res) => {
  try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch (_) { /* ignore */ }
  res.download(db.DB_PATH, 'dental-backup.db');
});

// ---------- Serve the built frontend (used by the Electron app) ----------
// In development the frontend runs on Vite (port 5173) and this does
// nothing. After `npm run build`, the same server also serves the app
// itself, which is how the desktop (.exe) version works.
const DIST_DIR = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// ---------- Start ----------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

function start(port = PORT) {
  return app.listen(port, '0.0.0.0', () => {
    console.log(`Dentist backend running at http://localhost:${port}`);
  });
}

if (require.main === module) start();

module.exports = { start, app };
