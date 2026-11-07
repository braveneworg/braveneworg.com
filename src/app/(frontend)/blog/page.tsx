import Link from 'next/link';

import type { Metadata } from 'next';

import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { formatDate } from '@/lib/format-date';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { postPath } from '@/lib/routes';
import { absoluteUrl, buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = {
  ...buildMetadata({ title: 'Blog', path: '/blog' }),
  alternates: {
    canonical: absoluteUrl('/blog'),
    types: { 'application/rss+xml': absoluteUrl('/blog/feed.xml') },
  },
};

export default async function BlogPage() {
  const posts = await PostsRepository.list();

  return (
    <Container className="flex max-w-3xl flex-col gap-10 py-14 sm:py-20">
      <Heading level={1} size="display">
        Blog
      </Heading>
      {posts.length > 0 ? (
        <ol className="divide-line border-line flex flex-col divide-y border-y">
          {posts.map(({ id, title, slug, excerpt, publishedAt }) => (
            <li key={id} className="flex flex-col gap-2 py-6">
              <time dateTime={publishedAt} className="text-muted text-sm">
                {formatDate(publishedAt)}
              </time>
              <Heading size="md">
                <Link href={postPath(slug)} className="hover:text-accent underline-offset-4 hover:underline">
                  {title}
                </Link>
              </Heading>
              <Text tone="muted">{excerpt}</Text>
            </li>
          ))}
        </ol>
      ) : (
        <Text tone="muted">No articles yet.</Text>
      )}
    </Container>
  );
}
