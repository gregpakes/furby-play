import { countingAllowed } from './usage.js';

// Give each profile a private random seed. Never send that seed or a Bluetooth
// ID. Even identical IDs in two browsers yield unrelated pairing keys.
function profileSeed() {
  const key = 'furby.countSeed';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const seed = crypto.randomUUID();
  localStorage.setItem(key, seed);
  return seed;
}

async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

// Older versions stored one hex key. Keep a small set so switching between
// toys doesn't send another insert for a pairing D1 already acknowledged.
function counted() {
  return (localStorage.getItem('furby.counted') || '').split(' ').filter(Boolean);
}

export async function countConnection(deviceId) {
  if (!deviceId || !countingAllowed()) return;
  // A second tab may be starting its first connection at the same time.
  const seed = navigator.locks
    ? await navigator.locks.request('furby.countSeed', profileSeed)
    : profileSeed();
  const pairing = await digest(seed + ':pairing:' + deviceId);
  if (counted().includes(pairing)) return;
  const browser = await digest(seed + ':browser');
  const response = await fetch('/api/connected', {
    method: 'POST', credentials: 'omit', keepalive: true,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({browser, pairing})
  });
  // A failed report can be retried on the next successful connection.
  if (response.status === 204) {
    const keys = new Set([...counted(), pairing]);
    localStorage.setItem('furby.counted', [...keys].slice(-8).join(' '));
  }
}
