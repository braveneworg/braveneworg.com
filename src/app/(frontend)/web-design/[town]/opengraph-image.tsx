import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'Web design for a Triangle town';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  TownsRepository,
  ({ town }: { town: string }) => town,
  (town) => ({
    eyebrow: town ? `Web design in ${town.name}` : 'Web design',
    title: town?.headline,
  })
);
