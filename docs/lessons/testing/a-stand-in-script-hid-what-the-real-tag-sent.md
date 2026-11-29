<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A stand-in script hid what the real tag sent after a refusal

**Date:** 2026-11-16
**Category:** testing

## What happened

Google Analytics was added behind a consent banner. A visitor who had
allowed it could take the yes back from the footer, and the first version
handled that on the open page: it set Google's `ga-disable-<id>` property,
sent the tag `consent update` with analytics storage denied, and deleted the
`_ga` cookies. The unit specs passed, and so did eleven e2e tests, among them
one that allowed analytics, withdrew, and checked the property, the cookies
and that the next page requested nothing from Google.

The e2e spec answers Google's hosts itself with an empty script, so that no
CI run reaches Google. The same flow was then tried once by hand against a
real tag (the tag of a property on Google's own docs, with every `collect`
request aborted before it left the machine):

```
+1s  /g/collect en=page_view gcs=G101     the yes
     Cookie settings, No thanks
+22s /g/collect en=scroll    gcs=G101     eleven seconds after the no
```

The tag had recorded a scroll event before the refusal and was holding it.
It sent it afterwards, switched off or not.

## Why

An empty script has no queue. The e2e test proved that the site's own code
did what it was written to do, and nothing about the third-party program it
was written to stop. Every check in the test was a check of state the site
itself had set.

A script cannot be unloaded from a page that is already open, and nothing
the site can reach empties what it holds.

## The rule

- A no on a page that has the tag switches it off, removes its cookies and
  then loads the page again (`GoogleAnalytics`). The reloaded page has no
  tag. Tried against the real tag: nothing is sent after the no.
- Keep the stand-in in CI, so no run depends on Google or reports to it. But
  a change to how the tag is started, stopped or allowed by the CSP is tried
  once against the real tag before it is called done: rebuild with a real
  property's public ID, serve `gtm.js` for it, abort every `collect` request
  in the browser, and read what the tag tried to send and when.
- The placeholder ID proves less than it seems. Google serves a tag for an
  ID that does not exist, and that tag sends nothing, with or without a
  fault in the snippet.

## Generalisation

A double stands in for a dependency's interface, not for its behaviour. When
the thing under test is "the other program stops", only the other program
can show it.
