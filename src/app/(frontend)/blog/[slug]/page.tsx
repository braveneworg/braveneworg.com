import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { PostDetail } from '@/components/blog/post-detail';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const posts = await PostsRepository.list();

  return staticParams(
    'slug',
    posts.map(({ slug }) => slug)
  );
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const post = await PostsRepository.findBySlug(slug, { draft });

  if (!post) {
    notFound();
  }

  return <PostDetail post={post} />;
}
