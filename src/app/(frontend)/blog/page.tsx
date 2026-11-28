/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import { Hero } from '@/components/blocks/hero';
import { PostByline } from '@/components/blog/post-byline';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { HeadingLink } from '@/components/ui/heading-link';
import { Text } from '@/components/ui/text';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { postPath } from '@/lib/routes';
import { absoluteUrl, buildMetadata, parentCard } from '@/lib/seo/metadata';

export async function generateMetadata(_props: PageProps<'/blog'>, parent: ResolvingMetadata): Promise<Metadata> {
  return {
    ...buildMetadata({
      title: 'Blog',
      description:
        'Short articles for owners of local service businesses: what makes a website win or lose customers, in plain language.',
      path: '/blog',
      card: await parentCard(parent),
    }),
    alternates: {
      canonical: absoluteUrl('/blog'),
      types: { 'application/rss+xml': absoluteUrl('/blog/feed.xml') },
    },
  };
}

export default async function BlogPage() {
  const posts = await PostsRepository.list();

  return (
    <>
      {/* The band of every other inner page: the glow, the rings and the angled edge. No phone, so nothing hangs. */}
      <Hero blockType="hero" heading="Blog" />
      <Container className="pt-9 md:pt-18">
        {posts.length > 0 ? (
          <ol className="divide-line border-line flex max-w-3xl flex-col divide-y border-y">
            {posts.map(({ id, title, slug, excerpt, publishedAt, author }) => (
              <li key={id} className="flex flex-col gap-2 py-6">
                <PostByline publishedAt={publishedAt} author={author} />
                <Heading size="sm">
                  <HeadingLink href={postPath(slug)}>{title}</HeadingLink>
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
