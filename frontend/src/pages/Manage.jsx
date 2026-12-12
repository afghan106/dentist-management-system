import React, { useEffect, useState } from 'react';
import { api } from '../http';
import { useSettings } from '../settings';
import { Modal, Field, ErrorBox } from '../components';

function DoctorFormModal({ doctor, onClose, onSaved }) {
  const { t } = useSettings();
  const [form, setForm] = useState({
    name: doctor?.name || '',
    specialization: doctor?.specialization || '',
    phone: doctor?.phone || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      if (doctor) await api.put(`/api/doctors/${doctor.id}`, form);
      else await api.post('/api/doctors', form);
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={doctor ? t('editDoctor') : t('addDoctor')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      <Field label={t('colName')}>
        <input className="form-control" value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder={t('doctorNamePh')} />
      </Field>
      <Field label={t('specialization')}>
        <input className="form-control" value={form.specialization} onChange={(e) => set('specialization', e.target.value)} placeholder={t('specPh')} />
      </Field>
      <Field label={t('colPhone')}>
        <input className="form-control" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
      </Field>
    </Modal>
  );
}

export function DoctorsPage() {
  const { t } = useSettings();
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try { setRows(await api.get('/api/doctors?all=1')); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  const toggle = async (d) => {
    try { await api.put(`/api/doctors/${d.id}`, { active: d.active ? 0 : 1 }); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <h4 className="mb-0 me-auto">👨‍⚕️ {t('doctors')}</h4>
        <button className="btn btn-dental" onClick={() => setEditing({})}>+ {t('addDoctor')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colName')}</th><th>{t('specialization')}</th><th>{t('colPhone')}</th><th>{t('colStatus')}</th><th className="text-end">{t('colActions')}</th></tr></thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id} className={d.active ? '' : 'text-muted'}>
                  <td><b>{d.name}</b></td>
                  <td>{d.specialization || '—'}</td>
                  <td>{d.phone || '—'}</td>
                  <td>{d.active ? <span className="badge bg-success">{t('active')}</span> : <span className="badge bg-secondary">{t('inactive')}</span>}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(d)}>{t('editBtn')}</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(d)}>{d.active ? t('deactivate') : t('activate')}</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="5" className="text-center text-muted py-4">{t('noDoctors')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <DoctorFormModal doctor={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}

function TreatmentFormModal({ treatment, onClose, onSaved }) {
  const { t, fromBase, toBase, currencySymbol } = useSettings();
  const [form, setForm] = useState({ name: treatment?.name || '', price: treatment ? fromBase(treatment.price) : '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const body = { name: form.name, price: toBase(form.price) };
      if (treatment) await api.put(`/api/treatments/${treatment.id}`, body);
      else await api.post('/api/treatments', body);
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={treatment ? t('editTreatment') : t('addTreatmentBtn')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      <Field label={t('treatmentName')}>
        <input className="form-control" value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder={t('treatmentNamePh')} />
      </Field>
      <Field label={`${t('priceLabel')} (${currencySymbol})`}>
        <input type="number" min="0" step="0.01" className="form-control" value={form.price} onChange={(e) => set('price', e.target.value)} required />
      </Field>
    </Modal>
  );
}

export function TreatmentsPage() {
  const { t, money } = useSettings();
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try { setRows(await api.get('/api/treatments?all=1')); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  const toggle = async (tr) => {
    try { await api.put(`/api/treatments/${tr.id}`, { active: tr.active ? 0 : 1 }); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <h4 className="mb-0 me-auto">🦷 {t('treatmentsPrices')}</h4>
        <button className="btn btn-dental" onClick={() => setEditing({})}>+ {t('addTreatmentBtn')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colTreatment')}</th><th>{t('colPrice')}</th><th>{t('colStatus')}</th><th className="text-end">{t('colActions')}</th></tr></thead>
            <tbody>
              {rows.map((tr) => (
                <tr key={tr.id} className={tr.active ? '' : 'text-muted'}>
                  <td><b>{tr.name}</b></td>
                  <td>{money(tr.price)}</td>
                  <td>{tr.active ? <span className="badge bg-success">{t('active')}</span> : <span className="badge bg-secondary">{t('inactive')}</span>}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(tr)}>{t('editBtn')}</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(tr)}>{tr.active ? t('deactivate') : t('activate')}</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="4" className="text-center text-muted py-4">{t('noTreatmentsYet')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <TreatmentFormModal treatment={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}
