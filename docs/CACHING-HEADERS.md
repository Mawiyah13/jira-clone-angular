# Recommended Static Caching Headers (Deployment Guidance)

Because this repository is frontend-only, server configuration is out of scope. When deploying `dist/browser` to a static host or CDN (Netlify, Cloudflare Pages, Vercel, Nginx, S3+CloudFront), apply the following `Cache-Control` headers:

## 1. Entry HTML & Service Worker (Never cache aggressively)
- `/index.html`
- `/sw.js`
- `/manifest.webmanifest`

```http
Cache-Control: no-cache, no-store, must-revalidate
```

Why: Ensures browsers always check for the latest `index.html` and `sw.js` so hashed JS/CSS chunks and PWA updates are picked up immediately without stale-cache breakage.

## 2. Hashed Build Bundles (Immutable long-lived cache)
- `/*.js` (e.g., `main.js` when hashed or `chunk-*.js`)
- `/*.css`

For content-hashed filenames (`chunk-XXXXXXXX.js`, `styles-XXXXXXXX.css`):
```http
Cache-Control: public, max-age=31536000, immutable
```

*(Note: If `main.js`, `polyfills.js`, or `styles.css` are served without content hashes in dev/custom builds, use `Cache-Control: public, max-age=0, must-revalidate` instead of `immutable`.)*

## 3. Static Assets & Local Data
- `/assets/icons/*`, `/assets/img/*`, `/assets/favicon.png`

```http
Cache-Control: public, max-age=604800, stale-while-revalidate=86400
```

- `/assets/data/*.json`

```http
Cache-Control: public, max-age=3600, stale-while-revalidate=86400
```
