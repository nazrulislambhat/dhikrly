import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const searchAndHash = request.nextUrl.search || '';

  // If running in-process within Electron, notify the main window directly
  if (typeof (global as any).__dhikrlyHandoff === 'function') {
    try {
      (global as any).__dhikrlyHandoff(searchAndHash);
      return NextResponse.json({ success: true, method: 'in-process' });
    } catch (e: any) {
      console.warn('desktop-handoff error:', e);
    }
  }

  return NextResponse.json({ success: true, method: 'custom-scheme' });
}
