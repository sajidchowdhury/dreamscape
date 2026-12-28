# nginx

Production reverse-proxy configuration lands here at deployment time (Phase 2+):
TLS termination, apps/web static hosting + apps/api PHP-FPM upstream, gzip/brotli,
cache headers for /api and 3D assets. Not required for local development.
