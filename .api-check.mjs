const BASE = 'http://127.0.0.1:8000';
const API = `${BASE}/api/v1`;
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHealth() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(`${BASE}/health`);
      if (response.ok) return true;
    } catch {
      /* retry */
    }
    await sleep(1000);
  }
  return false;
}

async function check(name, url, options) {
  try {
    const response = await fetch(url, options);
    const text = await response.text();
    let body = text;
    try {
      const json = JSON.parse(text);
      body = Array.isArray(json) ? `array(${json.length})` : JSON.stringify(json).slice(0, 160);
    } catch {
      body = text.slice(0, 160);
    }
    console.log(`${response.ok ? 'PASS' : 'FAIL'} ${response.status} ${name} -> ${body}`);
    return { ok: response.ok, json: (() => { try { return JSON.parse(text); } catch { return null; } })() };
  } catch (error) {
    console.log(`FAIL ERR ${name} -> ${error.message}`);
    return { ok: false, json: null };
  }
}

const healthy = await waitForHealth();
console.log('BACKEND_HEALTH', healthy);

const search = await check(
  'flights/search',
  `${API}/flights/search?origin=KTM&destination=PKR&departure_date=${tomorrow}&trip_type=one_way&adults=1&children=0`
);

const flightId = search.json?.[0]?.flight?.id;
if (flightId) {
  await check('flights/detail', `${API}/flights/${flightId}`);
  await check('flights/tracking', `${API}/flights/${flightId}/tracking`);
}

await check('flights/airports', `${API}/flights/airports`);
await check(
  'fares/search',
  `${API}/fares/search?flight_id=${flightId}&trip_type=one_way&adults=1&children=0`
);
await check(
  'fares/comparison',
  `${API}/fares/comparison?origin=KTM&destination=PKR&start_date=${tomorrow}&end_date=${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}&trip_type=one_way&adults=1&children=0`
);
await check('fares/categories', `${API}/fares/categories`);
await check('analytics/route', `${API}/analytics/route/KTM/PKR?days=30`);
await check('analytics/fleet', `${API}/analytics/fleet`);
await check('analytics/airport-activity', `${API}/analytics/airport-activity/KTM`);
await check('analytics/airline-punctuality', `${API}/analytics/airline-punctuality/U4?days=30`);

const login = await check('auth/login', `${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'demo@skytracknepal.com', password: 'Demo@12345' }),
});

if (login.json?.access_token) {
  const token = login.json.access_token;
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  const userId = payload.sub;
  console.log('TOKEN_SUB', userId);
  await check('auth/me', `${API}/auth/me?user_id=${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await check('journey/saved-flights', `${API}/journey/saved-flights?user_id=${userId}&upcoming_only=false`);
  await check('journey/journeys', `${API}/journey/journeys?user_id=${userId}`);
  await check('journey/reminders', `${API}/journey/reminders?user_id=${userId}&upcoming_only=false`);
  await check('notifications/preferences', `${API}/notifications/preferences?user_id=${userId}`);
}
