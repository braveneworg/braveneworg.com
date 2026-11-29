<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A gap check measured the wrong neighbour

**Date:** 2026-11-22
**Category:** testing

## What happened

The quote band was to stand flush under the packages' paper band. The e2e
test for it measured the white between the band and the element before it:

```ts
const packages = band.previousElementSibling;

return band.getBoundingClientRect().top - packages.getBoundingClientRect().bottom;
```

It ran on Services and passed with a gap of 0. A screenshot showed the band
under the Add-ons list, not under the packages: the Services route draws the
add-ons straight after the packages block, so the element before the band
was the add-ons section. The test was named for the packages and had
measured against whatever stood above.

A second fault came out of the same run. An older test found the header's
phone link by its name alone, `getByRole('link', { name: 'Call (919) …' })`.
The band dials the same number under the same name, so on two pages the
locator matched two links and the test failed.

## Why

`previousElementSibling` is a position, not an identity. The seed put the
band after the packages block, and the test trusted the layout order; the
route adds a section the layout does not hold. A gap of 0 to the wrong
element is still 0.

A locator by role and name holds only while that name is on the page once.
A block that repeats a control of the header ends that.

## The rule

- A test of where one thing stands against another says what the other is,
  and asserts it: `{ paper: packages.classList.contains('bg-paper'), gap }`
  against `{ paper: true, gap: 0 }`. A measurement with no check of its
  subject passes against any neighbour.
- Before trusting a layout from the seed's block order, read the page's
  route for what it draws between blocks (`services/page.tsx` adds the
  add-ons).
- Look at a screenshot of every page a placement was decided for before
  calling it done. The unit and e2e runs were both green.
- Scope a locator for the header's controls to the banner:
  `page.getByRole('banner').getByRole('link', …)`.
