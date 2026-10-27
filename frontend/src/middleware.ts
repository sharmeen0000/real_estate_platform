import { NextResponse, type NextRequest } from 'next/server';

/**
 * Listing pages with query parameters (filters, sorting, pagination) are useful to people but would create
 * near-duplicate pages in search results, so they are served with `noindex, follow`.
 * The clean URLs (/properties, /blog) stay indexable and carry canonical tags.
 */
export function middleware(req: NextRequest): NextResponse {
  const res = NextResponse.next();
  if (req.nextUrl.searchParams.size > 0) res.headers.set('X-Robots-Tag', 'noindex, follow');
  return res;
}

export const config = { matcher: ['/properties', '/blog'] };
