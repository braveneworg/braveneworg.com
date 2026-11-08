import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { PostDetail } from '@/components/blog/post-detail';
import { JsonLd } from '@/components/seo/json-ld';
import { getNonce } from '@/lib/nonce';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { postPath } from '@/lib/routes';
import { article, breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';
import type { Post } from '@/payload-types';

export async function generateStaticParams() {
  const posts = await PostsRepository.list();

  return staticParams(
    'slug',
    posts.map(({ slug }) => slug)
  );
}

const loadPost = async (params: PageProps<'/blog/[slug]'>['params']): Promise<Post> => {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const post = await PostsRepository.findBySlug(slug, { draft });

  if (!post) {
    notFound();
  }

  return post;
};

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const { meta, title, excerpt, slug } = await loadPost(params);

  return buildMetadata({ meta, title, description: excerpt, path: postPath(slug), type: 'article' });
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  const [post, nonce] = await Promise.all([loadPost(params), getNonce()]);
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
