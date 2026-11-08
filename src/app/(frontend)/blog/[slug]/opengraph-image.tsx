import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';

export const alt = 'A Brave New Org article';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await PostsRepository.findBySlug((await params).slug);

  return renderOgImage('Blog', post?.title ?? 'Brave New Org');
}
