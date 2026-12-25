// Two devices of the real app against a fake Supabase (REST, auth and realtime, all
// answered in this process), to check that changes cross between devices both ways.
//
// Usage:
//   NEXT_PUBLIC_SUPABASE_URL=https://fake.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon npx next dev -p 3300
//   node scripts/sync-two-devices.mjs            (BASE=http://localhost:3300 by default)
//
// ONLY=appearance runs just the theme and accent check.
//
// Prints how long each change takes to show on the other device, including with a
// second tab on the "PC" and with the phone losing every live message.

import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:3300';
const UID = '11111111-2222-4333-8444-555555555555';
const db = { ops: [], nextId: 1, snapshots: new Map() };
const sockets = []; // { ws, topics:Set }
const drop = new Set(); // device names whose incoming nudges are lost
const log = (...a) => console.log(new Date().toISOString().slice(11, 23), ...a);

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: UID, exp, role: 'authenticated', aud: 'authenticated', email: 't@example.com' })}.sig`;
const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 't@example.com', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const session = { access_token: jwt, refresh_token: 'r', expires_at: exp, expires_in: 3600, token_type: 'bearer', user };

function parseFilters(url) {
  const f = {};
  for (const [k, v] of url.searchParams) {
    if (v.startsWith('eq.')) f[k] = { op: 'eq', v: v.slice(3) };
    else if (v.startsWith('gt.')) f[k] = { op: 'gt', v: Number(v.slice(3)) };
  }
  return { f, limit: Number(url.searchParams.get('limit') || 1000) };
}

async function rest(route) {
  const req = route.request();
  const url = new URL(req.url());
  const table = url.pathname.split('/rest/v1/')[1];
  const method = req.method();
  const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
  const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } });
  if (method === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (table === 'sync_ops' && method === 'GET') {
    const { f, limit } = parseFilters(url);
    const rows = db.ops.filter((r) => r.user_id === f.user_id?.v && r.id > (f.id?.v ?? 0)).slice(0, limit);
    return json(200, rows);
  }
  if (table === 'sync_ops' && method === 'POST') {
    const body = JSON.parse(req.postData() || '[]');
    for (const r of Array.isArray(body) ? body : [body]) {
      if (db.ops.some((o) => o.op_id === r.op_id)) continue;
      db.ops.push({ ...r, id: db.nextId++ });
      log('  server <-', r.device_id.slice(0, 4), r.key, r.type, r.path.join('.'), JSON.stringify(r.value));
    }
    return json(201, []);
  }
  if (table === 'sync_snapshots' && method === 'GET') {
    const s = db.snapshots.get(UID);
    if (single) return s ? json(200, s) : json(406, { code: 'PGRST116', details: 'The result contains 0 rows', message: 'JSON object requested, multiple (or no) rows returned' });
    return json(200, s ? [s] : []);
  }
  if (table === 'sync_snapshots' && method === 'POST') {
    const body = JSON.parse(req.postData() || '{}');
    const ignore = (req.headers()['prefer'] || '').includes('ignore-duplicates');
    if (!(ignore && db.snapshots.has(UID))) db.snapshots.set(UID, { last_op_id: body.last_op_id, state: body.state });
    return json(201, []);
  }
  if (method === 'GET') return single ? json(406, { code: 'PGRST116', details: 'The result contains 0 rows' }) : json(200, []);
  return json(201, []);
}

async function device(browser, name, viewport) {
  const ctx = await browser.newContext({ viewport, timezoneId: 'Asia/Kolkata' });
  await ctx.addInitScript(([s]) => {
    if (!localStorage.getItem('adhkar-auth')) localStorage.setItem('adhkar-auth', s);
    localStorage.setItem('dhikrly_onboarded_v1', '1');
    localStorage.setItem('dhikrly_onboarding_completed_v1', 'true');
    localStorage.setItem('salah_settings_v1', JSON.stringify({ location: { lat: 12.97, lng: 77.59, city: 'Bengaluru', country: 'India', timezone: 'Asia/Kolkata' }, calcMethod: 'MuslimWorldLeague', asrMethod: 'Standard' }));
  }, [JSON.stringify(session)]);
  await ctx.route(/fake\.supabase\.co\/rest\/v1\//, rest);
  await ctx.route(/fake\.supabase\.co\/auth\/v1\/user/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }));
  await ctx.route(/fake\.supabase\.co\/auth\/v1\/token/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session) }));
  await ctx.route(/fake\.supabase\.co\/realtime\/v1\/api\/broadcast/, (r) => r.fulfill({ status: 202, body: '' }));
  await ctx.routeWebSocket(/fake\.supabase\.co\/realtime/, (ws) => {
    const me = { ws, topics: new Set(), name };
    sockets.push(me);
    ws.onMessage((raw) => {
      if (typeof raw !== 'string') {
        // Binary user broadcast push: [3, joinRefLen, refLen, topicLen, eventLen, metaLen, enc] + strings + payload.
        const b = Buffer.from(raw);
        const [, jl, rl, tl, el, ml, enc] = b;
        let o = 7;
        const take = (n) => { const v = b.subarray(o, o + n).toString(); o += n; return v; };
        const joinRef = take(jl), ref = take(rl), topic = take(tl), ev = take(el), meta = take(ml);
        const payload = b.subarray(o);
        ws.send(JSON.stringify([joinRef, ref, topic, 'phx_reply', { status: 'ok', response: {} }]));
        log('  nudge from', name, ev);
        const head = Buffer.from([4, topic.length, ev.length, meta.length, enc]);
        const out = Buffer.concat([head, Buffer.from(topic), Buffer.from(ev), Buffer.from(meta), payload]);
        for (const s2 of sockets) if (s2 !== me && s2.topics.has(topic) && !drop.has(s2.name)) s2.ws.send(out);
        return;
      }
      const [joinRef, ref, topic, event, payload] = JSON.parse(String(raw));
      if (event === 'phx_join') {
        me.topics.add(topic);
        ws.send(JSON.stringify([joinRef, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]));
      } else if (event === 'heartbeat' || event === 'access_token' || event === 'phx_leave') {
        ws.send(JSON.stringify([null, ref, topic, 'phx_reply', { status: 'ok', response: {} }]));
      } else if (event === 'broadcast') {
        ws.send(JSON.stringify([joinRef, ref, topic, 'phx_reply', { status: 'ok', response: {} }]));
        log('  nudge from', name);
        for (const s of sockets) if (s !== me && s.topics.has(topic)) s.ws.send(JSON.stringify([null, null, topic, 'broadcast', payload]));
      }
    });
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('Sync')) log(`  [${name} console]`, m.text().slice(0, 200)); });
  page.on('pageerror', (e) => log(`  [${name} pageerror]`, e.message));
  return { ctx, page, name };
}

const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const pc = await device(browser, 'PC', { width: 1280, height: 800 });
const phone = await device(browser, 'PHONE', { width: 390, height: 844 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function timeUntil(fn, max = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) { if (await fn()) return Date.now() - t0; await wait(100); }
  return -1;
}
const pressed = (d, label) => d.page.locator(`[aria-label="${label}"]`).count().then((n) => n > 0);

// ONLY=appearance skips the prayer and adhkar checks, which need a prayer that can be ticked now.
if (process.env.ONLY !== 'appearance') {
log('PC opens /today in two tabs; PHONE opens /today');
await pc.page.goto(BASE + '/today'); await wait(3000);
const pc2 = { page: await pc.ctx.newPage(), name: 'PC-tab2' };
pc2.page.on('pageerror', () => {});
await pc2.page.goto(BASE + '/today'); await wait(2000);
await phone.page.goto(BASE + '/today'); await wait(4000);

const tap = (d, p) => d.page.getByRole('button', { name: new RegExp(`^${p},`) }).first().click();
for (const [who, others, p, prayed] of [
  [phone, [pc, pc2], 'Fajr', true],
  [pc2, [phone, pc], 'Dhuhr', true],
  [pc, [phone, pc2], 'Fajr', false],
  [phone, [pc, pc2], 'Dhuhr', false],
]) {
  await tap(who, p);
  const label = `${p}, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}`;
  const times = [];
  for (const o of others) times.push(`${o.name} ${await timeUntil(() => pressed(o, label))}ms`);
  log(`${who.name} ${prayed ? 'ticks' : 'unticks'} ${p}:`, times.join(', '));
}

log('--- phone loses every live message from now on ---');
drop.add('PHONE');
for (const [who, p, prayed] of [[pc2, 'Fajr', true], [pc, 'Dhuhr', true]]) {
  await tap(who, p);
  const label = `${p}, ${prayed ? 'prayed, tap to undo' : 'tap to mark as prayed'}`;
  log(`${who.name} ${prayed ? 'ticks' : 'unticks'} ${p}: PHONE ${await timeUntil(() => pressed(phone, label))}ms`);
}
drop.clear();

log('--- adhkar, PC tab 2 and phone ---');
await pc2.page.goto(BASE + '/adhkar#all-readings'); await phone.page.goto(BASE + '/adhkar#all-readings'); await wait(4000);
const first = pc2.page.locator('button[aria-label^="Mark "][aria-label$=" as done"]').first();
const title = (await first.getAttribute('aria-label')).replace(/^Mark | as done$/g, '');
await first.click();
log('PC-tab2 ticks', title, '-> PHONE', await timeUntil(() => pressed(phone, `Mark ${title} as not done`)), 'ms');
await phone.page.locator(`button[aria-label="Mark ${title} as not done"]`).first().click();
log('PHONE unticks -> PC-tab2', await timeUntil(() => pressed(pc2, `Mark ${title} as done`)), 'ms');

}

log('--- appearance: theme and accent, phone and PC ---');
await phone.page.goto(BASE + '/settings?tab=appearance'); await pc.page.goto(BASE + '/today'); await wait(4000);
const htmlIs = (d, fn) => d.page.evaluate(fn);
await phone.page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'Dark' }).click();
log('PHONE picks Dark -> PC', await timeUntil(() => htmlIs(pc, () => document.documentElement.classList.contains('dark'))), 'ms');
await phone.page.getByRole('radio', { name: 'Rose' }).click();
log('PHONE picks Rose -> PC', await timeUntil(() => htmlIs(pc, () => document.documentElement.getAttribute('data-accent') === 'rose')), 'ms');
await pc.page.goto(BASE + '/settings?tab=appearance'); await phone.page.goto(BASE + '/today'); await wait(4000);
await pc.page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'Light' }).click();
log('PC picks Light -> PHONE', await timeUntil(() => htmlIs(phone, () => !document.documentElement.classList.contains('dark'))), 'ms');
await pc.page.getByRole('radio', { name: 'Emerald (default)' }).click();
log('PC picks Emerald -> PHONE', await timeUntil(() => htmlIs(phone, () => !document.documentElement.hasAttribute('data-accent'))), 'ms');
await pc.page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'Match device' }).click();
await wait(2500);
const darkOps = db.ops.filter((o) => o.key === 'duas_settings_v3' && o.path?.[0] === 'dark').length;
log('PC picks Match device; ops that carried dark itself:', darkOps);

const nulls = db.ops.filter((o) => o.key === 'salah_log_v1' && o.value === null).length;
log('ops by key:', JSON.stringify(db.ops.reduce((a, o) => ((a[o.key] = (a[o.key] || 0) + 1), a), {})), 'salah null-sets:', nulls);
await browser.close();
