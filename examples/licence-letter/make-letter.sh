#!/usr/bin/env bash
set -euo pipefail
# The application: turn the licence's latest revision into a letter.
# usage: make-letter.sh DOCUMENT_GENERATION_URL HEADER_FILE < revisions.json
jq -c '.items[0] | {issuedAt: .createdAt, data: {
  reference: .domainData.reference, holder: .domainData.holder,
  status: .domainData.status, date: .createdAt[:10]}}' >request.json
curl -sS --fail-with-body -H "@$2" -H 'Content-Type: application/json' -d @request.json \
	-D headers.txt -o letter.pdf "$1/v1/render/reinstatement"
