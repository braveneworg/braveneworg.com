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
