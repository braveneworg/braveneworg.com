/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Shown above every page in draft mode, so a draft is never mistaken for the
 * live site. Leaving preview is an action on a route handler, so it is a form
 * button rather than a link to a page.
 */
export const PreviewBar = () => (
  <aside
    aria-label="Draft preview"
    className="bg-accent flex flex-wrap items-center justify-center gap-x-4 px-4 py-2 text-sm text-white"
  >
    <span className="font-semibold">Previewing a draft</span>
    <form action="/api/exit-preview" method="get">
      <button
        type="submit"
        className="min-h-11 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-white"
      >
        Exit preview
      </button>
    </form>
  </aside>
);
