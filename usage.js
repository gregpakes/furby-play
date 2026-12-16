import { features, sources } from './public/usage-labels.js';

function browser(ua) {
  if (/Edg(e|A|iOS)?\//.test(ua)) return 'Edge';
  if (/Firefox\/|FxiOS\//.test(ua)) return 'Firefox';
  if (/SamsungBrowser\//.test(ua)) return 'Samsung Internet';
  if (/Chrome\/|Chromium\/|CriOS\//.test(ua)) return 'Chrome family';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Other';
}

function platform(ua) {
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS or iPadOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Macintosh/.test(ua)) return 'Mac or iPad';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Other';
}

export async function recordUsage(request, env, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return new Response(null, {status:400});
  const counters = [];
  for (const [key, value] of Object.entries(data)) {
    if (key === 'visit' && sources.includes(value)) {
      const country = request.cf?.country;
      const ua = request.headers.get('User-Agent') || '';
      counters.push(['total','visits'], ['source',value],
        ['country',/^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : 'Unknown'],
        ['browser',browser(ua)], ['platform',platform(ua)]);
    } else if ((key === 'active' || key === 'connected') && value === true) {
      counters.push(['total',key]);
    } else if (key === 'feature' && typeof value === 'string' && Object.hasOwn(features,value)) {
      counters.push(['feature',features[value]]);
    } else {
      return new Response(null, {status:400});
    }
  }
  if (!counters.length) return new Response(null, {status:400});

  // All increments in one statement. Only the Worker chooses the day.
  const values = counters.map(() => "(date('now'), ?, ?)").join(',');
  await env.SAVES.prepare(`
    INSERT INTO daily_usage (day, metric, label) VALUES ${values}
    ON CONFLICT(day, metric, label) DO UPDATE SET total = total + 1
  `).bind(...counters.flat()).run();
  return new Response(null, {status:204});
}

export async function publishUsage(env, scheduledTime) {
  const yesterday = new Date(scheduledTime - 86400000).toISOString().slice(0,10);
  const epoch = Date.parse(yesterday) / 1000;
  // Suppress small groups before export. Reserve two of the 250 writes per
  // invocation for the daily summary and existing lifetime totals.
  const {results} = await env.SAVES.prepare(`
    SELECT metric, label, total FROM daily_usage
    WHERE day = ? AND (metric = 'total' OR total >= 5)
    ORDER BY (metric = 'total') DESC, total DESC, metric, label LIMIT 248
  `).bind(yesterday).all();
  const summary = {};
  for (const {metric,label,total} of results) {
    if (metric === 'total') summary[label] = total;
    else env.CONNECTION_TOTALS.writeDataPoint({
      indexes:['daily'], blobs:[metric,label], doubles:[epoch,total]
    });
  }
  env.CONNECTION_TOTALS.writeDataPoint({
    indexes:['daily'], blobs:['summary',yesterday],
    doubles:[epoch,summary.visits || 0,summary.active || 0,summary.connected || 0]
  });
  await env.SAVES.prepare('DELETE FROM daily_usage WHERE day <= ?').bind(yesterday).run();
}
