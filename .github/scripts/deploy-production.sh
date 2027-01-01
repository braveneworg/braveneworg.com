#!/usr/bin/env bash
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at https://mozilla.org/MPL/2.0/.

# Deploys the checkout to production and waits until production serves it.
#
# `vercel deploy` left to wait by itself does not notice a deployment Vercel
# has blocked: it sat there until the job's timeout and never said why. So it
# only starts the deployment, and this asks for its state.
#
# Reads VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID. The job's
# `timeout-minutes` bounds the wait. `scripts/deploy-production.spec.ts` runs
# this against a stand-in CLI.
set -euo pipefail

readonly POLL_SECONDS=10
readonly MAX_USELESS_ANSWERS=5

# The CLI version is pinned for the same reason the actions are: a bare
# `vercel` would run whatever is latest at deploy time.
vercel() {
  pnpm dlx vercel@65.12.1 "$@"
}

# One line, with `%` escaped: the runner would decode `%0A` into a line break.
fail() {
  echo "::error title=$1::$(jq -rn --arg text "$2" '$text | gsub("\\s+"; " ") | gsub("%"; "%25")')"
  exit 1
}

# The first of the jq paths given that holds text in $deployment.
text_at() {
  jq -r "[$1] | map(select(type == \"string\" and . != \"\")) | first // \"\"" <<< "$deployment"
}

# The CLI prints the URL alone, or a JSON document that holds it. It exits 1
# after printing it when the deployment is created blocked, so its status says
# nothing by itself: the lookup below has the state and the reason.
output="$(vercel deploy --prod --yes --no-wait)" || echo 'The Vercel CLI reported a failure.'
if ! [[ "$output" =~ [a-z0-9-]+\.vercel\.app ]]; then
  echo "$output"
  fail 'No deployment' 'The Vercel CLI printed no deployment URL.'
fi
host="${BASH_REMATCH[0]}"
echo "Started https://$host"
echo "Build log: vercel inspect $host --logs"

useless_answers=0
while true; do
  state=''
  if deployment="$(vercel api "/v13/deployments/$host?teamId=$VERCEL_ORG_ID")"; then
    state="$(text_at .readyState 2> /dev/null)" || state=''
  fi

  case "$state" in
    '')
      useless_answers=$((useless_answers + 1))
      if [ "$useless_answers" -ge "$MAX_USELESS_ANSWERS" ]; then
        fail 'Deployment state unknown' "Vercel gave no state $useless_answers times in a row. The deployment may still be running."
      fi
      ;;
    BLOCKED | ERROR | CANCELED)
      reason="$(text_at '.readyStateReason, .errorMessage')"
      fail "Vercel deployment $state" "${reason:-Vercel gave no reason.}"
      ;;
    READY)
      useless_answers=0
      # Ready means built. Promoted means production serves it.
      if [ "$(text_at .readySubstate)" = PROMOTED ]; then
        echo "Deployed https://$host" | tee -a "$GITHUB_STEP_SUMMARY"
        exit 0
      fi
      alias_error="$(text_at '.aliasError.message?')"
      [ -z "$alias_error" ] || fail 'Vercel domain not updated' "$alias_error"
      echo 'Ready, and not yet promoted'
      ;;
    *)
      useless_answers=0
      echo 'In progress'
      ;;
  esac

  sleep "$POLL_SECONDS"
done
