import React, { useEffect, useState } from 'react';
import { api, todayISO } from '../http';
import { useSettings } from '../settings';
import { Modal, Field, StatusBadge, ErrorBox } from '../components';

export function AppointmentFormModal({ patients, doctors, treatments, presetPatientId, onClose, onSaved }) {
  const { t, money } = useSettings();
  const [form, setForm] = useState({
    patient_id: presetPatientId || '',
    doctor_id: '',
    treatment_id: '',
    appt_date: todayISO(),
    appt_time: '09:00',
    notes: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api.post('/api/appointments', {
        patient_id: Number(form.patient_id),
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
        treatment_id: form.treatment_id ? Number(form.treatment_id) : null,
        appt_date: form.appt_date,
        appt_time: form.appt_time,
        notes: form.notes,
      });
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={t('bookAppt')} onClose={onClose} onSubmit={submit} submitLabel={t('book')} busy={busy}>
      <ErrorBox error={error} />
      <Field label={t('colPatient')}>
        <select className="form-select" value={form.patient_id} disabled={!!presetPatientId}
          onChange={(e) => set('patient_id', e.target.value)} required>
          <option value="">{t('choosePatient')}</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{p.name}{p.phone ? ` (${p.phone})` : ''}</option>)}
        </select>
      </Field>
      <div className="row">
        <div className="col-6">
          <Field label={t('colDoctor')}>
            <select className="form-select" value={form.doctor_id} onChange={(e) => set('doctor_id', e.target.value)}>
              <option value="">{t('anyDoctor')}</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="col-6">
          <Field label={t('colTreatment')}>
            <select className="form-select" value={form.treatment_id} onChange={(e) => set('treatment_id', e.target.value)}>
              <option value="">{t('notDecided')}</option>
              {treatments.map((tr) => <option key={tr.id} value={tr.id}>{tr.name} — {money(tr.price)}</option>)}
            </select>
          </Field>
        </div>
      </div>
      <div className="row">
        <div className="col-6">
          <Field label={t('colDate')}>
            <input type="date" className="form-control" value={form.appt_date} onChange={(e) => set('appt_date', e.target.value)} required />
          </Field>
        </div>
        <div className="col-6">
          <Field label={t('colTime')}>
            <input type="time" className="form-control" value={form.appt_time} onChange={(e) => set('appt_time', e.target.value)} required />
          </Field>
        </div>
      </div>
      <Field label={t('apptNotes')}>
        <input className="form-control" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('optional')} />
      </Field>
    </Modal>
  );
}

export function CompleteModal({ appt, onClose, onDone }) {
  const { t, fromBase, toBase, currencySymbol } = useSettings();
  const [form, setForm] = useState({
    tooth: '',
    description: appt.treatment_name || '',
    cost: fromBase(appt.treatment_price ?? 0),
    payment: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await api.post(`/api/appointments/${appt.id}/complete`, {
        tooth: form.tooth,
        description: form.description,
        cost: toBase(form.cost),
      });
      const pay = toBase(form.payment);
      if (pay > 0) {
        await api.post('/api/payments', { patient_id: appt.patient_id, visit_id: r.visit.id, amount: pay });
      }
      onDone();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={`${t('finishVisit')} — ${appt.patient_name}`} onClose={onClose} onSubmit={submit} submitLabel={t('finishSave')} busy={busy}>
      <ErrorBox error={error} />
      <div className="row">
        <div className="col-6">
          <Field label={t('toothLabel')}>
            <input className="form-control" value={form.tooth} onChange={(e) => set('tooth', e.target.value)} placeholder="26" />
          </Field>
        </div>
        <div className="col-6">
          <Field label={`${t('costLabel')} (${currencySymbol})`}>
            <input type="number" min="0" step="0.01" className="form-control" value={form.cost} onChange={(e) => set('cost', e.target.value)} />
          </Field>
        </div>
      </div>
      <Field label={t('whatWasDone')}>
        <input className="form-control" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder={t('treatmentDescPh')} />
      </Field>
      <Field label={`${t('paymentNow')} (${currencySymbol})`}>
        <input type="number" min="0" step="0.01" className="form-control" value={form.payment} onChange={(e) => set('payment', e.target.value)} placeholder={t('paymentNowHint')} />
      </Field>
    </Modal>
  );
}

export default function AppointmentsPage({ go }) {
  const { t } = useSettings();
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ patients: [], doctors: [], treatments: [] });
  const [showForm, setShowForm] = useState(false);
  const [completing, setCompleting] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [appts, patients, doctors, treatments] = await Promise.all([
        api.get(`/api/appointments?date=${date}`),
        api.get('/api/patients'),
        api.get('/api/doctors'),
        api.get('/api/treatments'),
      ]);
      setRows(appts);
      setLookups({ patients, doctors, treatments });
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, [date]);

  const setStatus = async (a, status) => {
    try { await api.put(`/api/appointments/${a.id}`, { status }); load(); }
    catch (e) { setError(e.message); }
  };
  const remove = async (a) => {
    if (!window.confirm(`${t('deleteBtn')} — ${a.patient_name}?`)) return;
    try { await api.del(`/api/appointments/${a.id}`); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h4 className="mb-0 me-auto">📅 {t('appointments')}</h4>
        <input type="date" className="form-control" style={{ width: 190 }} value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="btn btn-outline-secondary" onClick={() => setDate(todayISO())}>{t('today')}</button>
        <button className="btn btn-dental" onClick={() => setShowForm(true)}>+ {t('bookAppt')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colTime')}</th><th>{t('colPatient')}</th><th>{t('colDoctor')}</th><th>{t('colTreatment')}</th><th>{t('colStatus')}</th><th className="text-end">{t('colActions')}</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.appt_time}</td>
                  <td>
                    <button className="btn btn-link p-0 text-decoration-none" onClick={() => go({ name: 'patient', id: a.patient_id })}>{a.patient_name}</button>
                    {a.patient_phone && <div className="text-muted small">{a.patient_phone}</div>}
                  </td>
                  <td>{a.doctor_name || '—'}</td>
                  <td>{a.treatment_name || '—'}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="text-end">
                    {a.status === 'scheduled' && (
                      <>
                        <button className="btn btn-sm btn-success me-1" onClick={() => setCompleting(a)}>{t('finishVisitBtn')}</button>
                        <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => setStatus(a, 'cancelled')}>{t('cancelBtn')}</button>
                        <button className="btn btn-sm btn-outline-warning me-1" onClick={() => setStatus(a, 'no-show')}>{t('noShowBtn')}</button>
                      </>
                    )}
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(a)}>{t('deleteBtn')}</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">{t('noApptsDay')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showForm && (
        <AppointmentFormModal {...lookups} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}
      {completing && (
        <CompleteModal appt={completing} onClose={() => setCompleting(null)} onDone={() => { setCompleting(null); load(); }} />
      )}
    </div>
  );
}
