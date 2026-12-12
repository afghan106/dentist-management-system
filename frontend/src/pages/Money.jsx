import React, { useEffect, useState } from 'react';
import { api } from '../http';
import { useSettings } from '../settings';
import { ErrorBox, ExcelButton } from '../components';
import { PaymentFormModal } from './Patients';
import { categoryLabel } from './Expenses';

export function PaymentsPage({ go }) {
  const { t, money } = useSettings();
  const [rows, setRows] = useState([]);
  const [patients, setPatients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [payments, pats] = await Promise.all([api.get('/api/payments'), api.get('/api/patients')]);
      setRows(payments);
      setPatients(pats);
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  const del = async (pay) => {
    if (!window.confirm(t('confirmDeleteRecord'))) return;
    try { await api.del(`/api/payments/${pay.id}`); load(); }
    catch (e) { setError(e.message); }
  };

  const total = rows.reduce((s, p) => s + Number(p.amount || 0), 0);
  const methodLabel = (m) => (m === 'cash' ? t('methodCash') : m === 'card' ? t('methodCard') : t('methodTransfer'));

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <h4 className="mb-0 me-auto">💰 {t('payments')} <span className="text-muted fs-6">— {t('recentTotal')} {money(total)}</span></h4>
        <button className="btn btn-dental" onClick={() => setShowForm(true)}>+ {t('recordPayment')}</button>
      </div>
      <ErrorBox error={error} />
      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead><tr><th>{t('colDate')}</th><th>{t('colPatient')}</th><th>{t('amountLabel')}</th><th>{t('colMethod')}</th><th>{t('colNote')}</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.paid_date}</td>
                  <td><button className="btn btn-link p-0 text-decoration-none" onClick={() => go({ name: 'patient', id: p.patient_id })}>{p.patient_name}</button></td>
                  <td className="balance-clear">{money(p.amount)}</td>
                  <td>{methodLabel(p.method)}</td>
                  <td>{p.note || '—'}</td>
                  <td className="text-end"><button className="btn btn-sm btn-outline-danger" onClick={() => del(p)}>✕</button></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">{t('noPaymentsYet')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showForm && <PaymentFormModal patients={patients} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

export function ReportsPage({ go }) {
  const { t, money } = useSettings();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try { setData(await api.get('/api/reports')); }
      catch (e) { setError(e.message); }
    })();
  }, []);

  if (!data) return <div>{error ? <ErrorBox error={error} /> : t('loading')}</div>;
  const maxIncome = Math.max(1, ...data.days.map((d) => d.income));

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <h4 className="mb-0 me-auto">📈 {t('reports')}</h4>
        <ExcelButton />
      </div>
      <ErrorBox error={error} />
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3">
          <div className="card stat-card p-3">
            <div className="stat-label">{t('incomeMonthLabel')}</div>
            <div className="stat-value">{money(data.month.income)}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card stat-card p-3">
            <div className="stat-label">{t('billedMonth')}</div>
            <div className="stat-value">{money(data.month.billed)}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card stat-card p-3">
            <div className="stat-label">{t('monthExpenses')}</div>
            <div className="stat-value">{money(data.month.expenses)}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card stat-card p-3">
            <div className="stat-label">{t('monthProfit')}</div>
            <div className="stat-value">{money(data.month.profit)}</div>
          </div>
        </div>
      </div>

      <div className="card p-3 mb-3">
        <h6 className="mb-3">{t('income14')}</h6>
        {data.days.map((d) => (
          <div key={d.date} className="d-flex align-items-center gap-2 mb-2">
            <span className="text-muted small" style={{ width: 92 }}>{d.date}</span>
            <div className="bar-track flex-grow-1"><div className="bar-fill" style={{ width: `${(d.income / maxIncome) * 100}%` }}></div></div>
            <span style={{ width: 130 }} className="text-end">{money(d.income)} <span className="text-muted small">({d.visits} {t('visitsWord')})</span></span>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card p-3 mb-3">
            <h6 className="mb-3">{t('byCategory')}</h6>
            <table className="table table-sm mb-0">
              <thead><tr><th>{t('expCategory')}</th><th>{t('colTimes')}</th><th>{t('colTotal')}</th></tr></thead>
              <tbody>
                {(data.expensesByCategory || []).map((c) => (
                  <tr key={c.category}><td>{categoryLabel(t, c.category)}</td><td>{c.count}</td><td>{money(c.total)}</td></tr>
                ))}
                {(!data.expensesByCategory || data.expensesByCategory.length === 0) && <tr><td colSpan="3" className="text-muted text-center">{t('expNone')}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card p-3">
            <h6 className="mb-3">{t('topTreatments')}</h6>
            <table className="table table-sm mb-0">
              <thead><tr><th>{t('colTreatment')}</th><th>{t('colTimes')}</th><th>{t('colTotal')}</th></tr></thead>
              <tbody>
                {data.topTreatments.map((tr) => (
                  <tr key={tr.name}><td>{tr.name}</td><td>{tr.count}</td><td>{money(tr.total)}</td></tr>
                ))}
                {data.topTreatments.length === 0 && <tr><td colSpan="3" className="text-muted text-center">{t('noTreatmentsYet')}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card p-3">
            <h6 className="mb-3">{t('allDebtors')}</h6>
            <table className="table table-sm mb-0">
              <thead><tr><th>{t('colPatient')}</th><th>{t('colPhone')}</th><th>{t('colBalance')}</th></tr></thead>
              <tbody>
                {data.debtors.map((p) => (
                  <tr key={p.id}>
                    <td><button className="btn btn-link p-0 text-decoration-none" onClick={() => go({ name: 'patient', id: p.id })}>{p.name}</button></td>
                    <td>{p.phone || '—'}</td>
                    <td className="balance-due">{money(p.balance)}</td>
                  </tr>
                ))}
                {data.debtors.length === 0 && <tr><td colSpan="3" className="text-muted text-center">{t('nobodyOwes')}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
