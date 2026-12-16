import { publishUsage, recordUsage } from './usage.js';

// Keep the controller on one secure origin for Web Bluetooth and saved permissions.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'furby-play.com' && url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    if (url.pathname === '/api/connected' || url.pathname === '/api/usage') {
      return count(request, env, url.pathname === '/api/usage').catch(() => result(503));
    }
    if (url.pathname === '/api/save') {
      return backup(request,env).catch(() => result(503));
    }
    return env.ASSETS.fetch(request);
  },
  // Refresh even after long quiet periods. Analytics Engine has finite retention.
  async scheduled(event, env) {
    await Promise.all([publishTotals(env), publishUsage(env, event.scheduledTime)]);
  }
};

function result(status, body = {}) {
  return Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
}

async function count(request, env, usage) {
  if (request.method !== 'POST') return result(405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return result(403);
  if (request.headers.get('Content-Type') !== 'application/json') return result(415);
  const length = Number(request.headers.get('Content-Length'));
  if (!Number.isInteger(length) || length <= 0 || length > 200) return result(413);
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') {
    return new Response(null, {status:204});
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const limit = usage ? env.USAGE_LIMIT : env.CONNECTION_LIMIT;
  if (!(await limit.limit({key:ip})).success) return result(429);
  const data = await request.json().catch(() => null);
  if (usage) return recordUsage(request, env, data);
  const valid = key => typeof key === 'string' && /^[0-9a-f]{64}$/.test(key);
  if (!valid(data?.browser) || !valid(data?.pairing)) return result(400);

  // A single atomic insert handles simultaneous tabs and replayed requests.
  const {meta} = await env.SAVES.prepare(`
    INSERT INTO connection_keys (kind, key) VALUES ('browser', ?), ('pairing', ?)
    ON CONFLICT DO NOTHING
  `).bind(data.browser, data.pairing).run();
  if (meta.changes) await publishTotals(env);
  return new Response(null, {status:204});
}

async function publishTotals(env) {
  const {browsers, pairings} = await env.SAVES.prepare(`
    SELECT (SELECT total FROM connection_totals WHERE kind = 'browser') AS browsers,
           (SELECT total FROM connection_totals WHERE kind = 'pairing') AS pairings
  `).first();
  // No per-browser or per-toy series.
  env.CONNECTION_TOTALS.writeDataPoint({indexes: ['lifetime'], doubles: [browsers, pairings]});
}

// Only the holder of a randomly generated capability can access this one
// profile. No public listing, URLs containing credentials or plaintext saves.
async function backup(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return result(403);
  const auth = request.headers.get('Authorization') || '';
  if (!/^Bearer [a-f0-9]{64}$/.test(auth)) return result(401);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (!(await env.SAVE_LIMIT.limit({key:ip})).success) return result(429);
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth));
  const id = btoa(String.fromCharCode(...new Uint8Array(hash)));
  const db = env.SAVES;
  if (request.method === 'GET') {
    const row = await db.prepare('SELECT revision, snapshots FROM saves WHERE id=?').bind(id).first();
    if (!row) return result(404);
    const snapshots = JSON.parse(row.snapshots).reverse().map(entry=>
      typeof entry === 'string' ? entry : entry.data);
    return result(200,{revision:row.revision,snapshots});
  }
  const format = request.headers.get('X-Furby-Save-Version') ?? '1';
  if (!['1','2','3','4'].includes(format)) return result(400);
  const version = Number(format);
  // Legacy entries are ciphertext strings. New entries tag the format
  // outside the ciphertext, so D1 can reject a downgrade in the same atomic
  // statement as the revision check, including for an old tab with a fresh GET.
  const canChange = `id=? AND revision=? AND
    COALESCE(json_extract(snapshots,'$[#-1].version'),1) <= ?`;
  const match = request.headers.get('If-Match');
  if (!/^(0|[1-9][0-9]{0,12})$/.test(match)) return result(400);
  const revision = Number(match);
  if (request.method === 'DELETE') {
    const row = await db.prepare(`DELETE FROM saves WHERE ${canChange} RETURNING revision`)
      .bind(id, revision, version).first();
    return result(row ? 200 : 409);
  }
  if (request.method !== 'PUT') return result(405);
  const length = Number(request.headers.get('Content-Length'));
  if (!length || length > (version === 1 ? 4096 : 24576)) return result(413);
  const snapshot = await request.text();
  if (!/^[A-Za-z0-9+/]{60,24576}={0,2}$/.test(snapshot)) return result(400);

  // Compare and replace in one statement. Old tabs and offline devices
  // cannot overwrite a more recent save or recreate a deleted one.
  const entry = JSON.stringify(version === 1 ? snapshot : {version,data:snapshot});
  const statement = revision === 0
    ? db.prepare('INSERT INTO saves VALUES (?,1,json_array(json(?))) ON CONFLICT DO NOTHING RETURNING revision')
      .bind(id,entry)
    : db.prepare(`UPDATE saves SET revision=revision+1,
        snapshots=json_insert(CASE WHEN json_array_length(snapshots) >= 5
          THEN json_remove(snapshots,'$[0]') ELSE snapshots END,'$[#]',json(?))
        WHERE ${canChange} RETURNING revision`).bind(entry,id,revision,version);
  const row = await statement.first();
  return row ? result(200,row) : result(409);
}
