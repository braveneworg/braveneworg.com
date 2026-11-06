import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';

export const alt = 'A Brave New Org package';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const service = await ServicesRepository.findBySlug((await params).slug);

  return renderOgImage(service ? `Services · ${service.price}` : 'Services', service?.title ?? 'Brave New Org');
}
