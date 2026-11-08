import { NextResponse } from 'next/server';
import { hasSupabaseConfig, supabaseAdmin } from '@/lib/supabase-admin';
import fs from 'fs';
import path from 'path';

interface WaitlistPayload {
  email?: unknown;
  platforms?: {
    ios?: boolean;
    android?: boolean;
    mac?: boolean;
  };
  source?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOCAL_FALLBACK_FILE = path.join(process.cwd(), 'data', 'waitlist-subscribers.json');

function saveToLocalFallback(record: { email: string; platforms: unknown; timestamp: string }) {
  try {
    const dir = path.dirname(LOCAL_FALLBACK_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    let list: Array<{ email: string; platforms: unknown; timestamp: string }> = [];
    if (fs.existsSync(LOCAL_FALLBACK_FILE)) {
      const raw = fs.readFileSync(LOCAL_FALLBACK_FILE, 'utf-8');
      list = JSON.parse(raw);
    }
    const existingIndex = list.findIndex((item) => item.email.toLowerCase() === record.email.toLowerCase());
    if (existingIndex >= 0) {
      list[existingIndex] = record;
    } else {
      list.push(record);
    }
    fs.writeFileSync(LOCAL_FALLBACK_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write local waitlist backup:', err);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WaitlistPayload;
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    const platforms = {
      ios: body.platforms?.ios ?? true,
      android: body.platforms?.android ?? false,
      mac: body.platforms?.mac ?? true,
    };

    const record = {
      email: rawEmail,
      platforms,
      source: typeof body.source === 'string' ? body.source : 'native_waitlist',
      status: 'subscribed',
      updated_at: new Date().toISOString(),
    };

    // Always maintain local fallback store so zero emails are ever lost
    saveToLocalFallback({
      email: rawEmail,
      platforms,
      timestamp: record.updated_at,
    });

    // Save to Supabase database for campaign querying and automated push targeting
    if (hasSupabaseConfig) {
      try {
        const { error } = await supabaseAdmin
          .from('waitlist_subscribers')
          .upsert(record, { onConflict: 'email' });

        if (error) {
          console.warn('Supabase waitlist table upsert notice:', error.message);
        }
      } catch (dbErr) {
        console.warn('Supabase error during waitlist insert:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Subscribed to native waitlist and email campaign updates.',
      email: rawEmail,
    });
  } catch {
    return NextResponse.json(
      { error: 'Internal server error processing waitlist subscription.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret') || request.headers.get('x-cron-secret');

  // Protect full subscriber export with CRON_SECRET if configured
  const isAuthorized = !process.env.CRON_SECRET || secret === process.env.CRON_SECRET;

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized export access.' }, { status: 401 });
  }

  // If Supabase is configured, pull directly from database
  if (hasSupabaseConfig) {
    try {
      const { data, error, count } = await supabaseAdmin
        .from('waitlist_subscribers')
        .select('*', { count: 'exact' });

      if (!error && data) {
        return NextResponse.json({
          total: count ?? data.length,
          subscribers: data,
        });
      }
    } catch {}
  }

  // Otherwise return from local fallback
  try {
    if (fs.existsSync(LOCAL_FALLBACK_FILE)) {
      const raw = fs.readFileSync(LOCAL_FALLBACK_FILE, 'utf-8');
      const list = JSON.parse(raw);
      return NextResponse.json({ total: list.length, subscribers: list });
    }
  } catch {}

  return NextResponse.json({ total: 0, subscribers: [] });
}

