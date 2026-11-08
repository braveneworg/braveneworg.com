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
    <>
      <section className="bg-ink text-white">
        <Container className="pt-9 pb-8 md:pt-14 md:pb-18">
          <Heading level={1} size="display" className="text-white">
            Blog
          </Heading>
        </Container>
      </section>
      <Container className="pt-9 md:pt-18">
        {posts.length > 0 ? (
          <ol className="divide-line border-line flex max-w-3xl flex-col divide-y border-y">
            {posts.map(({ id, title, slug, excerpt, publishedAt }) => (
              <li key={id} className="flex flex-col gap-2 py-6">
                <time dateTime={publishedAt} className="text-muted text-sm">
                  {formatDate(publishedAt)}
                </time>
                <Heading size="sm">
                  <Link
                    href={postPath(slug)}
                    className="hover:text-accent focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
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
    </>
  );
}
