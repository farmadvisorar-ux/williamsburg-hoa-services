import seedData from '../../server/seed.json';

const KV_KEY = 'williamsburg_hoa_state_v2';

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

function verifyStaff(request, env) {
  const adminCode = env.ADMIN_PASSCODE || '';
  const crewCode = env.CREW_PASSCODE || '';
  if (!adminCode && !crewCode) {
    return { ok: false, role: null, reason: 'Staff passcodes not configured on server (set ADMIN_PASSCODE / CREW_PASSCODE).' };
  }
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (adminCode && token === adminCode) return { ok: true, role: 'admin' };
  if (crewCode && token === crewCode) return { ok: true, role: 'provider' };
  return { ok: false, role: null, reason: 'Unauthorized' };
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
      authConfigured: Boolean(env.ADMIN_PASSCODE || env.CREW_PASSCODE),
      time: new Date().toISOString(),
    });
  }

  if (route === 'auth' && method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON' }, 400);
    }
    const passcode = String(body?.passcode || '').trim();
    const adminCode = env.ADMIN_PASSCODE || '';
    const crewCode = env.CREW_PASSCODE || '';
    if (!adminCode && !crewCode) {
      return json({
        error: 'Staff passcodes are not yet configured. Set ADMIN_PASSCODE and/or CREW_PASSCODE in Cloudflare Pages → Settings → Environment variables.',
      }, 503);
    }
    if (adminCode && passcode === adminCode) {
      return json({ ok: true, role: 'admin', token: passcode });
    }
    if (crewCode && passcode === crewCode) {
      return json({ ok: true, role: 'provider', token: passcode });
    }
    return json({ error: 'Invalid passcode' }, 401);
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
    const auth = verifyStaff(request, env);
    if (!auth.ok) return json({ error: auth.reason }, 401);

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
    const auth = verifyStaff(request, env);
    if (!auth.ok) return json({ error: auth.reason }, 401);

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
    const auth = verifyStaff(request, env);
    if (!auth.ok || auth.role !== 'admin') return json({ error: 'Admin authorization required' }, 401);

    const saved = await writeState(env, {
      assets: seedData.assets,
      meters: seedData.meters,
      logs: seedData.logs,
    });
    return json(saved);
  }

  return json({ error: 'Not found' }, 404);
}
