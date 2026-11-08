import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { renderOgImage } from '@/lib/seo/og-image';

export const alt = 'A Brave New Org case study';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const caseStudy = await CaseStudiesRepository.findBySlug((await params).slug);

  return renderOgImage('Case study', caseStudy?.title ?? 'Brave New Org');
}
