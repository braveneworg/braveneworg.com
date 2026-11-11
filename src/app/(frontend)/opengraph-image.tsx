import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';
import { OG_CONTENT_TYPE } from '@/lib/seo/og-route';

export const alt = 'Brave New Org, LLC: websites that bring Triangle service businesses more calls';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgImage('Wake Forest, NC', 'Websites that bring Triangle service businesses more calls.');
}
