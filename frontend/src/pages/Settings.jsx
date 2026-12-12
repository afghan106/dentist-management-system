import React, { useEffect, useState } from 'react';
import { api, getToken } from '../http';
import { useSettings } from '../settings';
import { ErrorBox } from '../components';

function LicenseSection() {
  const { t } = useSettings();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    fetch(`http://${window.location.hostname}:4848/api/license/status`)
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  }, []);

  if (!status || !status.license) return null;
  const lic = status.license;
  const planLabel = {
    lifetime: t('planLifetime'), trial: t('planTrial'),
    monthly: t('planMonthly'), yearly: t('planYearly'),
  }[lic.plan] || lic.plan;
  const hasSync = Array.isArray(lic.features) && lic.features.includes('cloudSync');

  const remove = async () => {
    if (!window.confirm(`${t('licRemove')}?`)) return;
    try { await api.post('/api/license/remove'); window.location.reload(); }
    catch (_) { /* ignore */ }
  };

  return (
    <div className="card p-3 mb-3">
      <h6>🔑 {t('licTitle')}</h6>
      <div>{t('licCustomer')}: <b>{lic.name}</b></div>
      <div>{t('licPlan')}: <b>{planLabel}</b></div>
      <div>{t('licExpires')}: <b>{lic.expires || t('licNever')}</b></div>
      <div>{t('licFeatures')}: {t('licCloudSync')} — <b>{hasSync ? t('licIncluded') : t('licNotIncluded')}</b></div>
      <div className="text-muted small mt-1">{status.hwid}</div>
      <div className="mt-2">
        <button className="btn btn-outline-danger btn-sm" onClick={remove}>{t('licRemove')}</button>
      </div>
    </div>
  );
}

function SyncSection() {
  const { t } = useSettings();
  const [lic, setLic] = useState(null);
  const [cfg, setCfg] = useState({ cloudUrl: '', syncKey: '', lastPush: null, lastPull: null });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const hasSync = lic && Array.isArray(lic.features) && lic.features.includes('cloudSync');

  useEffect(() => {
    fetch(`http://${window.location.hostname}:4848/api/license/status`)
      .then((r) => r.json())
      .then((s) => setLic(s.license))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hasSync) return;
    api.get('/api/sync/config').then(setCfg).catch(() => {});
  }, [hasSync]);

  const run = async (fn) => {
    setBusy(true); setError(''); setMsg('');
    try { await fn(); setMsg(t('syncDone')); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };
  const save = () => run(async () => {
    await api.put('/api/sync/config', { cloudUrl: cfg.cloudUrl, syncKey: cfg.syncKey });
  });
  const push = () => run(async () => {
    await api.put('/api/sync/config', { cloudUrl: cfg.cloudUrl, syncKey: cfg.syncKey });
    const r = await api.post('/api/sync/push');
    setCfg((c) => ({ ...c, lastPush: r.lastPush }));
  });
  const pull = () => {
    if (!window.confirm(t('syncPullWarn'))) return;
    run(async () => {
      await api.put('/api/sync/config', { cloudUrl: cfg.cloudUrl, syncKey: cfg.syncKey });
      const r = await api.post('/api/sync/pull');
      setCfg((c) => ({ ...c, lastPull: r.lastPull }));
    });
  };
  const fmtTime = (v) => (v ? String(v).replace('T', ' ').slice(0, 16) : t('syncNeverSynced'));

  return (
    <div className="card p-3">
      <h6>☁️ {t('syncTitle')}</h6>
      {!hasSync ? (
        <p className="text-muted small mb-0">🔒 {t('syncLocked')}</p>
      ) : (
        <>
          <ErrorBox error={error} />
          {msg && <div className="alert alert-success py-2">{msg}</div>}
          <label className="form-label">{t('syncUrl')}</label>
          <input className="form-control mb-2" value={cfg.cloudUrl} placeholder="http://123.45.67.89:5959"
            onChange={(e) => setCfg({ ...cfg, cloudUrl: e.target.value })} />
          <label className="form-label">{t('syncKey')}</label>
          <input className="form-control" value={cfg.syncKey} placeholder="••••••••"
            onChange={(e) => setCfg({ ...cfg, syncKey: e.target.value })} />
          <div className="form-text mb-3">{t('syncKeyHint')}</div>
          <div className="d-flex gap-2 flex-wrap">
            <button className="btn btn-outline-primary" onClick={save} disabled={busy}>{t('syncSave')}</button>
            <button className="btn btn-dental" onClick={push} disabled={busy}>{t('syncPush')}</button>
            <button className="btn btn-outline-secondary" onClick={pull} disabled={busy}>{t('syncPull')}</button>
          </div>
          <div className="text-muted small mt-3">
            {t('syncLastPush')}: {fmtTime(cfg.lastPush)} · {t('syncLastPull')}: {fmtTime(cfg.lastPull)}
          </div>
        </>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { settings, update, t } = useSettings();
  const [error, setError] = useState('');

  const downloadBackup = async () => {
    setError('');
    try {
      const res = await fetch(`http://${window.location.hostname}:4848/api/backup`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error('Backup failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dental-backup.db';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e.message); }
  };

  return (
    <div>
      <h4 className="mb-3">⚙️ {t('settingsTitle')}</h4>
      <ErrorBox error={error} />
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card p-3 mb-3">
            <h6>{t('themeLabel')}</h6>
            <div className="btn-group w-100">
              <button className={`btn ${settings.theme === 'light' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ theme: 'light' })}>{t('lightTheme')}</button>
              <button className={`btn ${settings.theme === 'dark' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ theme: 'dark' })}>{t('darkTheme')}</button>
            </div>
          </div>
          <div className="card p-3 mb-3">
            <h6>{t('languageLabel')}</h6>
            <div className="btn-group w-100">
              <button className={`btn ${settings.lang === 'en' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ lang: 'en' })}>English</button>
              <button className={`btn ${settings.lang === 'ps' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ lang: 'ps' })}>پښتو</button>
            </div>
          </div>
          <div className="card p-3">
            <h6>{t('clinicNameLabel')}</h6>
            <input className="form-control" value={settings.clinicName}
              onChange={(e) => update({ clinicName: e.target.value })} placeholder="Dental Clinic" />
          </div>
        </div>
        <div className="col-lg-6">
          <LicenseSection />
          <div className="card p-3 mb-3">
            <h6>{t('currencyLabel')}</h6>
            <div className="btn-group w-100 mb-3">
              <button className={`btn ${settings.currency === 'USD' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ currency: 'USD' })}>{t('dollarOpt')}</button>
              <button className={`btn ${settings.currency === 'AFN' ? 'btn-dental' : 'btn-outline-secondary'}`}
                onClick={() => update({ currency: 'AFN' })}>{t('afghaniOpt')}</button>
            </div>
            <label className="form-label">{t('rateLabel')} (1 $ = … ؋)</label>
            <input type="number" min="1" step="0.5" className="form-control" value={settings.rate}
              onChange={(e) => update({ rate: e.target.value })} />
            <div className="form-text">{t('rateHint')}</div>
          </div>
          <div className="card p-3 mb-3">
            <h6>{t('backupLabel')}</h6>
            <p className="text-muted small">{t('backupHint')}</p>
            <button className="btn btn-dental" onClick={downloadBackup}>{t('backupBtn')}</button>
          </div>
          <SyncSection />
        </div>
      </div>
    </div>
  );
}
