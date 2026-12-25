import { NextResponse, type NextRequest } from 'next/server';
import { hostRoute } from '@/lib/hosts';

/**
 * dhikrly.com serves the website and app.dhikrly.com the app (lib/hosts.ts).
 * Off until NEXT_PUBLIC_SITE_ORIGIN and NEXT_PUBLIC_APP_ORIGIN are set.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  const { pathname, search } = request.nextUrl;
  const route = hostRoute(host, pathname, search);
  if (route.action === 'redirect') return NextResponse.redirect(route.to, 308);
  if (route.action === 'rewrite') {
    const url = request.nextUrl.clone();
    url.pathname = route.path;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: not Next's files, images or the API.
  matcher: ['/((?!_next/static|_next/image|api/|favicon.ico).*)'],
};
