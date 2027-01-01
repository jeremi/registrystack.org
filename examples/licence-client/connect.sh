#!/usr/bin/env bash
# In the folder of the running project: source ../licence-client/connect.sh
# This file is sourced. Keep strict shell options inside the subshells.
registry_stack_connect_licence_example() {
	local run address headers
	if [[ $# -ne 0 ]] && [[ $# -ne 4 || $1 != --install-root || -z $2 || $3 != --bin-dir || -z $4 ]]; then
		printf '%s\n' 'Usage: source ../licence-client/connect.sh [--install-root ROOT --bin-dir BIN]' >&2
		return 1
	fi
	run=$(
		set -euo pipefail
		rstack "$@" dev status . --format json |
			jq -er '.runs | if length == 1 and .[0].status == "ready" then .[0].run_id else error("Expected one ready run. Check rstack dev status .") end'
	) || return 1
	address=$(
		set -euo pipefail
		rstack "$@" dev status "$run" --format json | jq -er '.products.breg | strings | select(length > 0)'
	) || return 1
	headers=$(
		set -euo pipefail
		rstack "$@" dev token "$run" --as officer --format json |
			jq -er '.credentials[] | select(.product == "breg").header_file | strings | select(length > 0)'
	) || return 1
	export REGISTRY_URL="$address" OFFICER_FILE="$headers"
}

unset REGISTRY_URL OFFICER_FILE
if registry_stack_connect_licence_example "$@"; then
	unset -f registry_stack_connect_licence_example
else
	unset -f registry_stack_connect_licence_example
	return 1
fi
