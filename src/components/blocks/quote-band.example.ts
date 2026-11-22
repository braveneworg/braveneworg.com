import type { QuoteBandBlock } from '@/payload-types';
import { bold, paragraph, richText } from '@/seed/lexical';
import { siteSettingsSeed } from '@/seed/site-settings';

// Shared by the styleguide, the seed and the spec: the sentence the owner approved.
export const quoteBandExample: QuoteBandBlock = {
  blockType: 'quoteBand',
  sentence: richText(
    paragraph(
      "If one of the packages above doesn't fit your needs, ",
      bold('tell us what you want'),
      ' for your website by choosing one of the following ways to let us know:'
    )
  ),
};

// What the band takes from Site settings on a page: the number its Call button dials and the public email.
export const quoteBandContact = { phone: siteSettingsSeed.phone, email: siteSettingsSeed.email };
