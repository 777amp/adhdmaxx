#!/usr/bin/env bash
set -euo pipefail
failure=0
for binary in node npm git; do
  if command -v "$binary" >/dev/null 2>&1; then
    printf 'OK %s\n' "$binary"
  else
    printf 'MISSING %s\n' "$binary"
    failure=1
  fi
done
command -v just >/dev/null 2>&1 || echo "OPTIONAL: install just to use project recipes"
command -v tailscale >/dev/null 2>&1 || echo "OPTIONAL: Tailscale CLI not detected"
if [ -n "${EXPO_TOKEN:-}" ]; then
  echo "Expo token variable is set (value hidden; account validity not checked)"
else
  echo "EXPO_TOKEN absent from this process (may be supplied by existing service)"
fi
[ -d node_modules ] || echo "Run npm install to install dependencies"
[ -f package-lock.json ] || echo "Commit generated package-lock.json before CI"
exit "$failure"
