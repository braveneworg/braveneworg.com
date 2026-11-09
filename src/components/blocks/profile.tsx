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
        <MediaImage
          media={image}
          sizes="(min-width: 768px) 320px, 100vw"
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
   * Straight after the hero: the photo is lifted over the band's edge, as the phone is on the home page. From lg up
   * the hero's phone hangs past that edge above the text, so the text starts lower to keep clear of it.
   */
  lifted?: boolean;
}

/**
 * A portrait beside a passage of text: on a phone the photo sits above the
 * text, from md up it stands to the left. The slot is held by the dashed
 * placeholder until the owner uploads the photo, and the text stands alone
 * when there is neither.
 */
export const Profile = ({ image, imagePlaceholder, content, lifted = false }: ProfileProps) => (
  <section className={cn(lifted ? 'pt-0' : 'pt-9 md:pt-18')}>
    <Container className="flex flex-col items-start gap-6 md:flex-row md:gap-12">
      <Portrait image={image} imagePlaceholder={imagePlaceholder} lifted={lifted} />
      <RichText data={content} className={cn('min-w-0 flex-1', lifted && 'md:pt-9 lg:pt-12')} />
    </Container>
  </section>
);
