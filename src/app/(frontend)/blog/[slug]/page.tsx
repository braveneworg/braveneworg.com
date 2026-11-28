/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata } from 'next';

import { PostDetail } from '@/components/blog/post-detail';
import { JsonLd } from '@/components/seo/json-ld';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { postPath } from '@/lib/routes';
import { article, breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const posts = await PostsRepository.list();

  return staticParams(
    'slug',
    posts.map(({ slug }) => slug)
  );
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const { meta, title, excerpt, slug, publishedAt, updatedAt } = await loadDocument(
    PostsRepository,
    (await params).slug
  );

  return buildMetadata({
    meta,
    title,
    description: excerpt,
    path: postPath(slug),
    type: 'article',
    publishedTime: publishedAt,
    modifiedTime: updatedAt || publishedAt,
  });
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  const [post, nonce] = await Promise.all([loadDocument(PostsRepository, (await params).slug), getNonce()]);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: post.title, path: postPath(post.slug) },
  ];

  return (
    <>
      <JsonLd data={[article(post), breadcrumbList(crumbs)]} nonce={nonce} />
      <PostDetail post={post} />
    </>
  );
}
