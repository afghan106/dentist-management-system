import React, { useEffect, useState } from 'react';
import { api, todayISO } from '../http';
import { useSettings } from '../settings';
import { Modal, Field, ErrorBox } from '../components';

export const EXPENSE_CATEGORIES = ['Rent', 'Salary', 'Materials', 'Equipment', 'Utilities', 'Other'];

export function categoryLabel(t, cat) {
  const map = {
    Rent: t('expCatRent'), Salary: t('expCatSalary'), Materials: t('expCatMaterials'),
    Equipment: t('expCatEquipment'), Utilities: t('expCatUtilities'), Other: t('expCatOther'),
  };
  return map[cat] || cat;
}

function ExpenseFormModal({ onClose, onSaved }) {
  const { t, toBase, currencySymbol } = useSettings();
  const [form, setForm] = useState({ title: '', category: 'Rent', amount: '', expense_date: todayISO(), note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api.post('/api/expenses', { ...form, amount: toBase(form.amount) });
      onSaved();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <Modal title={t('expAdd')} onClose={onClose} onSubmit={submit} busy={busy}>
      <ErrorBox error={error} />
      <Field label={t('expTitle')}>
        <input className="form-control" value={form.title} onChange={(e) => set('title', e.target.value)} required placeholder="…" />
      </Field>
      <div className="row">
        <div className="col-6">
          <Field label={t('expCategory')}>
            <select className="form-select" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(t, c)}</option>)}
            </select>
          </Field>
        </div>
        <div className="col-6">
          <Field label={`${t('amountLabel')} (${currencySymbol})`}>
            <input type="number" min="0" step="0.01" className="form-control" value={form.amount} onChange={(e) => set('amount', e.target.value)} required placeholder="0.00" />
          </Field>
        </div>
      </div>
      <div className="row">
        <div className="col-6">
          <Field label={t('dateLabel')}>
            <input type="date" className="form-control" value={form.expense_date} onChange={(e) => set('expense_date', e.target.value)} />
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

export default function ExpensesPage() {
  const { t, money } = useSettings();
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const r = await api.get(`/api/expenses?month=${month}`);
      setRows(r.expenses);
      setTotal(r.total);
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, [month]);

  const del = async (e) => {
    if (!window.confirm(t('confirmDeleteRecord'))) return;
    try { await api.del(`/api/expenses/${e.id}`); load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h4 className="mb-0 me-auto">💸 {t('expenses')} <span className="text-muted fs-6">— {t('expTotal')}: {money(total)}</span></h4>
        <input type="month" className="form-control" style={{ width: 180 }} value={month} onChange={(e) => setMonth(e.target.value)} />
        <button className="btn btn-dental" onClick={() => setShowForm(true)}>+ {t('expAdd')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colDate')}</th><th>{t('expTitle')}</th><th>{t('expCategory')}</th><th>{t('amountLabel')}</th><th>{t('colNote')}</th><th></th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>{e.expense_date}</td>
                  <td><b>{e.title}</b></td>
                  <td>{categoryLabel(t, e.category)}</td>
                  <td className="balance-due">{money(e.amount)}</td>
                  <td>{e.note || '—'}</td>
                  <td className="text-end"><button className="btn btn-sm btn-outline-danger" onClick={() => del(e)}>✕</button></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">{t('expNone')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showForm && <ExpenseFormModal onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}
