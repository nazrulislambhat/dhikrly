#!/usr/bin/env node
/**
 * Records what the website's halal check answers (lib/halalData.ts) for a set
 * of ingredient lists, so the Android app's Dart port can be checked exactly.
 *
 *   node scripts/mobile/gen-halal-fixtures.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'mobile/packages/dhikrly_core/test/fixtures/halal.json');
const jiti = createJiti(import.meta.url, { alias: { '@': ROOT } });
const { analyzeIngredients, lookupAdditive, COMMON_ADDITIVES } = await jiti.import(path.join(ROOT, 'lib/halalData.ts'));

const texts = [
  '',
  'Sugar, wheat flour, palm oil, emulsifier (E471), raising agent (E500), salt.',
  'Water, sugar, colour: carmine, flavourings',
  'Milk chocolate (sugar, cocoa butter, milk powder, emulsifier: soy lecithin (E 322), vanilla), gelatine',
  'INS 120, INS-471, e 904, E-920',
  'Turmeric, Riboflavin, plain caramel',
  'pork gelatin, shellac glaze, L-cysteine',
  'Ingredients: rice, water',
];
const tags = [[], ['en:e471', 'en:e322'], ['en:e120'], ['fr:e441', 'en:e999']];
const cases = [];
for (const t of texts) for (const g of tags) {
  const r = analyzeIngredients({ ingredientsText: t, additiveTags: g, name: t ? 'Product' : undefined });
  cases.push({ text: t, tags: g, status: r.overallStatus, summary: r.statusSummary, flagged: r.flaggedAdditives.map((f) => f.code), name: r.name, noIngredients: r.noIngredients });
}
const lookups = ['e120', 'E 471', '471', '120', 'gelatin', 'carmine', '', 'zzz', 'riboflavin', 'e150a'].map((q) => ({ q, code: lookupAdditive(q)?.code ?? null }));
const codes = Object.keys(COMMON_ADDITIVES);
fs.writeFileSync(OUT, JSON.stringify({ cases, lookups, codes }, null, 1) + '\n');
console.log(`Wrote ${path.relative(ROOT, OUT)}: ${cases.length} cases`);
