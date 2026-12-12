import React, { useEffect, useState } from 'react';
import { api } from '../http';
import { useSettings } from '../settings';
import { StatusBadge, ErrorBox, ExcelButton } from '../components';
import { CompleteModal } from './Appointments';

export default function DashboardPage({ go }) {
  const { t, money } = useSettings();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(null);

  const load = async () => {
    try { setData(await api.get('/api/dashboard')); }
    catch (e) { setError(e.message); }
  };
  useEffect(() => { load(); }, []);

  if (!data) return <div>{error ? <ErrorBox error={error} /> : t('loading')}</div>;
  const s = data.stats;

  const stat = (icon, label, value) => (
    <div className="col-6 col-lg">
      <div className="card stat-card p-3 h-100">
        <div className="stat-label">{icon} {label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="d-flex align-items-center mb-3">
        <h4 className="mb-0 me-auto">📊 {t('dashboard')} <span className="text-muted fs-6">— {data.today}</span></h4>
        <ExcelButton />
      </div>
      <ErrorBox error={error} />
      <div className="row g-3 mb-3">
        {stat('🧑‍🤝‍🧑', t('statPatients'), s.totalPatients)}
        {stat('📅', t('statApptsToday'), s.appointmentsToday)}
        {stat('💵', t('statIncomeToday'), money(s.incomeToday))}
        {stat('🗓️', t('statIncomeMonth'), money(s.incomeMonth))}
        {stat('⏳', t('statOwed'), money(s.outstanding))}
        {stat('💸', t('expensesMonth'), money(s.expensesMonth))}
        {stat('📈', t('profitMonth'), money(s.profitMonth))}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card p-3 mb-3">
            <h6 className="mb-3">{t('todaysAppointments')}</h6>
            <div className="table-responsive">
              <table className="table table-sm table-hover mb-0 align-middle">
                <thead><tr><th>{t('colTime')}</th><th>{t('colPatient')}</th><th>{t('colDoctor')}</th><th>{t('colTreatment')}</th><th>{t('colStatus')}</th><th></th></tr></thead>
                <tbody>
                  {data.todaysAppointments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.appt_time}</td>
                      <td><button className="btn btn-link p-0 text-decoration-none" onClick={() => go({ name: 'patient', id: a.patient_id })}>{a.patient_name}</button></td>
                      <td>{a.doctor_name || '—'}</td>
                      <td>{a.treatment_name || '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td className="text-end">
                        {a.status === 'scheduled' && <button className="btn btn-sm btn-success" onClick={() => setCompleting(a)}>{t('finish')}</button>}
                      </td>
                    </tr>
                  ))}
                  {data.todaysAppointments.length === 0 && <tr><td colSpan="6" className="text-muted text-center py-3">{t('noApptsToday')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card p-3">
            <h6 className="mb-3">{t('comingUp')}</h6>
            {data.upcoming.map((a) => (
              <div key={a.id} className="d-flex justify-content-between border-bottom py-2">
                <span>{a.appt_date} · {a.appt_time} — <b>{a.patient_name}</b></span>
                <span className="text-muted">{a.treatment_name || ''}</span>
              </div>
            ))}
            {data.upcoming.length === 0 && <div className="text-muted">{t('noUpcoming')}</div>}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card p-3 mb-3">
            <h6 className="mb-3">{t('debtorsTitle')}</h6>
            {data.debtors.map((p) => (
              <div key={p.id} className="d-flex justify-content-between border-bottom py-2">
                <button className="btn btn-link p-0 text-decoration-none" onClick={() => go({ name: 'patient', id: p.id })}>{p.name}</button>
                <span className="balance-due">{money(p.balance)}</span>
              </div>
            ))}
            {data.debtors.length === 0 && <div className="text-muted">{t('nobodyOwes')}</div>}
          </div>
          <div className="card p-3">
            <h6 className="mb-3">{t('recentPayments')}</h6>
            {data.recentPayments.map((p) => (
              <div key={p.id} className="d-flex justify-content-between border-bottom py-2">
                <span>{p.paid_date} — {p.patient_name}</span>
                <span className="balance-clear">{money(p.amount)}</span>
              </div>
            ))}
            {data.recentPayments.length === 0 && <div className="text-muted">{t('noPaymentsYet')}</div>}
          </div>
        </div>
      </div>

      {completing && (
        <CompleteModal appt={completing} onClose={() => setCompleting(null)} onDone={() => { setCompleting(null); load(); }} />
      )}
    </div>
  );
}
