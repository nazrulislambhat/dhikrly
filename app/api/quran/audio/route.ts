import { NextResponse } from 'next/server';

const ALLOWED_AUDIO_HOSTS = new Set([
  'cdn.islamic.network',
  'verses.quran.foundation',
  'verses.quran.com',
  'mirrors.quranicaudio.com',
  'audio.qurancdn.com',
  'everyayah.com',
]);

function validateAudioUrl(rawUrl: string | null): URL | null {
  if (!rawUrl) return null;
  try {
    const normalized = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_AUDIO_HOSTS.has(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function handleProxy(request: Request, method: 'GET' | 'HEAD') {
  const { searchParams } = new URL(request.url);
  const targetUrl = validateAudioUrl(searchParams.get('url'));
  if (!targetUrl) {
    return NextResponse.json(
      { error: 'Invalid or disallowed audio source URL.' },
      { status: 400 },
    );
  }

  const upstreamHeaders = new Headers();
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    upstreamHeaders.set('Range', rangeHeader);
  }
  const ifRange = request.headers.get('if-range');
  if (ifRange) {
    upstreamHeaders.set('If-Range', ifRange);
  }

  try {
    const upstreamRes = await fetch(targetUrl.toString(), {
      method,
      headers: upstreamHeaders,
      signal: AbortSignal.timeout(20_000),
    });

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      return NextResponse.json(
        { error: `Upstream audio returned status ${upstreamRes.status}` },
        { status: upstreamRes.status === 404 ? 404 : 502 },
      );
    }

    const responseHeaders = new Headers();
    const copyHeaders = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ];
    for (const h of copyHeaders) {
      const val = upstreamRes.headers.get(h);
      if (val) responseHeaders.set(h, val);
    }
    if (!responseHeaders.has('content-type')) {
      responseHeaders.set('content-type', 'audio/mpeg');
    }
    if (!responseHeaders.has('accept-ranges')) {
      responseHeaders.set('accept-ranges', 'bytes');
    }
    responseHeaders.set('cache-control', 'public, max-age=31536000, immutable');
    responseHeaders.set('access-control-allow-origin', '*');
    responseHeaders.set(
      'access-control-expose-headers',
      'Content-Length, Content-Range, Accept-Ranges, ETag, Content-Type',
    );

    return new Response(method === 'HEAD' ? null : upstreamRes.body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch audio stream.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function GET(request: Request) {
  return handleProxy(request, 'GET');
}

export async function HEAD(request: Request) {
  return handleProxy(request, 'HEAD');
}

