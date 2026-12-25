import { NextResponse } from 'next/server';

/**
 * The newest Android build, from the update.json the release workflow
 * publishes with each APK (.github/workflows/apk.yml). With ?download=1 it
 * sends the browser straight to the APK, so links never go stale.
 */

const REPO = process.env.ANDROID_RELEASES_REPO || 'nazrulislambhat/dhikrly';
const FEED = `https://github.com/${REPO}/releases/latest/download/update.json`;

interface UpdateJson {
  build: number;
  version: string;
  size: number;
  url: string;
  notes?: { version: string; added?: string[] }[];
}

async function latest(): Promise<UpdateJson | null> {
  try {
    const res = await fetch(FEED, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const j = (await res.json()) as UpdateJson;
    return typeof j.url === 'string' && j.url.startsWith('https://github.com/') && typeof j.version === 'string'
      ? j
      : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const download = new URL(req.url).searchParams.get('download') === '1';
  const j = await latest();
  if (download) {
    // Not published yet: the download page says so.
    return NextResponse.redirect(j ? j.url : new URL('/download#android', req.url), 302);
  }
  if (!j) return NextResponse.json({ available: false }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  return NextResponse.json(
    {
      available: true,
      version: j.version,
      build: j.build,
      size: j.size,
      added: j.notes?.[0]?.added?.slice(0, 5) ?? [],
    },
    { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } },
  );
}
