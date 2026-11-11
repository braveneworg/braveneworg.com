import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'A Brave New Org, LLC package';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  ServicesRepository,
  ({ slug }: { slug: string }) => slug,
  (service) => ({
    eyebrow: service ? `Services · ${service.price}` : 'Services',
    title: service?.title,
  })
);
