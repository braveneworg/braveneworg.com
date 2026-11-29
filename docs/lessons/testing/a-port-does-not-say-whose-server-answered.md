<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A port does not say whose server answered

**Date:** 2026-11-15
**Category:** testing

## What happened

After the e2e suite had passed on a production build, a `next start` was
launched on the same port for final screenshots:

```
(pnpm exec next start -p 3120 > start.log 2>&1 &)
for i in $(seq 1 40); do curl -s -o /dev/null http://localhost:3120/services && break; done
```

The loop got an answer at once and the screenshots were taken. They showed
the layout from before the change. The log, read only afterwards, said
`EADDRINUSE: address already in use :::3120`: the new server had never
started. Something else had taken the port in the minute since the last
`lsof` check, and it was serving another build. The session then stopped
"its" server with a kill by port, and so killed that other process without
ever learning what it was. The editor's Playwright extension had started a
test server for the main checkout four minutes earlier, which is the likely
owner, but that was not established.

Had the screenshot not been opened, a picture of the old layout would have
gone to the owner as proof of the new one.

## Why

Three things each looked like a check and were not. A port that answers
proves a server is there, not that it is the one just started. A server
started in the background with its output redirected fails where nobody is
looking. And a kill by port, the rule from
[`a-stale-server-on-the-e2e-port-failed-unrelated-tests.md`](a-stale-server-on-the-e2e-port-failed-unrelated-tests.md),
is only safe while the port is still held by the process that rule was
written about.

## The rule

- Start a server for a rendered check as a tracked background task and read
  its `Ready` line before the first request. No ready line, no server.
- Then confirm the listener is this checkout's:
  `lsof -a -p <pid> -d cwd -Fn` must print this worktree's path.
- Before trusting a screenshot of a change, ask the served HTML for
  something only the change has (a new attribute or class) with `curl`.
- Before killing by port, run the same `cwd` check on the PID. A listener
  whose directory is not this worktree belongs to someone else: leave it and
  move to another port.

## Generalisation

Evidence has to be tied to the thing it is evidence of. "The port answered"
and "the picture exists" are facts about the machine, and only a fact about
the process (its directory, its build, a marker in its output) says the
answer came from the code under test.
