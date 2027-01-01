#!/usr/bin/env bash
set -euo pipefail
# The application: tell the holder about the licence's latest revision.
if [[ $# -lt 3 || $# -gt 4 || ! $3 =~ ^(en|fr)$ ]]; then
	printf 'Usage: %s NOTIFICATIONS_URL HEADER_FILE en|fr [NOTICE_DIR] < revisions.json\n' "$0" >&2
	exit 2
fi

request=$(jq -ces --arg locale "$3" '
  if length == 1 then .[0].items[0] else error("Expected one revision history") end
  | if (.createdAt and .domainData.holder and .domainData.reference) then .
    else error("The latest revision needs createdAt, holder and reference") end
  | {senderProfile: "licence-office",
     to: {email: "amina.diallo@example.org"},
     template: {id: "licence-reinstated", version: "1"}, locale: $locale,
     data: {holder: .domainData.holder, reference: .domainData.reference,
       date: .createdAt[:10]}}')

# Save the request and its random key before the first attempt, even if the reply is lost.
umask 077
set -o noclobber
directory=${4:-.notice}
mkdir -p -- "$directory"
base="$directory/request-$3"
if [[ ! -e $base.json && ! -e $base.key ]]; then
	printf '%s\n' "$request" >"$base.json"
	openssl rand -hex 16 >"$base.key"
fi

if [[ ! -f $base.json || $(<"$base.json") != "$request" ]]; then
	printf 'Missing or different request. Restore the original input or use a new directory for a new notice.\n' >&2
	exit 1
fi
key=''
if [[ -f $base.key ]]; then
	key=$(<"$base.key")
fi
if [[ ! $key =~ ^[0-9a-f]{32}$ ]]; then
	printf 'Missing or invalid saved key. Check the original submission before sending again.\n' >&2
	exit 1
fi
printf '%s' "$request" | curl --disable -sS --fail-with-body -i -H "@$2" -H 'Content-Type: application/json' \
	-H "Idempotency-Key: $key" --data-binary @- "$1/v1/messages"
