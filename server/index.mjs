import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'williamsburg-state.json');

const SEED_PATH = path.join(__dirname, 'seed.json');

function loadSeed() {
  return JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = loadSeed();
    const initial = {
      ...seed,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    const seed = loadSeed();
    const initial = {
      ...seed,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
}

function saveDb(data) {
  const next = { ...data, updatedAt: new Date().toISOString() };
  fs.writeFileSync(DB_FILE, JSON.stringify(next, null, 2));
  return next;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));

// Simple SSE live broadcast so HOA board & Admin see field logs in real time
const sseClients = new Set();
function broadcast(event, payload) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch {
      sseClients.delete(res);
    }
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'williamsburg-hoa-services', time: new Date().toISOString() });
});

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

app.get('/api/state', (_req, res) => {
  res.json(ensureDb());
});

app.post('/api/logs', (req, res) => {
  const { log, meterUpdate } = req.body || {};
  if (!log || !log.assetCode) {
    return res.status(400).json({ error: 'Invalid log payload' });
  }
  const db = ensureDb();
  const newLog = {
    ...log,
    id: log.id || `log-${Date.now()}`,
    timestamp: log.timestamp || new Date().toISOString(),
  };

  const nextMeters =
    meterUpdate && meterUpdate.meterId
      ? db.meters.map((m) => {
          if (m.id !== meterUpdate.meterId) return m;
          const newDial = Number(meterUpdate.newDial);
          if (!Number.isFinite(newDial)) return m;
          return {
            ...m,
            previousReading: m.currentReading,
            currentReading: newDial,
            cycleGallons: Math.max(0, newDial - m.cycleStartReading),
            lastReadAt: newLog.timestamp,
            lastReadBy: `${newLog.technician} (${newLog.licenseNumber})`,
          };
        })
      : db.meters;

  const nextAssets = db.assets.map((a) => {
    if (a.id !== newLog.assetId) return a;
    const nextStatus =
      newLog.status === 'issue_flagged'
        ? 'critical'
        : newLog.status === 'warning'
          ? 'warning'
          : 'healthy';
    return {
      ...a,
      lastServiced: newLog.timestamp.slice(0, 10),
      status: nextStatus,
    };
  });

  const saved = saveDb({
    assets: nextAssets,
    meters: nextMeters,
    logs: [newLog, ...db.logs],
  });
  broadcast('state', saved);
  res.status(201).json(saved);
});

app.post('/api/assets', (req, res) => {
  const asset = req.body?.asset;
  if (!asset || !asset.name || typeof asset.lat !== 'number' || typeof asset.lng !== 'number') {
    return res.status(400).json({ error: 'Invalid asset payload' });
  }
  const db = ensureDb();
  const nextAsset = {
    ...asset,
    id: asset.id || `custom-${Date.now()}`,
  };
  const saved = saveDb({
    ...db,
    assets: [...db.assets, nextAsset],
  });
  broadcast('state', saved);
  res.status(201).json(saved);
});

app.post('/api/reset', (_req, res) => {
  const seed = loadSeed();
  const saved = saveDb(seed);
  broadcast('state', saved);
  res.json(saved);
});

// Static Vite build
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8080);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Williamsburg Fate HOA server listening on http://0.0.0.0:${PORT}`);
});
