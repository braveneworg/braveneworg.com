import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';

export const alt = 'Brave New Org: websites that bring Triangle service businesses more calls';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image() {
  return renderOgImage('Wake Forest, NC', 'Websites that bring Triangle service businesses more calls.');
}
