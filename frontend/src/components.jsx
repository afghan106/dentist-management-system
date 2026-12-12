import React from 'react';
import { useSettings } from './settings';

export function Modal({ title, onClose, children, onSubmit, submitLabel, busy }) {
  const { t } = useSettings();
  return (
    <>
      <div className="modal-backdrop show modal-backdrop-soft" onClick={onClose}></div>
      <div className="modal show d-block" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" onClick={onClose} aria-label="Close"></button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
              <div className="modal-body">{children}</div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={onClose}>{t('cancelBtn')}</button>
                <button type="submit" className="btn btn-dental" disabled={busy}>{busy ? t('saving') : (submitLabel || t('save'))}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

export function Field({ label, children }) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  const { t } = useSettings();
  const map = {
    scheduled: 'bg-primary',
    done: 'bg-success',
    cancelled: 'bg-secondary',
    'no-show': 'bg-danger',
  };
  const label = {
    scheduled: t('stScheduled'),
    done: t('stDone'),
    cancelled: t('stCancelled'),
    'no-show': t('stNoShow'),
  }[status] || status;
  return <span className={`badge ${map[status] || 'bg-secondary'}`}>{label}</span>;
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="alert alert-danger py-2">{error}</div>;
}

// Downloads the formatted Excel report from the backend, in the
// currency the user is currently viewing.
export function ExcelButton({ className = 'btn btn-success' }) {
  const { t, settings } = useSettings();
  const [busy, setBusy] = React.useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const { getToken } = await import('./http');
      const rate = Number(settings.rate) > 0 ? Number(settings.rate) : 70;
      const res = await fetch(
        `http://${window.location.hostname}:4848/api/reports/excel?currency=${settings.currency}&rate=${rate}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      if (!res.ok) throw new Error('Excel failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dental-report.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (_) { /* the button just resets */ }
    setBusy(false);
  };
  return <button className={className} onClick={download} disabled={busy}>{t('excelBtn')}</button>;
}
