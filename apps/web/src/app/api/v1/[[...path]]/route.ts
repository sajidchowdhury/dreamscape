import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Same-origin API proxy (Docker compose mode).
 *
 * apps/web/src/lib/api.ts builds relative /api/v1/... URLs when
 * NEXT_PUBLIC_API_URL is empty, so the browser only ever talks to this
 * Next.js server; this handler forwards the calls to the Laravel container
 * over the compose network. No cross-origin requests, no CORS, works
 * wherever the stack is published. The upstream is API_PROXY_URL
 * (default http://api:8000 — the compose service name, not a host port).
 */

const apiProxy = (process.env.API_PROXY_URL || 'http://api:8000').replace(/\/+$/, '');

// Hop-by-hop and request-context headers that must not be forwarded verbatim.
const NOT_FORWARDED = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  'set-cookie',
]);

async function proxy(request: NextRequest): Promise<Response> {
  const url = new URL(request.url);
  const target = `${apiProxy}${url.pathname}${url.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!NOT_FORWARDED.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body:
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : await request.arrayBuffer(),
    cache: 'no-store',
  });

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!NOT_FORWARDED.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });
  // getSetCookie keeps duplicate Set-Cookie headers, which a plain Headers
  // copy would collapse into one broken cookie.
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', cookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
