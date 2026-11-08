import { MediaImage } from '@/components/media-image';
import { Container } from '@/components/ui/container';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { RichText } from '@/components/ui/rich-text';
import type { ProfileBlock } from '@/payload-types';

// The design's portrait slot: 4 × 5, at most 320px wide.
const SLOT = 'aspect-[4/5] w-full max-w-xs shrink-0';

/**
 * A portrait beside a passage of text: on a phone the photo sits above the
 * text, from md up it stands to the left. The slot is held by the dashed
 * placeholder until the owner uploads the photo, and the text stands alone
 * when there is neither.
 */
export const Profile = ({ image, imagePlaceholder, content }: ProfileBlock) => {
  const upload = typeof image === 'object' && image !== null ? image : null;

  return (
    <section className="pt-9 md:pt-18">
      <Container className="flex flex-col items-start gap-6 md:flex-row md:gap-12">
        {upload ? (
          <div className={`${SLOT} border-line overflow-hidden rounded-lg border`}>
            <MediaImage
              media={upload}
              sizes="(min-width: 768px) 320px, 100vw"
              className="size-full object-cover object-top"
            />
          </div>
        ) : null}
        {!upload && imagePlaceholder ? (
          <div className={SLOT}>
            <ImagePlaceholder label={imagePlaceholder} aspect="portrait" />
          </div>
        ) : null}
        <RichText data={content} className="min-w-0 flex-1" />
      </Container>
    </section>
  );
};
