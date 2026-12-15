# terasetia.com

Static BM/EN sales page for Terasetia. No build step: `index.html`, `styles.css`, `script.js`, `img/`.

## Layout
| Path | What |
|---|---|
| `index.html`, `styles.css`, `script.js` | the page (BM default, EN via client-side toggle) |
| `img/` | web images: AVIF + WebP + PNG fallback, favicons, OG image (generated) |
| `design-masters/` | original PNG masters + `ASSET-MAP.md`. **Not deployed.** |
| `robots.txt`, `sitemap.xml`, `404.html`, `favicon.ico` | SEO / error page |
| `ops/` | nginx vhost, `check.py`, `deploy.sh`, `make-images.sh` |

## Preview
```bash
python3 -m http.server 8137   # then open http://127.0.0.1:8137/  (add ?lang=en, ?ref=ABC&utm_source=x to test)
```

## Before every deploy
```bash
python3 ops/check.py --fix    # anchors, assets, EN coverage, RM199 + contact consistency, JSON-LD, cache stamps
```
Editing `styles.css` or `script.js` changes their `?v=` stamp, so `--fix` must be run (the check fails otherwise).
Editing copy in `index.html`: add the English text to `englishText` in `script.js` (the check fails on missing keys);
text that is the same in both languages goes in `sameInBothLanguages`.

## Deploy
```bash
DEPLOY_HOST=user@server ops/deploy.sh          # dry run
DEPLOY_HOST=user@server ops/deploy.sh --go     # upload + smoke test
```
Only the files listed in `deploy.sh` are uploaded (never `ops/`, `design-masters/`, `.md`).

**Rollback:** `git checkout <previous-commit>` then `ops/deploy.sh --go`.

## nginx
`ops/nginx/terasetia.com.conf` is the full vhost (TLS via Certbot paths, security headers/CSP, gzip, caching, 404, legal redirects).
Diff it against the live host copy before installing (instructions at the top of the file), then `sudo nginx -t && sudo systemctl reload nginx`.
HSTS is commented out on purpose; enable it after https has been healthy for a while.

## Images
Edit masters in `design-masters/`, then run `ops/make-images.sh` (needs ImageMagick, cwebp, avifenc) and update `<picture>` markup if sizes change.

## Referral / UTM
`script.js` copies `ref`, `utm_*`, `gclid`, `fbclid` from the landing URL onto every `dash.terasetia.com/register` and `/login` link,
keeps them in `sessionStorage`, and keeps `ref` for 60 days in `localStorage` (same window the app uses).

## Analytics
CTA clicks are pushed to `window.dataLayer` and forwarded to `window.plausible` / `window.umami` if either script is loaded.
No analytics script is installed yet; when one is added, allow only its host in the CSP and update the privacy policy.
