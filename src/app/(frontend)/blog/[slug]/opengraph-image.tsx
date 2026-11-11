import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'A Brave New Org, LLC article';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  PostsRepository,
  ({ slug }: { slug: string }) => slug,
  (post) => ({ eyebrow: 'Blog', title: post?.title })
);
