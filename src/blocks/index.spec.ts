import { layoutBlocks } from './index';

describe('layoutBlocks', () => {
  it('offers every block the brief names, in this order', () => {
    expect(layoutBlocks.map(({ slug }) => slug)).toEqual([
      'hero',
      'packagesGrid',
      'caseStudyTeaser',
      'testimonials',
      'townsServed',
      'processSteps',
      'faq',
      'ctaBanner',
      'richText',
      'comparisonTable',
      'statRow',
    ]);
  });

  // `interfaceName` is what gives each block a named type in
  // `payload-types.ts`, so the React block components can be typed by it.
  it('names a generated interface for every block', () => {
    expect(layoutBlocks.map(({ interfaceName }) => interfaceName)).toEqual([
      'HeroBlock',
      'PackagesGridBlock',
      'CaseStudyTeaserBlock',
      'TestimonialsBlock',
      'TownsServedBlock',
      'ProcessStepsBlock',
      'FaqBlock',
      'CtaBannerBlock',
      'RichTextBlock',
      'ComparisonTableBlock',
      'StatRowBlock',
    ]);
  });

  it('gives every block at least one field', () => {
    expect(layoutBlocks.every(({ fields }) => fields.length > 0)).toBe(true);
  });

  const fieldNames = (slug: string): string[] =>
    layoutBlocks
      .find((block) => block.slug === slug)
      ?.fields.flatMap((field) => ('name' in field ? [field.name] : [])) ?? [];

  it('lets the hero open with an eyebrow and hold a phone frame until its image arrives', () => {
    expect(fieldNames('hero')).toEqual([
      'eyebrow',
      'heading',
      'subheading',
      'primaryCta',
      'secondaryCta',
      'image',
      'imagePlaceholder',
    ]);
  });

  it('lets the packages grid close with a note', () => {
    expect(fieldNames('packagesGrid')).toContain('note');
  });
});
