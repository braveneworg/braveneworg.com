import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';

export const alt = 'Web design for a Triangle town';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ town: string }> }) {
  const town = await TownsRepository.findBySlug((await params).town);

  return renderOgImage(town ? `Web design in ${town.name}` : 'Web design', town?.headline ?? 'Brave New Org');
}
