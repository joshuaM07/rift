#!/usr/bin/env bash
# Run from the repo root. Keep the entire load test on loopback.
set -euo pipefail
export URL=http://127.0.0.1:8787
if curl -s -o /dev/null "$URL/"; then
  echo "Local port 8787 already in use" >&2
  exit 1
fi
npm run build
npm test
node tests/bandwidth.mjs
node_modules/.bin/wrangler dev --ip 127.0.0.1 --port 8787 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..45}; do
  kill -0 "$server"
  if curl -sf "$URL/" >/dev/null; then break; fi
  sleep 1
done
curl -sf "$URL/" >/dev/null
python tests/performance.py
python tests/browser.py
python tests/mobile.py
python tests/deck.py
python tests/update.py
python tests/impact.py
python tests/quick.py
node tests/load.mjs
MODE=5 CHAOS=3 FIGHT_MS=33000 node tests/trio.mjs
SIZE=15 SECONDS_PLAYED=100 python tests/endurance.py
