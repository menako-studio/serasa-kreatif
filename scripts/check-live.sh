#!/bin/bash
# Is the live site running the latest commit on main?
# Reads the commit SHA that @sentry/nextjs embeds in the client bundle at build time.
# Usage: bash scripts/check-live.sh [site-url] [expected-sha]
set -euo pipefail

SITE="${1:-https://serasakreatif.id}"
WANT="${2:-$(git ls-remote origin refs/heads/main | cut -f1)}"

CHUNK=$(curl -fsSL "$SITE/" | grep -oE '/_next/static/chunks/main-app-[a-z0-9]+\.js' | sort -u | sed -n 1p) || true
LIVE=$(curl -fsSL "$SITE$CHUNK" | grep -oE 'SENTRY_RELEASE=\{id:"[a-f0-9]{40}"' | grep -oE '[a-f0-9]{40}' | sort -u | sed -n 1p) || true

if [ -z "$LIVE" ]; then
  echo "❓ Commit SHA not found in the bundle of $SITE"
  exit 2
fi

echo "live: $LIVE"
echo "want: $WANT"
if [ "$LIVE" = "$WANT" ]; then
  echo "✅ Live is up to date"
else
  echo "❌ Live is NOT the latest commit"
  exit 1
fi
