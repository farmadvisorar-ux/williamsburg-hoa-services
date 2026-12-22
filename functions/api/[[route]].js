import seedData from '../../server/seed.json';

const KV_KEY = 'williamsburg_hoa_state_v1';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function readState(env) {
  if (env.HOA_KV) {
    const stored = await env.HOA_KV.get(KV_KEY, { type: 'json' });
    if (stored && Array.isArray(stored.assets) && Array.isArray(stored.meters) && Array.isArray(stored.logs)) {
      return stored;
    }
  }
  return {
    assets: seedData.assets,
    meters: seedData.meters,
    logs: seedData.logs,
    updatedAt: new Date().toISOString(),
  };
}

async function writeState(env, state) {
  const next = { ...state, updatedAt: new Date().toISOString() };
  if (env.HOA_KV) {
    await env.HOA_KV.put(KV_KEY, JSON.stringify(next));
  }
  return next;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const route = Array.isArray(params.route) ? params.route.join('/') : String(params.route || '');
  const method = request.method.toUpperCase();

  if (route === 'health' && method === 'GET') {
    return json({
      ok: true,
      platform: 'cloudflare-pages',
      kvBound: Boolean(env.HOA_KV),
      time: new Date().toISOString(),
    });
  }

  if (route === 'events' && method === 'GET') {
    return new Response('event: ping\ndata: {"mode":"poll"}\n\n', {
      status: 200,
      headers: {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
      },
    });
  }

  if (route === 'state' && method === 'GET') {
    const state = await readState(env);
    return json(state);
  }

  if (route === 'logs' && method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }
    const { log, meterUpdate } = body || {};
    if (!log || !log.assetCode) {
      return json({ error: 'Invalid log payload' }, 400);
    }
    const db = await readState(env);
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

    const saved = await writeState(env, {
      assets: nextAssets,
      meters: nextMeters,
      logs: [newLog, ...db.logs],
    });
    return json(saved, 201);
  }

  if (route === 'assets' && method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }
    const asset = body?.asset;
    if (!asset || !asset.name || typeof asset.lat !== 'number' || typeof asset.lng !== 'number') {
      return json({ error: 'Invalid asset payload' }, 400);
    }
    const db = await readState(env);
    const nextAsset = { ...asset, id: asset.id || `custom-${Date.now()}` };
    const saved = await writeState(env, {
      ...db,
      assets: [...db.assets, nextAsset],
    });
    return json(saved, 201);
  }

  if (route === 'reset' && method === 'POST') {
    const saved = await writeState(env, {
      assets: seedData.assets,
      meters: seedData.meters,
      logs: seedData.logs,
    });
    return json(saved);
  }

  return json({ error: 'Not found' }, 404);
}
