/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The id of the last element of every page: what the first paint waits for. */
const PAGE_END_ID = 'page-end';

/**
 * Holds the first paint until the page's last element has been read.
 *
 * The stylesheets are written into the page (`inlineCss`, `next.config.ts`), so a browser has nothing left to
 * wait for and paints whatever part of the page has arrived: a header with no hero under it, then a hero that
 * grows as its children come, each a layout shift. `rel="expect"` with `blocking="render"` makes the paint
 * wait for the element the fragment names. Chromium honours it; a browser that does not paints as it did
 * before. React moves the link to the head, where it has to be: one read after `<body>` opens holds nothing.
 */
export const WaitForPageEnd = () => <link rel="expect" href={`#${PAGE_END_ID}`} blocking="render" />;

/**
 * The last element of the page, for `WaitForPageEnd` to name. It goes last in `<body>`: Next writes its own
 * scripts after it, and they are no part of what is painted.
 */
export const PageEnd = () => <span id={PAGE_END_ID} hidden />;
