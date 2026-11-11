import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { LiveSiteLink } from '@/components/ui/live-site-link';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { CaseStudy, HeroBlock } from '@/payload-types';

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

/** The line above the headline: the location, linked to its map, and the eyebrow, joined by a middle dot. */
const Opener = ({ location, eyebrow }: Pick<HeroBlock, 'location' | 'eyebrow'>) => {
  const place = isLink(location) ? location : null;

  if (!place && !eyebrow) {
    return null;
  }

  return (
    <p className="text-ink-eyebrow text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm">
      {place ? (
        <a
          href={place.href}
          className="decoration-ink-line underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {place.label}
        </a>
      ) : null}
      {place && eyebrow ? ' · ' : null}
      {eyebrow}
    </p>
  );
};

/** A case study a visitor can open: populated and published. A draft's page is a 404. */
const publishedCaseStudy = (caseStudy: HeroBlock['imageCaseStudy']): CaseStudy | null =>
  typeof caseStudy === 'object' && caseStudy !== null && caseStudy._status === 'published' ? caseStudy : null;

/**
 * The case study link: from the phone screenshot to the case study about the site it pictures. The phone can hang
 * past the band's edge, so the link is the white button, which reads on the navy band and on the white page alike.
 */
const CaseStudyLink = ({ caseStudy }: { caseStudy: CaseStudy }) => (
  <Button href={caseStudyPath(caseStudy.slug)} size="sm" variant="white" className="border-line shadow-lift border">
    {/* One inline box, so the button's flex layout keeps the spaces between the words. */}
    <span>
      Read the <span className="sr-only">{caseStudy.client} </span>case study
      <span aria-hidden="true"> →</span>
    </span>
  </Button>
);

interface HeroPhoneProps extends Pick<HeroBlock, 'image' | 'imagePlaceholder' | 'imageWebsite' | 'imageCaseStudy'> {
  landing: boolean;
  overlapped: boolean;
}

/**
 * The phone screenshot's column, from md up: the live site link, the frame, the case study link. Without an image or
 * a placeholder there is no frame, and so nothing to caption: the column and both links are left out.
 */
const HeroPhone = ({ image, imagePlaceholder, imageWebsite, imageCaseStudy, landing, overlapped }: HeroPhoneProps) => {
  const caseStudy = publishedCaseStudy(imageCaseStudy);

  return isUpload(image) || imagePlaceholder ? (
    <div
      className={cn(
        'relative z-10 hidden md:flex md:shrink md:grow-0 md:basis-85 md:flex-col md:items-center md:gap-3',
        landing && 'md:-mb-20',
        overlapped && 'lg:-mb-26'
      )}
    >
      <LiveSiteLink website={imageWebsite} className="text-white focus-visible:outline-white" />
      <PhoneFrame image={image} placeholder={imagePlaceholder} className="shadow-lift" />
      {caseStudy ? <CaseStudyLink caseStudy={caseStudy} /> : null}
    </div>
  ) : null;
};

/**
 * The band's vertical padding. The wedge overlays the bottom 72px from md up (40px on a phone), so the bottom
 * padding is what keeps the text above it. On the landing page the phone hangs over the deeper wedge; when the
 * block below lifts its image over the edge, the band keeps 24px between the lede and that image and starts sooner,
 * and from lg up the phone's negative margin cancels this bottom padding and hangs it 24px past the band's edge.
 */
const bandPadding = ({ landing, overlapped }: { landing: boolean; overlapped: boolean }): string => {
  if (landing) {
    return 'pb-14 md:pt-14 md:pb-8';
  }

  return overlapped ? 'pb-12 md:pt-10 md:pb-20' : 'pb-14 md:pt-14 md:pb-18';
};

interface HeroProps extends HeroBlock {
  /** The home page: the spotlight covers the headline and lede, and the phone overlaps the deeper wedge. */
  landing?: boolean;
  /**
   * The block below lifts its image over the band's angled edge, so the band starts and ends sooner; from lg up,
   * where the phone stands beside the text, the phone hangs 24px past the edge and the band is shorter still.
   */
  overlapped?: boolean;
}

/**
 * The page's h1 on the navy band. One per page, first in the layout. The
 * band carries the chosen boards' accent glow and signal rings and ends on
 * the angled edge; the phone frame beside the headline shows from md up, and
 * only when there is an image or a placeholder to hold its place. The live
 * site link above the frame and the case study link below it show with it.
 */
export const Hero = ({
  location,
  eyebrow,
  heading,
  subheading,
  primaryCta,
  secondaryCta,
  image,
  imagePlaceholder,
  imageWebsite,
  imageCaseStudy,
  landing = false,
  overlapped = false,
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
    // The band's own `::before` draws the rings and its `::after` the white wedge; the phone, positioned above the
    // wedge, is the only thing allowed to cross the band's bottom edge, so the band clips sideways only
    // (`overflow-x-clip` leaves the vertical axis visible). Without it the spotlight, half again as wide as the
    // headline box, reaches past the right edge on a phone, and mobile browsers widen the layout viewport to fit:
    // the page scrolls sideways, the fixed action bar grows past the screen and the sticky header drifts.
    <section
      className={cn(
        'bg-ink band-glow band-rings band-wedge overflow-x-clip text-white',
        landing && 'md:after:h-[110px]'
      )}
    >
      <Container className={cn('flex flex-wrap items-center gap-12 pt-9', bandPadding({ landing, overlapped }))}>
        <div className="flex min-w-0 flex-1 basis-115 flex-col">
          <Opener location={location} eyebrow={eyebrow} />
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
        <HeroPhone
          image={image}
          imagePlaceholder={imagePlaceholder}
          imageWebsite={imageWebsite}
          imageCaseStudy={imageCaseStudy}
          landing={landing}
          overlapped={overlapped}
        />
      </Container>
    </section>
  );
};
