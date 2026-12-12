import React, { useEffect, useState } from 'react';
import { api, todayISO } from '../http';
import { useSettings } from '../settings';
import { Modal, Field, StatusBadge, ErrorBox } from '../components';
import { AppointmentFormModal } from './Appointments';

export function PatientFormModal({ patient, onClose, onSaved }) {
  const { t } = useSettings();
  const [form, setForm] = useState({
    name: patient?.name || '',
    phone: patient?.phone || '',
    age: patient?.age ?? '',
    gender: patient?.gender || '',
    address: patient?.address || '',
    notes: patient?.notes || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const body = { ...form, age: form.age === '' ? null : Number(form.age) };
      if (patient) await api.put(`/api/patients/${patient.id}`, body);
      else await api.post('/api/patients', body);
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={patient ? t('editPatient') : t('addPatient')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      <Field label={t('fullName')}>
        <input className="form-control" value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder={t('patientNamePh')} />
      </Field>
      <div className="row">
        <div className="col-6">
          <Field label={t('colPhone')}>
            <input className="form-control" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="07…" />
          </Field>
        </div>
        <div className="col-3">
          <Field label={t('colAge')}>
            <input type="number" min="0" max="120" className="form-control" value={form.age} onChange={(e) => set('age', e.target.value)} />
          </Field>
        </div>
        <div className="col-3">
          <Field label={t('gender')}>
            <select className="form-select" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="">—</option>
              <option value="Male">{t('male')}</option>
              <option value="Female">{t('female')}</option>
            </select>
          </Field>
        </div>
      </div>
      <Field label={t('address')}>
        <input className="form-control" value={form.address} onChange={(e) => set('address', e.target.value)} />
      </Field>
      <Field label={t('medicalNotes')}>
        <textarea className="form-control" rows="2" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
      </Field>
    </Modal>
  );
}

function VisitFormModal({ patientId, doctors, treatments, onClose, onSaved }) {
  const { t, money, fromBase, toBase, currencySymbol } = useSettings();
  const [form, setForm] = useState({ treatment_id: '', doctor_id: '', tooth: '', description: '', cost: 0, visit_date: todayISO() });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const pickTreatment = (id) => {
    const tr = treatments.find((x) => x.id === Number(id));
    setForm((f) => ({ ...f, treatment_id: id, cost: tr ? fromBase(tr.price) : f.cost, description: tr ? tr.name : f.description }));
  };

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api.post('/api/visits', {
        patient_id: patientId,
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
        treatment_id: form.treatment_id ? Number(form.treatment_id) : null,
        tooth: form.tooth,
        description: form.description,
        cost: toBase(form.cost),
        visit_date: form.visit_date,
      });
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={t('addTreatmentRecord')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      <div className="row">
        <div className="col-6">
          <Field label={t('colTreatment')}>
            <select className="form-select" value={form.treatment_id} onChange={(e) => pickTreatment(e.target.value)}>
              <option value="">{t('choose')}</option>
              {treatments.map((tr) => <option key={tr.id} value={tr.id}>{tr.name} — {money(tr.price)}</option>)}
            </select>
          </Field>
        </div>
        <div className="col-6">
          <Field label={t('colDoctor')}>
            <select className="form-select" value={form.doctor_id} onChange={(e) => set('doctor_id', e.target.value)}>
              <option value="">—</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>
        </div>
      </div>
      <div className="row">
        <div className="col-4">
          <Field label={t('colTooth')}>
            <input className="form-control" value={form.tooth} onChange={(e) => set('tooth', e.target.value)} placeholder="26" />
          </Field>
        </div>
        <div className="col-4">
          <Field label={`${t('costLabel')} (${currencySymbol})`}>
            <input type="number" min="0" step="0.01" className="form-control" value={form.cost} onChange={(e) => set('cost', e.target.value)} />
          </Field>
        </div>
        <div className="col-4">
          <Field label={t('dateLabel')}>
            <input type="date" className="form-control" value={form.visit_date} onChange={(e) => set('visit_date', e.target.value)} />
          </Field>
        </div>
      </div>
      <Field label={t('whatWasDone')}>
        <input className="form-control" value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
    </Modal>
  );
}

export function PaymentFormModal({ patientId, patients, onClose, onSaved }) {
  const { t, money, toBase, currencySymbol } = useSettings();
  const [form, setForm] = useState({ patient_id: patientId || '', amount: '', method: 'cash', paid_date: todayISO(), note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api.post('/api/payments', { ...form, patient_id: Number(form.patient_id), amount: toBase(form.amount) });
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={t('recordPayment')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      {!patientId && (
        <Field label={t('colPatient')}>
          <select className="form-select" value={form.patient_id} onChange={(e) => set('patient_id', e.target.value)} required>
            <option value="">{t('choosePatient')}</option>
            {(patients || []).map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.balance)}</option>)}
          </select>
        </Field>
      )}
      <div className="row">
        <div className="col-6">
          <Field label={`${t('amountLabel')} (${currencySymbol})`}>
            <input type="number" min="0" step="0.01" className="form-control" value={form.amount} onChange={(e) => set('amount', e.target.value)} required placeholder="0.00" />
          </Field>
        </div>
        <div className="col-6">
          <Field label={t('colMethod')}>
            <select className="form-select" value={form.method} onChange={(e) => set('method', e.target.value)}>
              <option value="cash">{t('methodCash')}</option>
              <option value="card">{t('methodCard')}</option>
              <option value="transfer">{t('methodTransfer')}</option>
            </select>
          </Field>
        </div>
      </div>
      <div className="row">
        <div className="col-6">
          <Field label={t('dateLabel')}>
            <input type="date" className="form-control" value={form.paid_date} onChange={(e) => set('paid_date', e.target.value)} />
          </Field>
        </div>
        <div className="col-6">
          <Field label={t('colNote')}>
            <input className="form-control" value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

function StatementModal({ data, onClose }) {
  const { t, money, settings } = useSettings();
  const p = data.patient;
  return (
    <>
      <div className="modal-backdrop show modal-backdrop-soft" onClick={onClose}></div>
      <div className="modal show d-block" tabIndex="-1">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-body">
              <div id="statement-print" className="p-2">
                <div className="text-center mb-3">
                  <div style={{ fontSize: '2rem' }}>🦷</div>
                  <h5 className="mb-0">{settings.clinicName}</h5>
                  <div className="text-muted small">{t('statementTitle')}</div>
                </div>
                <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                  <span><b>{p.name}</b> · {p.phone || ''}</span>
                  <span>{todayISO()}</span>
                </div>
                <table className="table table-sm">
                  <thead><tr><th>{t('colDate')}</th><th>{t('colTreatment')}</th><th>{t('colTooth')}</th><th className="text-end">{t('colCost')}</th></tr></thead>
                  <tbody>
                    {data.visits.map((v) => (
                      <tr key={v.id}><td>{v.visit_date}</td><td>{v.description || v.treatment_name || '—'}</td><td>{v.tooth || '—'}</td><td className="text-end">{money(v.cost)}</td></tr>
                    ))}
                  </tbody>
                </table>
                <table className="table table-sm">
                  <thead><tr><th>{t('colDate')}</th><th>{t('payments')}</th><th className="text-end">{t('amountLabel')}</th></tr></thead>
                  <tbody>
                    {data.payments.map((pay) => (
                      <tr key={pay.id}><td>{pay.paid_date}</td><td>{pay.method}</td><td className="text-end">{money(pay.amount)}</td></tr>
                    ))}
                  </tbody>
                </table>
                <div className="text-end">
                  <div>{t('billedLabel')}: <b>{money(p.billed)}</b></div>
                  <div>{t('paidLabel')}: <b>{money(p.paid)}</b></div>
                  <div className="fs-5">{t('balanceLabel')}: <b>{money(p.balance)}</b></div>
                </div>
              </div>
            </div>
            <div className="modal-footer no-print">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>{t('closeBtn')}</button>
              <button type="button" className="btn btn-dental" onClick={() => window.print()}>🖨 {t('printAction')}</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function PatientsPage({ go }) {
  const { t, money } = useSettings();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = async (query = q) => {
    try { setRows(await api.get(`/api/patients${query ? `?q=${encodeURIComponent(query)}` : ''}`)); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { load(''); }, []);
  useEffect(() => {
    const timer = setTimeout(() => load(), 300);
    return () => clearTimeout(timer);
  }, [q]);

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h4 className="mb-0 me-auto">🧑‍🤝‍🧑 {t('patients')}</h4>
        <input className="form-control" style={{ width: 240 }} placeholder={t('searchPatients')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-dental" onClick={() => setShowForm(true)}>+ {t('addPatient')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colName')}</th><th>{t('colPhone')}</th><th>{t('colAge')}</th><th>{t('colBilled')}</th><th>{t('colPaid')}</th><th>{t('colBalance')}</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="clickable-row" onClick={() => go({ name: 'patient', id: p.id })}>
                  <td><b>{p.name}</b></td>
                  <td>{p.phone || '—'}</td>
                  <td>{p.age ?? '—'}</td>
                  <td>{money(p.billed)}</td>
                  <td>{money(p.paid)}</td>
                  <td>{p.balance > 0 ? <span className="balance-due">{money(p.balance)} {t('owedLabel')}</span> : <span className="balance-clear">{t('clearLabel')}</span>}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">{t('noPatients')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showForm && <PatientFormModal onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(''); }} />}
    </div>
  );
}

export function PatientDetailPage({ id, go }) {
  const { t, money } = useSettings();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // edit | visit | payment | appt | statement
  const [lookups, setLookups] = useState({ doctors: [], treatments: [], patients: [] });

  const load = async () => {
    try {
      const [detail, doctors, treatments, patients] = await Promise.all([
        api.get(`/api/patients/${id}`),
        api.get('/api/doctors'),
        api.get('/api/treatments'),
        api.get('/api/patients'),
      ]);
      setData(detail);
      setLookups({ doctors, treatments, patients });
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, [id]);

  if (!data) return <div>{error ? <ErrorBox error={error} /> : t('loading')}</div>;
  const p = data.patient;

  const del = async (kind, itemId) => {
    if (!window.confirm(t('confirmDeleteRecord'))) return;
    try { await api.del(`/api/${kind}/${itemId}`); load(); }
    catch (e) { setError(e.message); }
  };
  const deletePatient = async () => {
    if (!window.confirm(`${t('deletePatientBtn')} — ${p.name}?`)) return;
    try { await api.del(`/api/patients/${p.id}`); go({ name: 'patients' }); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <button className="btn btn-link p-0 mb-2 text-decoration-none" onClick={() => go({ name: 'patients' })}>← {t('allPatients')}</button>
      <ErrorBox error={error} />
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card p-3 mb-3">
            <h5 className="mb-1">{p.name}</h5>
            <div className="text-muted small mb-3">#{p.id} · {t('sinceLabel')} {String(p.created_at).slice(0, 10)}</div>
            <div>📞 {p.phone || '—'}</div>
            <div>🎂 {t('colAge')}: {p.age ?? '—'} {p.gender ? `· ${p.gender === 'Male' ? t('male') : t('female')}` : ''}</div>
            <div>📍 {p.address || '—'}</div>
            {p.notes && <div className="mt-2"><b>{t('medicalNotes')}:</b><br />{p.notes}</div>}
            <div className="d-flex gap-2 mt-3 flex-wrap">
              <button className="btn btn-sm btn-outline-primary" onClick={() => setModal('edit')}>{t('editBtn')}</button>
              <button className="btn btn-sm btn-outline-danger" onClick={deletePatient}>{t('deletePatientBtn')}</button>
            </div>
          </div>
          <div className="card stat-card p-3 mb-3">
            <div className="stat-label">{t('billedLabel')}</div>
            <div className="stat-value">{money(p.billed)}</div>
            <div className="stat-label mt-2">{t('paidLabel')}</div>
            <div className="stat-value">{money(p.paid)}</div>
            <div className="stat-label mt-2">{t('balanceLabel')}</div>
            <div className="stat-value">{p.balance > 0 ? <span className="balance-due">{money(p.balance)}</span> : <span className="balance-clear">{t('clearCheck')}</span>}</div>
          </div>
          <div className="d-grid gap-2">
            <button className="btn btn-dental" onClick={() => setModal('visit')}>{t('addTreatmentBtn')}</button>
            <button className="btn btn-success" onClick={() => setModal('payment')}>{t('recordPaymentBtn')}</button>
            <button className="btn btn-outline-primary" onClick={() => setModal('appt')}>{t('bookApptBtn')}</button>
            <button className="btn btn-outline-secondary" onClick={() => setModal('statement')}>{t('printBtn')}</button>
          </div>
        </div>
        <div className="col-lg-8">
          <div className="card p-3 mb-3">
            <h6>{t('treatmentHistory')}</h6>
            <div className="table-responsive">
              <table className="table table-sm mb-0 align-middle">
                <thead><tr><th>{t('colDate')}</th><th>{t('colTreatment')}</th><th>{t('colTooth')}</th><th>{t('colDoctor')}</th><th>{t('colCost')}</th><th></th></tr></thead>
                <tbody>
                  {data.visits.map((v) => (
                    <tr key={v.id}>
                      <td>{v.visit_date}</td>
                      <td>{v.description || v.treatment_name || '—'}</td>
                      <td>{v.tooth || '—'}</td>
                      <td>{v.doctor_name || '—'}</td>
                      <td>{money(v.cost)}</td>
                      <td className="text-end"><button className="btn btn-sm btn-outline-danger" onClick={() => del('visits', v.id)}>✕</button></td>
                    </tr>
                  ))}
                  {data.visits.length === 0 && <tr><td colSpan="6" className="text-muted text-center py-2">{t('noTreatmentsYet')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card p-3 mb-3">
            <h6>{t('payments')}</h6>
            <div className="table-responsive">
              <table className="table table-sm mb-0 align-middle">
                <thead><tr><th>{t('colDate')}</th><th>{t('amountLabel')}</th><th>{t('colMethod')}</th><th>{t('colNote')}</th><th></th></tr></thead>
                <tbody>
                  {data.payments.map((pay) => (
                    <tr key={pay.id}>
                      <td>{pay.paid_date}</td>
                      <td className="balance-clear">{money(pay.amount)}</td>
                      <td>{pay.method === 'cash' ? t('methodCash') : pay.method === 'card' ? t('methodCard') : t('methodTransfer')}</td>
                      <td>{pay.note || '—'}</td>
                      <td className="text-end"><button className="btn btn-sm btn-outline-danger" onClick={() => del('payments', pay.id)}>✕</button></td>
                    </tr>
                  ))}
                  {data.payments.length === 0 && <tr><td colSpan="5" className="text-muted text-center py-2">{t('noPaymentsYet')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card p-3">
            <h6>{t('appointmentsTitle')}</h6>
            <div className="table-responsive">
              <table className="table table-sm mb-0 align-middle">
                <thead><tr><th>{t('colDate')}</th><th>{t('colTime')}</th><th>{t('colDoctor')}</th><th>{t('colTreatment')}</th><th>{t('colStatus')}</th></tr></thead>
                <tbody>
                  {data.appointments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.appt_date}</td>
                      <td>{a.appt_time}</td>
                      <td>{a.doctor_name || '—'}</td>
                      <td>{a.treatment_name || '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                  {data.appointments.length === 0 && <tr><td colSpan="5" className="text-muted text-center py-2">{t('noApptsToday')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {modal === 'edit' && <PatientFormModal patient={p} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal === 'visit' && <VisitFormModal patientId={p.id} doctors={lookups.doctors} treatments={lookups.treatments} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal === 'payment' && <PaymentFormModal patientId={p.id} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal === 'appt' && <AppointmentFormModal patients={lookups.patients} doctors={lookups.doctors} treatments={lookups.treatments} presetPatientId={p.id} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal === 'statement' && <StatementModal data={data} onClose={() => setModal(null)} />}
    </div>
  );
}
