/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { AnyLink } from '@/components/ui/any-link';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { hasLiveSiteLink, LiveSiteLink } from '@/components/ui/live-site-link';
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

/** The calls to action, positioned so the spotlight never paints over them, each with the focus outline that shows on navy. */
const HeroCtas = ({ primaryCta, secondaryCta }: Pick<HeroBlock, 'primaryCta' | 'secondaryCta'>) =>
  isLink(primaryCta) || isLink(secondaryCta) ? (
    <div className="relative mt-6 flex flex-col gap-2.5 md:mt-7 md:flex-row md:flex-wrap md:gap-3">
      {isLink(primaryCta) ? (
        <Button href={primaryCta.href} size="lg" className="focus-visible:outline-white">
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

/**
 * The line above the headline: the location, linked to its map, and the eyebrow, joined by a middle dot. It is the
 * lighter orange, because the band's glow and spotlight lighten the navy behind it; `data-eyebrow` is what
 * `e2e/eyebrow-contrast.spec.ts` finds it by.
 */
const Opener = ({ location, eyebrow }: Pick<HeroBlock, 'location' | 'eyebrow'>) => {
  const place = isLink(location) ? location : null;

  if (!place && !eyebrow) {
    return null;
  }

  return (
    <p
      data-eyebrow
      className="text-orange-light text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm"
    >
      {place ? (
        <AnyLink
          href={place.href}
          className="decoration-ink-line underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {place.label}
        </AnyLink>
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
 * The case study link: from the phone screenshot to the case study about the site it pictures. A white link,
 * underlined only under the pointer and closed by the arrow (owner request, 2026-12-04; it was the white button for
 * a day). It stands above the frame, which is always inside the navy band, so white reads and the focus outline is
 * white. Its path is built here and cannot leave the site, so it is a plain link. 24px tall, the height the band's
 * start is worked out from.
 */
const CaseStudyLink = ({ caseStudy }: { caseStudy: CaseStudy }) => (
  <Link
    href={caseStudyPath(caseStudy.slug)}
    className="text-15 inline-flex min-h-6 items-center gap-1 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
  >
    {/* One inline box, so the flex layout keeps the spaces around the screen-reader text. */}
    <span>
      Read the <span className="sr-only">{caseStudy.client} </span>case study
    </span>
    <ArrowRight aria-hidden="true" size={16} className="shrink-0" />
  </Link>
);

/** Where the hero stands, which decides how its phone meets the band's bottom edge. */
interface Standing {
  landing: boolean;
  overlapped: boolean;
}

/** What the phone's column carries, which decides how far it hangs. */
interface Phone {
  /** The live site link stands under the frame. */
  captioned: boolean;
  /** The column shows below md too. */
  everyWidth: boolean;
}

interface Hang {
  /** The phone column's negative bottom margin: what pulls the band's edge up under the frame. */
  column: string;
  /** The band's bottom margin: the white the phone hangs into, when no block below makes room for it. */
  below?: string;
  /** What hangs over the block below, for it to read from the band: the frame, or the frame over its live site link. */
  mark?: 'frame' | 'captioned';
}

// Without an image or a placeholder there is no frame, and so nothing to caption or to hang: the column and both
// links are left out, and the band leaves no white below it.
const NO_HANG: Hang = { column: '' };

// From md up a block that stands beside the hang starts straight under the band, so no white is kept for it there.
const NO_WHITE_BESIDE_THE_HANG = 'md:has-[+.beside-hang]:mb-0';

/**
 * How the phone crosses the band's bottom edge. On the landing page it overlaps the deeper wedge. On any other
 * page a third of the frame stands on the white. The frame is 560px tall and the angled edge is about 58px deep
 * under it, so the band ends 128px above the frame's foot: the column's margin cancels the band's bottom padding
 * and those 128px. The live site link adds 36px under the frame (a 12px gap and the 24px link), so with it the
 * margin is 36px more. The case study link stands above the frame, inside the band, and takes nothing from the
 * hang. The column stands on the foot of its row, not its centre, so text taller than the band's share of the
 * phone cannot lift the frame back into the band.
 *
 * What the phone hangs into is the block below. A block that takes `beside-hang` (a section, whose heading stands
 * to the left of the phone) starts straight under the band from md up, where the phone stands beside the text.
 * For any other block, and below md, the band leaves the white below itself: the hang and 40px clear of the block.
 *
 * When the block below lifts its own image over the edge, that block keeps clear of the hang: the band's bottom
 * padding is 80px there, and it leaves no white of its own.
 *
 * Where the column shows below md too (a case study's page), it hangs as far there: the band's bottom padding is
 * 56px below md, so the column's margin is 16px less, and the white below the band is the same at every width.
 */
const phoneHang = ({ landing, overlapped }: Standing, { captioned, everyWidth }: Phone): Hang => {
  if (landing) {
    return { column: 'md:-mb-20' };
  }

  const mark = captioned ? 'captioned' : 'frame';

  if (overlapped) {
    return { mark, column: captioned ? 'md:-mb-61 md:self-end' : 'md:-mb-52 md:self-end' };
  }

  if (everyWidth) {
    return captioned
      ? { mark, column: '-mb-55 md:-mb-59 md:self-end', below: cn('mb-51', NO_WHITE_BESIDE_THE_HANG) }
      : { mark, column: '-mb-46 md:-mb-50 md:self-end', below: cn('mb-42', NO_WHITE_BESIDE_THE_HANG) };
  }

  return captioned
    ? { mark, column: 'md:-mb-59 md:self-end', below: cn('md:mb-51', NO_WHITE_BESIDE_THE_HANG) }
    : { mark, column: 'md:-mb-50 md:self-end', below: cn('md:mb-42', NO_WHITE_BESIDE_THE_HANG) };
};

// The text column, and its starting width. The boards give it 460px, so on a tablet the 340px phone column wraps under it:
// that is the boards' tablet, and the landing page keeps it. Anywhere else the text starts from 300px, which leaves
// the phone room beside it from md up (300 + 48 + 340 is the 688px a 768px screen has), so the block below can
// stand beside the hang on a tablet too. From lg up both grow to the same width.
const textColumn = (landing: boolean): string => cn('flex min-w-0 flex-1 flex-col', landing ? 'basis-115' : 'basis-75');

// The phone's column: beside the text from md up, hidden below it.
const COLUMN_FROM_MD = 'hidden md:flex md:shrink md:grow-0 md:basis-85 md:flex-col md:items-center md:gap-3';

// The same column, shown below md too: full width under the text, the frame centred.
const COLUMN_EVERY_WIDTH = 'flex w-full flex-col items-center gap-3 md:w-auto md:shrink md:grow-0 md:basis-85';

// The screenshot's `sizes` in a column hidden below md. It is eager, so a phone fetched all 30 KB of it for a frame
// it never drew, ahead of the page's own text. A pixel wide there, it costs the optimiser's smallest file instead.
const SIZES_FROM_MD = '(min-width: 768px) 280px, 1px';

interface HeroPhoneProps extends Pick<HeroBlock, 'image' | 'imagePlaceholder' | 'imageWebsite'> {
  /** The case study to link above the frame, already narrowed to one a visitor can open. */
  caseStudy: CaseStudy | null;
  /** The column's negative bottom margin. */
  hang: string;
  /** Show the column below md too. */
  everyWidth: boolean;
}

/**
 * The phone screenshot's column: the case study link, the frame, the live site link (owner's order, 2026-12-04).
 * From md up unless told otherwise. The live site link stands under the frame's foot, on the white the phone hangs
 * into and off the band, so it is the accent blue of a link on white.
 */
const HeroPhone = ({ image, imagePlaceholder, imageWebsite, caseStudy, hang, everyWidth }: HeroPhoneProps) => (
  <div className={cn('relative z-10', everyWidth ? COLUMN_EVERY_WIDTH : COLUMN_FROM_MD, hang)}>
    {caseStudy ? <CaseStudyLink caseStudy={caseStudy} /> : null}
    <PhoneFrame
      image={image}
      placeholder={imagePlaceholder}
      sizes={everyWidth ? undefined : SIZES_FROM_MD}
      className="shadow-lift"
    />
    <LiveSiteLink website={imageWebsite} className="text-accent hover:text-accent-deep focus-visible:outline-accent" />
  </div>
);

/**
 * The band's vertical padding. The wedge overlays the bottom 72px from md up (40px on a phone), so the bottom
 * padding is what keeps the text above it. On the landing page the phone hangs over the deeper wedge; when the
 * block below lifts its image over the edge, the band keeps 24px between the lede and that image and starts sooner.
 * On any other page the bottom padding is the same with or without a phone: the phone's margin alone shortens the
 * band. With a phone the band starts sooner there too, 40px under the header from md up: the phone's column sets
 * the band's height, so every pixel above the frame pushes the page's content down by one. The case study link
 * above the frame is 36px of that (the 24px link and a 12px gap). A taller link there needs a sooner start, or it
 * pushes the Services packages under the fold of a laptop.
 */
const bandPadding = ({ landing, overlapped }: Standing, framed: boolean): string => {
  if (landing) {
    return 'pb-14 md:pt-14 md:pb-8';
  }

  if (overlapped) {
    return 'pb-12 md:pt-10 md:pb-20';
  }

  return framed ? 'pb-14 md:pt-10 md:pb-18' : 'pb-14 md:pt-14 md:pb-18';
};

interface HeadlineProps {
  heading: string;
  /** A phone stands beside the text. */
  framed: boolean;
  landing: boolean;
}

/**
 * The headline's measure and size. Beside the phone it keeps the boards' 15ch. Off the landing page the phone
 * stands beside it on a tablet too, where the text column starts from 300px: a one-word headline at the display
 * size ran under the frame there, so between md and lg it is 44px. With no phone the headline has the band to
 * itself and runs wider, so a long one takes fewer lines and the band is shorter for it.
 */
const headlineFit = ({ framed, landing }: Pick<HeadlineProps, 'framed' | 'landing'>): string => {
  if (!framed) {
    return 'md:max-w-[24ch]';
  }

  return landing ? 'md:max-w-[15ch]' : 'md:max-w-[15ch] md:max-lg:text-44';
};

/** The page's h1. */
const Headline = ({ heading, framed, landing }: HeadlineProps) => (
  <Heading level={1} size="display" className={cn('text-white', headlineFit({ framed, landing }))}>
    {heading}
  </Heading>
);

interface HeroProps extends HeroBlock {
  /** The home page: the spotlight covers the headline and lede, and the phone overlaps the deeper wedge. */
  landing?: boolean;
  /**
   * The block below lifts its image over the band's angled edge, so the band starts and ends sooner. A third of
   * the phone hangs past the edge here too, and that block keeps clear of it.
   */
  overlapped?: boolean;
  /**
   * Show the phone below md too, under the text, hanging past the edge there as it does from md up. For a case
   * study's page, where the screenshot is the subject. It changes nothing on the landing page or above a lifted block.
   */
  phoneAtEveryWidth?: boolean;
}

/**
 * The page's h1 on the navy band. One per page, first in the layout. The
 * band carries the chosen boards' accent glow and signal rings and ends on
 * the angled edge; the phone frame beside the headline shows from md up, and
 * only when there is an image or a placeholder to hold its place. The case
 * study link above the frame and the live site link below it show with it.
 * Off the landing page the phone stands beside the text from md up, not
 * from lg as on the boards' landing page, and a third of the frame hangs
 * past the edge, over the block below: a section starts straight under the
 * band, its heading to the left of the phone, and for any other block the
 * band leaves the white below itself. `data-hang` tells the block below
 * what hangs.
 * A case study's page shows the phone below md as well.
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
  phoneAtEveryWidth = false,
}: HeroProps) => {
  const framed = isUpload(image) || Boolean(imagePlaceholder);
  const headline = <Headline heading={heading} framed={framed} landing={landing} />;
  const lede = subheading ? (
    <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
      {subheading}
    </Text>
  ) : null;
  const caseStudy = publishedCaseStudy(imageCaseStudy);
  const hang = framed
    ? phoneHang({ landing, overlapped }, { captioned: hasLiveSiteLink(imageWebsite), everyWidth: phoneAtEveryWidth })
    : NO_HANG;

  return (
    // The band's own `::before` draws the rings and its `::after` the white wedge; the phone, positioned above the
    // wedge, is the only thing allowed to cross the band's bottom edge, so the band clips sideways only
    // (`overflow-x-clip` leaves the vertical axis visible). Without it the spotlight, half again as wide as the
    // headline box, reaches past the right edge on a phone, and mobile browsers widen the layout viewport to fit:
    // the page scrolls sideways, the fixed action bar grows past the screen and the sticky header drifts.
    <section
      data-hang={hang.mark}
      className={cn(
        'bg-ink band-glow band-rings band-wedge overflow-x-clip text-white',
        landing && 'md:after:h-[110px]',
        hang.below
      )}
    >
      <Container
        className={cn('flex flex-wrap items-center gap-12 pt-9', bandPadding({ landing, overlapped }, framed))}
      >
        <div className={textColumn(landing)}>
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
        {framed ? (
          <HeroPhone
            image={image}
            imagePlaceholder={imagePlaceholder}
            imageWebsite={imageWebsite}
            caseStudy={caseStudy}
            hang={hang.column}
            everyWidth={phoneAtEveryWidth}
          />
        ) : null}
      </Container>
    </section>
  );
};
