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
      'profile',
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
      'ProfileBlock',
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

  it('lets the hero open with a linked location and an eyebrow, and hold a phone frame until its image arrives', () => {
    expect(fieldNames('hero')).toEqual([
      'location',
      'eyebrow',
      'heading',
      'subheading',
      'primaryCta',
      'secondaryCta',
      'image',
      'imagePlaceholder',
    ]);
  });

  // The About page's headshot beside its text, the slot held until the owner
  // uploads the photo in the admin.
  it('lets the profile hold a headshot slot beside its text until the photo arrives', () => {
    expect(fieldNames('profile')).toEqual(['image', 'imagePlaceholder', 'content']);
  });

  it('lets the packages grid close with a note and a glyph before it', () => {
    expect(fieldNames('packagesGrid')).toEqual(expect.arrayContaining(['note', 'noteIcon']));
  });

  const stepFields = (slug: string, array: string): string[] => {
    const field = layoutBlocks
      .find((block) => block.slug === slug)
      ?.fields.find((candidate) => 'name' in candidate && candidate.name === array);

    return field && 'fields' in field ? field.fields.flatMap((sub) => ('name' in sub ? [sub.name] : [])) : [];
  };

  // The design's stat strip: an outline icon over each value, and "found in
  // Google Maps" a link to the map.
  it('gives each stat an icon and an optional link', () => {
    expect(stepFields('statRow', 'stats')).toEqual(['value', 'label', 'icon', 'href']);
  });

  it('gives each process step an icon', () => {
    expect(stepFields('processSteps', 'steps')).toEqual(['title', 'description', 'icon']);
  });

  it('lets the case study teaser and the audit band carry a glyph', () => {
    expect([fieldNames('caseStudyTeaser'), fieldNames('ctaBanner')]).toEqual([
      ['heading', 'icon', 'caseStudy'],
      ['heading', 'body', 'icon', 'cta'],
    ]);
  });
});
