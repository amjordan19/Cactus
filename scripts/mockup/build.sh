#!/usr/bin/env bash
# Builds the single-file mockup (.mockup/index.html) from the real app.
# With FINNHUB_API_KEY set, live headlines and prices are baked in as a
# snapshot; the key itself never ends up in the file (checked below).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${MOCKUP_OUT:-$ROOT/.mockup}"
PORT=3100
cd "$ROOT"
export NEXT_TELEMETRY_DISABLED=1
# The mockup runs on device data only: no accounts server.
export NEXT_PUBLIC_BACKEND=off
# The capture has no account, so the local copy leaves its door open (src/proxy.ts).
export CACTUS_GATE=off
# Cloud builds: the network proxy adds the Finnhub key, and Node's fetch only
# goes through the proxy when asked.
if [ "${FINNHUB_PROXY_AUTH:-}" = "1" ]; then export NODE_USE_ENV_PROXY=1; fi
mkdir -p "$OUT/js"
npx tsc src/lib/sample-market.ts src/lib/chart-model.ts src/lib/chart-gesture.ts \
  --target es2020 --module es2020 --moduleResolution bundler --resolveJsonModule --outDir "$OUT/js" --noCheck --skipLibCheck
if curl -s -o /dev/null "http://localhost:$PORT"; then
  echo "Port $PORT is already in use; stop that server first" >&2
  exit 1
fi
npm run build >/dev/null
# Own process group, so the server's child processes stop with it.
setsid npx next start -p "$PORT" >"$OUT/next.log" 2>&1 &
PID=$!
trap 'kill -- -$PID 2>/dev/null || kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  kill -0 "$PID" 2>/dev/null || { echo "next start failed; see $OUT/next.log" >&2; exit 1; }
  curl -sf "http://localhost:$PORT/individual" >/dev/null && break
  sleep 1
done
node scripts/mockup/capture.js
node scripts/mockup/islands/build.js
node scripts/mockup/assemble.js
if [ -n "${FINNHUB_API_KEY:-}" ] && grep -q "$FINNHUB_API_KEY" "$OUT/index.html"; then
  echo "API key found in mockup; refusing to keep it" >&2
  rm -f "$OUT/index.html"
  exit 1
fi
echo "Mockup: $OUT/index.html"
