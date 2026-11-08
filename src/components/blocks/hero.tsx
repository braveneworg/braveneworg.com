import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { HeroBlock } from '@/payload-types';

type Cta = HeroBlock['primaryCta'];

const isLink = (cta: Cta): cta is { label: string; href: string } => Boolean(cta?.href && cta.label);

const isUpload = (image: HeroBlock['image']): boolean => typeof image === 'object' && image !== null;

/*
 * A soft white spotlight: a radial gradient on a pseudo-element, kept behind
 * the text by an isolated stacking context and above the band.
 */
const SPOTLIGHT =
  'relative isolate before:pointer-events-none before:absolute before:-z-10 before:bg-[radial-gradient(closest-side,rgba(255,255,255,0.09),rgba(255,255,255,0.03)_45%,transparent)]';

// On the landing page the glow is twice the headline-and-lede box in each direction.
const LANDING_SPOTLIGHT = 'before:inset-[-50%]';

// Elsewhere a fixed 576 × 320 oval sits behind the headline alone, which the wrapper shrinks to.
const HEADLINE_SPOTLIGHT =
  'self-start before:top-1/2 before:left-1/2 before:h-80 before:w-144 before:-translate-x-1/2 before:-translate-y-1/2';

/** The calls to action, positioned so the spotlight never paints over them. */
const HeroCtas = ({ primaryCta, secondaryCta }: Pick<HeroBlock, 'primaryCta' | 'secondaryCta'>) =>
  isLink(primaryCta) || isLink(secondaryCta) ? (
    <div className="relative mt-6 flex flex-col gap-2.5 md:mt-7 md:flex-row md:flex-wrap md:gap-3">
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
  ) : null;

interface HeroProps extends HeroBlock {
  /** The home page: the spotlight covers the headline and lede. Elsewhere it sits behind the headline alone. */
  landing?: boolean;
}

/**
 * The page's h1 on the navy band. One per page, first in the layout. The
 * phone frame beside it shows from md up, and only when there is an image or
 * a placeholder to hold its place.
 */
export const Hero = ({
  eyebrow,
  heading,
  subheading,
  primaryCta,
  secondaryCta,
  image,
  imagePlaceholder,
  landing = false,
}: HeroProps) => {
  const headline = (
    <Heading level={1} size="display" className="text-white md:max-w-[15ch]">
      {heading}
    </Heading>
  );
  const lede = subheading ? (
    <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
      {subheading}
    </Text>
  ) : null;

  return (
    // The band clips the spotlight, so it never spills onto the header or the white page below.
    <section className="bg-ink relative overflow-hidden text-white">
      <Container className="flex flex-wrap items-center gap-12 pt-9 pb-8 md:pt-14 md:pb-18">
        <div className="flex min-w-0 flex-1 basis-115 flex-col">
          {eyebrow ? (
            <p className="text-ink-eyebrow text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm">
              {eyebrow}
            </p>
          ) : null}
          {landing ? (
            <div className={cn(SPOTLIGHT, LANDING_SPOTLIGHT)}>
              {headline}
              {lede}
            </div>
          ) : (
            <>
              <div className={cn(SPOTLIGHT, HEADLINE_SPOTLIGHT)}>{headline}</div>
              {lede}
            </>
          )}
          <HeroCtas primaryCta={primaryCta} secondaryCta={secondaryCta} />
        </div>
        {isUpload(image) || imagePlaceholder ? (
          <div className="hidden md:flex md:shrink md:grow-0 md:basis-85 md:justify-center">
            <PhoneFrame image={image} placeholder={imagePlaceholder} />
          </div>
        ) : null}
      </Container>
    </section>
  );
};
