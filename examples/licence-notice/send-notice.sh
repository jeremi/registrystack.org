#!/usr/bin/env bash
# The application: tell the holder about the licence's latest revision.
# usage: send-notice.sh MESSAGING_URL HEADER_FILE LOCALE < revisions.json
set -euo pipefail
latest=$(jq -c '.items[0]')
# The key names the change, so running this twice sends one notice.
key=$(jq -r --arg locale "$3" '"\(.recordId)-\(.revisionId)-\($locale)"' <<<"$latest")
jq -c --arg locale "$3" '{senderProfile: "licence-office",
  to: {email: "amina.diallo@example.org"},
  template: {id: "licence-reinstated", version: "1"}, locale: $locale,
  data: {holder: .domainData.holder, reference: .domainData.reference,
    date: .createdAt[:10]}}' <<<"$latest" >"request-$3.json"
curl -sS -i -H "@$2" -H 'Content-Type: application/json' -H "Idempotency-Key: $key" \
  -d "@request-$3.json" "$1/v1/messages"
