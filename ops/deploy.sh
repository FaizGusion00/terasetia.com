#!/bin/bash
# Deploy the static site. Dry-run by default.
#   DEPLOY_HOST=user@server ops/deploy.sh          # shows what would change
#   DEPLOY_HOST=user@server ops/deploy.sh --go     # uploads, then smoke-tests https://terasetia.com
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DEPLOY_HOST:?set DEPLOY_HOST=user@server}"
python3 ops/check.py
FLAGS="-az --delete --itemize-changes"
[ "${1:-}" = "--go" ] || FLAGS="$FLAGS --dry-run"
rsync $FLAGS \
  --include='/index.html' --include='/404.html' --include='/styles.css' --include='/script.js' --include='/lang-en.js' \
  --include='/robots.txt' --include='/sitemap.xml' --include='/favicon.ico' --include='/img/***' --include='/fonts/***' \
  --exclude='*' ./ "$DEPLOY_HOST:/var/www/terasetia.com/"
if [ "${1:-}" = "--go" ]; then
  echo "--- smoke test ---"
  page=$(curl -fsS https://terasetia.com/)
  echo "$page" | grep -q 'RM199' && echo "price RM199: ok" || { echo "price missing"; exit 1; }
  echo "$page" | grep -q 'dash.terasetia.com/register' && echo "signup CTA: ok" || { echo "CTA missing"; exit 1; }
  curl -fsSI https://terasetia.com/lang-en.js | grep -iE '^(HTTP|content-type)'
  curl -fsSI https://terasetia.com/fonts/plus-jakarta-sans-latin.woff2 | grep -iE '^(HTTP|content-type)'
  curl -fsSI https://terasetia.com/robots.txt | head -1
  curl -fsSI https://terasetia.com/sitemap.xml | head -1
  [ "$(curl -s -o /dev/null -w '%{http_code}' https://terasetia.com/ops/nginx/terasetia.com.conf)" = "404" ] && echo "ops/ not public: ok"
fi
