import { NextResponse } from 'next/server';
import { barcodeCandidates } from '@/lib/halalLookup';

/**
 * Product lookup for the Halal scanner.
 *
 * Open Food Facts answers 404 for products it does not hold, which the old
 * client-side lookup reported as an error. Here we try every reasonable form of
 * the barcode (UPC-A and EAN-13 are the same number with or without a leading
 * zero), then a second database for the product name, and always answer 200
 * with `found: false` when nobody knows the product, so the page can ask for
 * the ingredient list instead.
 */

const UA = 'Dhikrly/2.7 (https://dhikrly.vercel.app; halal scanner)';
const DAY = 60 * 60 * 24;

interface Found {
  found: true;
  source: 'openfoodfacts' | 'upcitemdb';
  barcode: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  ingredientsText: string;
  additiveTags: string[];
}

async function getJson(url: string, timeoutMs = 7000): Promise<{ status: number; json: unknown } | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate: DAY },
    });
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    return { status: res.status, json };
  } catch {
    return null;
  }
}

const OFF_FIELDS = [
  'product_name',
  'product_name_en',
  'generic_name',
  'brands',
  'image_front_small_url',
  'image_url',
  'ingredients_text',
  'ingredients_text_en',
  'additives_tags',
  'additives_original_tags',
].join(',');

async function fromOpenFoodFacts(code: string): Promise<Found | null> {
  const r = await getJson(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`);
  if (!r || r.status !== 200) return null;
  const j = r.json as { status?: number; product?: Record<string, unknown> } | null;
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product as Record<string, string | string[] | undefined>;
  const name = (p.product_name || p.product_name_en || p.generic_name || '') as string;
  const ingredientsText = (p.ingredients_text || p.ingredients_text_en || '') as string;
  const tags = ((p.additives_original_tags || p.additives_tags || []) as string[]).filter(Boolean);
  if (!name && !ingredientsText && tags.length === 0) return null;
  return {
    found: true,
    source: 'openfoodfacts',
    barcode: code,
    name: name || 'Unnamed product',
    brand: (p.brands as string) || undefined,
    imageUrl: (p.image_front_small_url || p.image_url) as string | undefined,
    ingredientsText,
    additiveTags: tags,
  };
}

async function fromUpcItemDb(code: string): Promise<Found | null> {
  const r = await getJson(`https://api.upcitemdb.com/prod/trial/lookup?upc=${code}`);
  if (!r || r.status !== 200) return null;
  const j = r.json as { items?: { title?: string; brand?: string; images?: string[]; description?: string }[] } | null;
  const item = j?.items?.[0];
  if (!item?.title) return null;
  // UPCitemdb has names, not ingredient lists; a description sometimes carries them.
  const desc = item.description ?? '';
  const ingredientsText = /ingredients?\s*:/i.test(desc) ? desc.slice(desc.search(/ingredients?\s*:/i)) : '';
  return {
    found: true,
    source: 'upcitemdb',
    barcode: code,
    name: item.title,
    brand: item.brand || undefined,
    imageUrl: item.images?.[0],
    ingredientsText,
    additiveTags: [],
  };
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get('barcode') ?? '';
  const candidates = barcodeCandidates(raw);
  if (candidates.length === 0) {
    return NextResponse.json({ error: 'Enter the 8 to 14 digits under the barcode.' }, { status: 400 });
  }

  // Ingredient lists live in Open Food Facts; try every form of the code there first.
  let named: Found | null = null;
  for (const code of candidates) {
    const off = await fromOpenFoodFacts(code);
    if (off && off.ingredientsText) return NextResponse.json(off);
    if (off && !named) named = off;
  }
  if (named) return NextResponse.json(named);

  for (const code of candidates) {
    const upc = await fromUpcItemDb(code);
    if (upc) return NextResponse.json(upc);
  }

  return NextResponse.json({ found: false, barcode: candidates[0] });
}
