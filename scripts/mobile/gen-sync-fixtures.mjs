#!/usr/bin/env node
/**
 * Records what the website's lib/sync/ops.ts answers for many generated values,
 * so the Android app's Dart port can be checked against it exactly.
 *
 *   node scripts/mobile/gen-sync-fixtures.mjs
 *
 * The values are random but repeatable (a fixed seed), and shaped like real
 * stored data: per-day objects, counters, lists, nulls, and keys such as "10"
 * and "2" that JavaScript puts first in numeric order.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'mobile/packages/dhikrly_core/test/fixtures/sync.json');
const jiti = createJiti(import.meta.url, { alias: { '@': ROOT } });
const ops = await jiti.import(path.join(ROOT, 'lib/sync/ops.ts'));
const { stableId } = await jiti.import(path.join(ROOT, 'lib/sync/engine.ts')).catch(() => ({}));

let seed = 20261225;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a) => a[Math.floor(rand() * a.length)];
const KEYS = ['2026-12-18', '2026-12-19', 'fajr', 'dhuhr', 'count', 'history', 'a', 'b', '10', '2', '0', 'note'];

function leaf(depthLeft) {
  const r = rand();
  if (r < 0.25) return Math.floor(rand() * 50) - 5;
  if (r < 0.35) return Math.round(rand() * 1000) / 10;
  if (r < 0.5) return rand() < 0.5;
  if (r < 0.58) return null;
  if (r < 0.7) return pick(['x', 'y', 'prayed', 'missed', 'ā', '']);
  if (r < 0.85) return Array.from({ length: Math.floor(rand() * 4) }, () => pick(['x', 'y', 'z', 1, 2, { id: 'k' }]));
  if (depthLeft > 0) return obj(depthLeft - 1);
  return 'deep';
}
function obj(depthLeft) {
  const o = {};
  const n = Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) o[pick(KEYS)] = depthLeft > 0 && rand() < 0.5 ? obj(depthLeft - 1) : leaf(depthLeft);
  return o;
}
function mutate(v, depthLeft) {
  if (rand() < 0.15) return leaf(depthLeft);
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = JSON.parse(JSON.stringify(v));
    const ks = Object.keys(o);
    const r = rand();
    if (r < 0.3 && ks.length) delete o[pick(ks)];
    else if (r < 0.7 && ks.length) {
      const k = pick(ks);
      o[k] = mutate(o[k], depthLeft - 1);
    } else o[pick(KEYS)] = leaf(depthLeft);
    return o;
  }
  if (typeof v === 'number') return rand() < 0.7 ? v + Math.floor(rand() * 5) + 1 : v;
  if (Array.isArray(v)) {
    const a = [...v];
    if (rand() < 0.5 && a.length) a.splice(Math.floor(rand() * a.length), 1);
    if (rand() < 0.6) a.push(pick(['x', 'y', 'w', 3, { id: 'k' }]));
    return a;
  }
  return leaf(depthLeft);
}

// A spec for every shape the website uses, plus the real specs.
const specs = [
  ...ops.KEY_SPECS.map((s) => ({ ...s })),
  { name: 'counters-sets', key: 'test_cs', depth: 2, counters: ['*.count', 'count'], sets: ['*.history', 'history'], local: ['note'], routes: [] },
  { name: 'flat', key: 'test_flat', depth: 0, routes: [] },
  { name: 'deep', key: 'test_deep', depth: 3, routes: [] },
];

const diffs = [];
const merges = [];
for (const spec of specs) {
  const key = spec.key ?? `${spec.prefix}2026-12-19`;
  for (let i = 0; i < 40; i++) {
    const before = rand() < 0.1 ? undefined : rand() < 0.15 ? leaf(1) : obj(Math.max(1, spec.depth));
    const after = rand() < 0.08 ? undefined : mutate(before === undefined ? {} : before, Math.max(1, spec.depth));
    const drafts = ops.diffValue(key, before, after, spec);
    let replay = before;
    for (const d of drafts) replay = ops.applyOp(replay, d);
    diffs.push({ spec: spec.name, key, before: before === undefined ? '__undefined__' : before, after: after === undefined ? '__undefined__' : after, ops: drafts, replay: replay === undefined ? '__undefined__' : replay, replayJson: replay === undefined ? null : JSON.stringify(replay) });

    const local = rand() < 0.15 ? undefined : mutate(before ?? {}, Math.max(1, spec.depth));
    const server = rand() < 0.15 ? undefined : mutate(before ?? {}, Math.max(1, spec.depth));
    const merged = ops.mergeForJoin(local, server, spec);
    merges.push({ spec: spec.name, local: local === undefined ? '__undefined__' : local, server: server === undefined ? '__undefined__' : server, merged: merged === undefined ? '__undefined__' : merged, mergedJson: merged === undefined ? null : JSON.stringify(merged) });
  }
}

// Queues and batches.
const opTypes = ['set', 'unset', 'incr', 'add', 'del'];
const randomOp = (i, device) => {
  const type = pick(opTypes);
  const p = rand() < 0.3 ? [] : rand() < 0.6 ? [pick(['2026-12-18', '2026-12-19'])] : [pick(['2026-12-18', '2026-12-19']), pick(['count', 'fajr', 'history'])];
  const value = type === 'incr' ? Math.floor(rand() * 7) - 3 : type === 'unset' ? undefined : type === 'add' || type === 'del' ? pick(['x', 'y', 1]) : leaf(0);
  return { key: pick(['k1', 'k2']), type, path: p, ...(value === undefined ? {} : { value }), op_id: `op${i}`, client_ts: `t${i}`, device_id: device, id: i + 1 };
};
const coalesces = [];
for (let i = 0; i < 120; i++) {
  const q = Array.from({ length: 2 + Math.floor(rand() * 8) }, (_, j) => randomOp(j, 'me'));
  coalesces.push({ queue: q, out: ops.coalesce(q) });
}
const batches = [];
for (let i = 0; i < 120; i++) {
  const values = { k1: rand() < 0.3 ? undefined : obj(2), k2: rand() < 0.3 ? undefined : obj(2) };
  const batch = Array.from({ length: 1 + Math.floor(rand() * 8) }, (_, j) => randomOp(j, rand() < 0.5 ? 'me' : 'other')).sort(() => rand() - 0.5);
  const pending = Array.from({ length: Math.floor(rand() * 3) }, (_, j) => randomOp(100 + j, 'me'));
  const changed = ops.applyBatch({ ...values }, batch, 'me', pending);
  batches.push({
    values: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === undefined ? '__undefined__' : v])),
    batch,
    pending,
    changed: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v === undefined ? '__undefined__' : v])),
    changedJson: Object.fromEntries(Object.entries(changed).map(([k, v]) => [k, v === undefined ? null : JSON.stringify(v)])),
  });
}

// stableId and JSON text.
const ids = ['', 'a', 'device|join|0|0|k|set|a/b|1', 'ā→ü 😀', 'x'.repeat(300)].map((t) => ({ text: t, id: stableId ? stableId(t) : null }));
const stringify = [0, -0, 1.5, 100, 1e21, 0.1 + 0.2, 1e-7, 123456789012, -3.25, 'é"\\\n', [1, 'a', null], { b: 1, 10: 2, a: [], 2: { x: null } }].map((v) => ({ value: v, json: JSON.stringify(v) }));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generatedFrom: 'lib/sync/ops.ts, stableId in lib/sync/engine.ts', diffs, merges, coalesces, batches, ids, stringify }));
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${diffs.length} diffs, ${merges.length} merges, ${coalesces.length} queues, ${batches.length} batches`);
