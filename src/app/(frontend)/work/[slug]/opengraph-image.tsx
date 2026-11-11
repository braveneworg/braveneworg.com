import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { OG_SIZE } from '@/lib/seo/og-card';
import { OG_CONTENT_TYPE, ogImageRoute } from '@/lib/seo/og-route';

export const alt = 'A Brave New Org, LLC case study';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default ogImageRoute(
  CaseStudiesRepository,
  ({ slug }: { slug: string }) => slug,
  (caseStudy) => ({
    eyebrow: 'Case study',
    title: caseStudy?.title,
  })
);
