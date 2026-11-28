<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `next/image` will not fetch the site's own origin by URL

**Date:** 2026-11-06
**Category:** react-nextjs

## What happened

Payload builds upload URLs from `serverURL`, so with `NEXT_PUBLIC_SERVER_URL`
set every `media.url` is absolute (`http://localhost:3000/api/media/file/…`).
`next/image` treats an absolute URL as remote, and no `remotePatterns` entry
matched it, so every upload would have been refused.

The first fix added the site's own origin to `remotePatterns`. A spec using
Next's own `hasRemoteMatch` passed, but on `next start` the optimiser still
answered `"url" parameter is not allowed`. The server log said why:

```
upstream image http://localhost:5120/api/media/file/… hostname resolved to
private IP ["::1","127.0.0.1"]
```

Next 16 refuses any remote image whose host resolves to a private address
unless `images.dangerouslyAllowLocalIP` is set. The pattern matched; the SSRF
guard behind it did not.

## The rule

- Serve the site's own files to `next/image` by path, never by absolute URL.
  `MediaImage` strips the `NEXT_PUBLIC_SERVER_URL` origin, and a
  `localPatterns` entry for `/api/media/file/**` lets the optimiser read the
  file from the app itself, with no network hop.
- Never set `dangerouslyAllowLocalIP` to make a self-fetch work.
- The guard is about private addresses, not remote hosts. A public CDN, such
  as the Vercel Blob store uploads live on in production, goes through
  `remotePatterns` normally: allow that one host and path, never a wildcard.
- A spec of the pattern matchers is not proof that an image loads. Request the
  `/_next/image?url=…` URL from a running `next start` and read the log.

## Generalisation

An allow-list check passing does not mean the request goes through: there may
be a second guard behind it. Verify against the running system, not only the
function you configured.
