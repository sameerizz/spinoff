#!/usr/bin/env bash
# Deploy Spinoff to Vercel. Usage: ./deploy.sh /path/to/token-file
set -uo pipefail
TOKEN_FILE="${1:?token file path required}"
TOKEN="$(cat "$TOKEN_FILE")"
source "$HOME/.spinoff_secrets"
ADMIN_SECRET="${ADMIN_SECRET:?}"
CRON_SECRET="${CRON_SECRET:?}"

CLI="npx --yes vercel@latest"

for NAME in whofirst copytree ogmap theog whofirst-app; do
  echo "== trying project name: $NAME"
  if $CLI link --yes --project "$NAME" --token "$TOKEN" > /tmp/link.log 2>&1; then
    echo "LINKED:$NAME"
    break
  fi
  tail -3 /tmp/link.log
done

grep -q '"projectId"' .vercel/project.json || { echo "NO PROJECT LINKED"; exit 1; }
PROJECT=$(jq -r '.projectId' .vercel/project.json)
echo "project id: $PROJECT"

add_env () {
  local key="$1" value="$2"
  printf '%s' "$value" | $CLI env add "$key" production --token "$TOKEN" --yes > /tmp/env.log 2>&1 \
    && echo "env $key set" || { echo "env $key failed"; tail -3 /tmp/env.log; }
}
add_env ADMIN_SECRET "$ADMIN_SECRET"
add_env CRON_SECRET "$CRON_SECRET"

$CLI deploy --prod --yes --token "$TOKEN" 2>&1 | tail -6
