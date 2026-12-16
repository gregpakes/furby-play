import { features } from './usage-labels.js';

const preference = 'furby.skipCounts';
const daily = 'furby.dailyCounts';
const arrivalDay = new Date().toISOString().slice(0,10);

function privacySignal() {
  return navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1';
}

export function countingAllowed() {
  try { return !privacySignal() && !localStorage.getItem(preference); }
  catch { return false; }
}

export function setupCounting(control) {
  function refresh() {
    control.checked = countingAllowed();
    control.disabled = !!privacySignal();
    try { localStorage.getItem(preference); } catch { control.disabled = true; }
  }
  refresh();
  window.addEventListener('storage', refresh);
  control.onchange = () => {
    try {
      if (control.checked) localStorage.removeItem(preference);
      else localStorage.setItem(preference, 'yes');
    } catch { /* Show the actual saved preference. */ }
    refresh();
  };
}

// Classify locally. Even an unusual referring hostname must never be sent.
export function source(referrer, origin) {
  try {
    const url = new URL(referrer);
    if (url.origin === origin || !['https:', 'http:'].includes(url.protocol)) return 'Direct or unknown';
    const host = url.hostname;
    if (/(^|\.)(google\.(com|co\.uk|[a-z]{2})|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)) return 'Search';
    if (/(^|\.)github\.com$/.test(host)) return 'GitHub';
    if (/(^|\.)reddit\.com$/.test(host)) return 'Reddit';
    if (/(^|\.)youtube\.com$/.test(host)) return 'YouTube';
    if (/(^|\.)(facebook\.com|instagram\.com|t\.co|x\.com|tiktok\.com)$/.test(host)) return 'Social';
    return 'Other website';
  } catch { return 'Direct or unknown'; }
}

async function report(event) {
  if (!countingAllowed()) return;
  const day = new Date().toISOString().slice(0,10);
  const [date,...flags] = (localStorage.getItem(daily) || '').split(' ');
  const seen = new Set(date === day ? flags : []);
  const data = {};
  // An open tab (and some browsers on reload) can keep yesterday's referrer.
  if (!seen.has('visit')) {
    const arrival = day === arrivalDay && performance.getEntriesByType('navigation')[0]?.type !== 'reload';
    data.visit = source(arrival ? document.referrer : '', location.origin);
  }
  if (event !== 'home' && !seen.has('active')) data.active = true;
  if (event === 'connected' && !seen.has('connected')) data.connected = true;
  if (Object.hasOwn(features,event) && !seen.has(event)) data.feature = event;
  if (!Object.keys(data).length) return;

  // Reserve flags locally before sending. A lost response can undercount, but
  // we never need a server-side deduplication key or a queue of past events.
  seen.add('visit');
  if (data.active) seen.add('active');
  if (event !== 'home') seen.add(event);
  localStorage.setItem(daily, [day,...seen].join(' '));
  await fetch('/api/usage', {
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
    headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  });
}

export function countUsage(event) {
  if (document.hidden && event !== 'connected') return;
  if (event !== 'home' && event !== 'connected' && !Object.hasOwn(features,event)) return;
  // Serialize the local check across tabs, without holding the lock for I/O.
  const send = () => { report(event).catch(() => {}); };
  if (navigator.locks) navigator.locks.request(daily,send).catch(() => {});
  else send();
}
