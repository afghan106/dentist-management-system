// ============================================================
//  Dentist Management System - Cloud Sync server.
//  A tiny server (no packages needed, only Node.js) that keeps
//  ONE cloud backup per clinic PC, protected by a sync key.
//
//  Run it on any PC/server with internet:
//      node cloud-server.js
//  Port: 5959 (change with the PORT env var).
//  Then in the app: Settings → Cloud Sync → server address =
//  http://<this-server-IP>:5959 and choose a sync key.
// ============================================================
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 5959;
const STORE_FILE = path.join(__dirname, 'cloud-data.json');

function readStore() {
  try { return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')); }
  catch (_) { return {}; }
}
function saveStore(store) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}
const keyHash = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('Dentist Cloud Sync server is running.');
  }

  if (req.method === 'POST' && url.pathname === '/sync/push') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      try {
        const { hwid, syncKey, data } = JSON.parse(body || '{}');
        if (!hwid || !syncKey || !data) return send(res, 400, { error: 'hwid, syncKey and data are required' });
        const store = readStore();
        const existing = store[hwid];
        if (existing && existing.keyHash !== keyHash(syncKey)) {
          return send(res, 403, { error: 'Wrong sync key for this PC' });
        }
        store[hwid] = { keyHash: keyHash(syncKey), data, updatedAt: new Date().toISOString() };
        saveStore(store);
        return send(res, 200, { ok: true, savedAt: store[hwid].updatedAt });
      } catch (e) {
        return send(res, 400, { error: 'Bad request' });
      }
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/sync/pull') {
    const hwid = url.searchParams.get('hwid');
    const syncKey = url.searchParams.get('syncKey');
    const store = readStore();
    const entry = hwid ? store[hwid] : null;
    if (!entry) return send(res, 404, { error: 'No backup for this PC' });
    if (entry.keyHash !== keyHash(syncKey || '')) return send(res, 403, { error: 'Wrong sync key for this PC' });
    return send(res, 200, { ok: true, data: entry.data, updatedAt: entry.updatedAt });
  }

  return send(res, 404, { error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Dentist Cloud Sync server running at http://localhost:${PORT}`);
});
