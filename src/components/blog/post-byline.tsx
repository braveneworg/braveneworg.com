/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatDate } from '@/lib/format-date';

interface PostBylineProps {
  publishedAt: string;
  author: string;
}

/**
 * When a post was published and, on the line beneath, who wrote it: the same
 * two lines in the list and over the article, so the wording is stated once.
 */
export const PostByline = ({ publishedAt, author }: PostBylineProps) => (
  <div className="text-muted flex flex-col gap-0.5 text-sm">
    <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
    <p>by {author}</p>
  </div>
);
