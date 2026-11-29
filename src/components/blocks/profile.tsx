/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { MediaImage } from '@/components/media-image';
import { Container } from '@/components/ui/container';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { RichText } from '@/components/ui/rich-text';
import { cn } from '@/lib/utils';
import type { ProfileBlock } from '@/payload-types';

// The design's portrait slot: 4 × 5, at most 320px wide.
const SLOT = 'aspect-[4/5] w-full max-w-xs shrink-0';

// Lifted over the hero's angled edge: 24px on a phone, 56px from md up, above the band's wedge.
const LIFT = 'relative z-10 -mt-6 md:-mt-14';

interface PortraitProps extends Pick<ProfileBlock, 'image' | 'imagePlaceholder'> {
  lifted: boolean;
}

/** The photo in its slot, or the dashed placeholder that holds the slot until it arrives; nothing with neither. */
const Portrait = ({ image, imagePlaceholder, lifted }: PortraitProps) => {
  if (typeof image === 'object' && image !== null) {
    return (
      <div className={cn(SLOT, 'border-line overflow-hidden rounded-lg border bg-white', lifted && LIFT)}>
        {/* Lifted, it stands straight after the hero: above the fold, and on a phone the largest thing there. */}
        <MediaImage
          media={image}
          sizes="(min-width: 768px) 320px, 100vw"
          priority={lifted}
          className="size-full object-cover object-top"
        />
      </div>
    );
  }

  return imagePlaceholder ? (
    <div className={cn(SLOT, lifted && LIFT)}>
      <ImagePlaceholder label={imagePlaceholder} aspect="portrait" />
    </div>
  ) : null;
};

interface ProfileProps extends ProfileBlock {
  /**
   * Straight after the hero: the photo is lifted over the band's edge, as the phone is on the home page. From md up
   * a third of the hero's phone hangs past that edge, over the block's top right corner, and the text keeps clear.
   */
  lifted?: boolean;
}

/*
 * The text of a lifted profile. The block reads the hang from the band it follows (`beside-hang` in `globals.css`).
 * From md up the text starts 32px below the hang; when nothing hangs there it starts 36px down, and 48px from lg.
 * From xl up there is room for it between the photo and the phone, so it starts beside the hang and leaves the
 * phone's column clear instead.
 */
const LIFTED_TEXT =
  'md:pt-[calc(var(--hang-depth,0.25rem)_+_2rem)] lg:pt-[calc(var(--hang-depth,1rem)_+_2rem)] xl:mr-[var(--hang-column,0px)] xl:pt-12';

/**
 * A portrait beside a passage of text: on a phone the photo sits above the
 * text, from md up it stands to the left. The slot is held by the dashed
 * placeholder until the owner uploads the photo, and the text stands alone
 * when there is neither.
 */
export const Profile = ({ image, imagePlaceholder, content, lifted = false }: ProfileProps) => (
  <section className={cn(lifted ? 'beside-hang pt-0' : 'pt-9 md:pt-18')}>
    <Container className="flex flex-col items-start gap-6 md:flex-row md:gap-12">
      <Portrait image={image} imagePlaceholder={imagePlaceholder} lifted={lifted} />
      <RichText data={content} className={cn('min-w-0 flex-1', lifted && LIFTED_TEXT)} />
    </Container>
  </section>
);
