#!/bin/bash
# Regenerates img/ (AVIF + WebP at 640/1024/native width, 1024px PNG fallback) from design-masters/.
# Needs: magick (ImageMagick), cwebp, avifenc.   Usage: ops/make-images.sh   (run from anywhere)
set -e
cd "$(dirname "$0")/.."
mkdir -p img
convert_one() {
  src="$1"; b=$(basename "$src" .png); nw=$(magick identify -format %w "$src")
  for w in 640 1024 1280 "$nw"; do
    [ "$w" -gt "$nw" ] && continue
    t=$(mktemp -t img).png
    if [ "$w" = "$nw" ]; then cp "$src" "$t"; else magick "$src" -filter Lanczos -resize ${w}x -strip "$t"; fi
    cwebp -quiet -q 80 -m 5 -mt "$t" -o "img/$b-$w.webp"
    avifenc -q 55 -s 8 -j 1 "$t" "img/$b-$w.avif" >/dev/null 2>&1
    rm -f "$t"
  done
  magick "$src" -filter Lanczos -resize 1024x -strip -define png:compression-level=9 "img/$b-1024.png"
}
for f in 02-problem-overwhelmed-owner 03-how-it-works-system-flow 04-broadcast-product-mockup 10-final-cta-business-growth \
         11-terachat-real-ui-showcase 12-multi-business-hero-v2 14-service-business-use-cases-v2 15-ai-flow-generator-polished \
         16-sequences-polished 17-automation-flows-polished 18-chatbot-brain-polished 19-neat-flow-polished \
         20-subchatbots-polished 21-teraorder-orders-polished 22-sales-pipeline-polished; do
  nice -n 15 bash -c "$(declare -f convert_one); convert_one design-masters/$f.png"
done
L=design-masters/terasetia-logo-official.png
magick $L -filter Lanczos -resize 72x72 -strip -define png:compression-level=9 img/logo-72.png
magick $L -filter Lanczos -resize 108x108 -strip -define png:compression-level=9 img/logo-108.png
magick $L -filter Lanczos -resize 180x180 -strip img/apple-touch-icon.png
magick $L -filter Lanczos -resize 32x32 -strip img/favicon-32.png
magick $L -filter Lanczos -resize 192x192 -strip img/icon-192.png
magick $L -define icon:auto-resize=32,16 favicon.ico
magick design-masters/12-multi-business-hero-v2.png -resize 1200x630^ -gravity center -extent 1200x630 -strip -quality 82 img/og-image.jpg
