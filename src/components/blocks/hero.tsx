import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { Text } from '@/components/ui/text';
import type { HeroBlock } from '@/payload-types';

type Cta = HeroBlock['primaryCta'];

const isLink = (cta: Cta): cta is { label: string; href: string } => Boolean(cta?.href && cta.label);

const isUpload = (image: HeroBlock['image']): boolean => typeof image === 'object' && image !== null;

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
}: HeroBlock) => (
  // The band clips the spotlight, so it never spills onto the header or the white page below.
  <section className="bg-ink relative overflow-hidden text-white">
    <Container className="flex flex-wrap items-center gap-12 pt-9 pb-8 md:pt-14 md:pb-18">
      <div className="flex min-w-0 flex-1 basis-115 flex-col">
        {eyebrow ? (
          <p className="text-ink-eyebrow text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm">
            {eyebrow}
          </p>
        ) : null}
        {/*
         * A soft white spotlight centred on the headline and lede. The pseudo-element
         * is twice their box in each direction, so the glow fades out across the
         * band; `isolate` keeps it behind the text and above the band.
         */}
        <div className="relative isolate before:pointer-events-none before:absolute before:inset-[-50%] before:-z-10 before:bg-[radial-gradient(closest-side,rgba(255,255,255,0.09),rgba(255,255,255,0.03)_45%,transparent)]">
          <Heading level={1} size="display" className="text-white md:max-w-[15ch]">
            {heading}
          </Heading>
          {subheading ? (
            <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
              {subheading}
            </Text>
          ) : null}
        </div>
        {isLink(primaryCta) || isLink(secondaryCta) ? (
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
        ) : null}
      </div>
      {isUpload(image) || imagePlaceholder ? (
        <div className="hidden md:flex md:shrink md:grow-0 md:basis-85 md:justify-center">
          <PhoneFrame image={image} placeholder={imagePlaceholder} />
        </div>
      ) : null}
    </Container>
  </section>
);
