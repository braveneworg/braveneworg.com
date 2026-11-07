import { MediaImage } from '@/components/media-image';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { HeroBlock } from '@/payload-types';

// The design's phone frame: 280 × 560 with 36px corners.
const FRAME = 'aspect-[1/2] w-70 rounded-[36px]';

type Cta = HeroBlock['primaryCta'];

const isLink = (cta: Cta): cta is { label: string; href: string } => Boolean(cta?.href && cta.label);

const isUpload = (image: HeroBlock['image']): image is Exclude<HeroBlock['image'], string | null | undefined> =>
  typeof image === 'object' && image !== null;

type Visual = Pick<HeroBlock, 'image' | 'imagePlaceholder'>;

/** The screenshot in its frame, or the dashed slot that holds its place until it arrives. */
const PhoneFrame = ({ image, imagePlaceholder }: Visual) =>
  isUpload(image) ? (
    <div className={cn(FRAME, 'border-ink-line overflow-hidden border')}>
      <MediaImage media={image} sizes="280px" priority className="size-full object-cover" />
    </div>
  ) : (
    <ImagePlaceholder
      label={imagePlaceholder ?? ''}
      aspect="phone"
      className={cn(FRAME, 'border-ink-line text-ink-soft bg-transparent p-5')}
    />
  );

/**
 * The page's h1 on the navy band. One per page, first in the layout. The
 * frame beside it shows from md up, and only when there is an image or a
 * placeholder to hold its place.
 */
export const Hero = ({
  eyebrow,
  heading,
  subheading,
  primaryCta,
  secondaryCta,
  image,
  imagePlaceholder,
}: HeroBlock) => (
  <section className="bg-ink text-white">
    <Container className="flex flex-wrap items-center gap-12 pt-9 pb-8 md:pt-14 md:pb-18">
      <div className="flex min-w-0 flex-1 basis-115 flex-col">
        {eyebrow ? (
          <p className="text-ink-eyebrow text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm">
            {eyebrow}
          </p>
        ) : null}
        <Heading level={1} size="display" className="text-white md:max-w-[15ch]">
          {heading}
        </Heading>
        {subheading ? (
          <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
            {subheading}
          </Text>
        ) : null}
        {isLink(primaryCta) || isLink(secondaryCta) ? (
          <div className="mt-6 flex flex-col gap-2.5 md:mt-7 md:flex-row md:flex-wrap md:gap-3">
            {isLink(primaryCta) ? (
              <Button href={primaryCta.href} size="lg">
                {primaryCta.label}
              </Button>
            ) : null}
            {isLink(secondaryCta) ? (
              <Button href={secondaryCta.href} size="lg" variant="on-ink">
                {secondaryCta.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {isUpload(image) || imagePlaceholder ? (
        <div className="hidden md:flex md:shrink md:grow-0 md:basis-85 md:justify-center">
          <PhoneFrame image={image} imagePlaceholder={imagePlaceholder} />
        </div>
      ) : null}
    </Container>
  </section>
);
