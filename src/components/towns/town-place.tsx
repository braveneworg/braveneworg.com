/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useId } from 'react';

import { MediaImage } from '@/components/media-image';
import { AnyLink } from '@/components/ui/any-link';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { RichText } from '@/components/ui/rich-text';
import { cn } from '@/lib/utils';
import type { Media, Town } from '@/payload-types';

interface TownPlaceProps {
  town: Pick<Town, 'name' | 'localHeading' | 'localBody' | 'photos'>;
}

/** A photograph the read populated, with the place it shows. */
interface Photo {
  id: string;
  image: Media;
  caption: string;
}

const LINK =
  'underline underline-offset-2 hover:text-accent focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2';

/** A relation the read did not populate is an id, and an id draws nothing. */
const populatedPhotos = (photos: Town['photos']): Photo[] =>
  (photos ?? []).flatMap(({ id, image, caption }, index) =>
    typeof image === 'object' && image !== null ? [{ id: id ?? String(index), image, caption }] : []
  );

/** A name, linked when there is a page to link it to. */
const Linked = ({ href, children }: { href?: string | null; children: string }) =>
  href ? (
    <AnyLink href={href} className={LINK}>
      {children}
    </AnyLink>
  ) : (
    children
  );

/**
 * What a photograph's licence asks to be shown with it: who took it, linked
 * to where it came from, the licence, linked to its terms, and what was
 * changed. One of the business's own images has no credit and prints none.
 */
const Credit = ({ credit }: Pick<Media, 'credit'>) => {
  if (!credit?.author) {
    return null;
  }

  const { author, license, licenseUrl, sourceUrl, changes } = credit;

  return (
    <span className="text-muted block">
      Photo: <Linked href={sourceUrl}>{author}</Linked>
      {license ? (
        <>
          , <Linked href={licenseUrl}>{license}</Linked>
        </>
      ) : null}
      {changes ? `, ${changes}` : null}.
    </span>
  );
};

const Caption = ({ photo: { image, caption }, className }: { photo: Photo; className?: string }) => (
  <figcaption className={cn('text-13 md:text-15 pt-3 leading-snug', className)}>
    <span className="text-ink block font-semibold">{caption}</span>
    <Credit credit={image.credit} />
  </figcaption>
);

const TOWN_SIZES = '(min-width: 1280px) 680px, (min-width: 768px) 56vw, 100vw';
const NEIGHBOURHOOD_SIZES = '(min-width: 1280px) 300px, (min-width: 768px) 25vw, 44vw';

/**
 * The town's photograph with the neighbourhood's laid over its lower right
 * corner: a print in a white frame with the lifted shadow, as the phone is
 * laid over the edge of a band. The pair is one grid of two columns and two
 * rows. The town's figure spans all four cells and hands its own grid on to
 * its image (the top row) and its caption (the lower left); the
 * neighbourhood's figure takes the lower right and is pulled up over the
 * image by a share of its own width.
 *
 * The block follows the hero, so the town's photograph is above the fold
 * and on a phone the largest thing there: it is fetched eagerly and first.
 * The neighbourhood's, a third of its size, stays lazy.
 */
const Pair = ({ town, neighbourhood }: { town: Photo; neighbourhood: Photo }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_44%] grid-rows-[auto_auto] gap-x-4 md:gap-x-6">
    <figure className="col-span-2 col-start-1 row-span-2 row-start-1 grid grid-cols-subgrid grid-rows-subgrid">
      <div className="bg-tint col-span-2 aspect-[3/2] overflow-hidden rounded-lg">
        <MediaImage media={town.image} sizes={TOWN_SIZES} priority className="size-full object-cover" />
      </div>
      <Caption photo={town} className="col-start-1 row-start-2" />
    </figure>
    <figure className="z-10 col-start-2 row-start-2 -mt-[38%]">
      <div className="shadow-lift bg-tint aspect-[4/3] overflow-hidden rounded-lg border-4 border-white md:border-[6px]">
        <MediaImage media={neighbourhood.image} sizes={NEIGHBOURHOOD_SIZES} className="size-full object-cover" />
      </div>
      <Caption photo={neighbourhood} />
    </figure>
  </div>
);

const Single = ({ photo }: { photo: Photo }) => (
  <figure>
    <div className="bg-tint aspect-[3/2] overflow-hidden rounded-lg">
      <MediaImage media={photo.image} sizes={TOWN_SIZES} priority className="size-full object-cover" />
    </div>
    <Caption photo={photo} />
  </figure>
);

/**
 * What is this town's and no other's, straight after the hero: its own
 * heading and copy beside a photograph of the town and one of a
 * neighbourhood. On a phone the heading comes first, then the photographs,
 * then the copy; from md up the photographs stand to the left of both. A
 * town with neither copy nor photographs has no such band.
 */
export const TownPlace = ({ town: { name, localHeading, localBody, photos } }: TownPlaceProps) => {
  const headingId = useId();
  const [townPhoto, neighbourhoodPhoto] = populatedPhotos(photos);

  if (!localBody && !townPhoto) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="pt-9 md:pt-18">
      <Container
        className={cn(
          'grid gap-y-5 md:gap-y-6',
          townPhoto && 'md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:grid-rows-[auto_1fr] md:gap-x-12 lg:gap-x-16'
        )}
      >
        <Heading id={headingId} size="xl" className={cn(townPhoto ? 'md:col-start-2 md:row-start-1' : 'max-w-3xl')}>
          {localHeading || `About ${name}`}
        </Heading>
        {townPhoto ? (
          <div className="md:col-start-1 md:row-span-2 md:row-start-1">
            {neighbourhoodPhoto ? (
              <Pair town={townPhoto} neighbourhood={neighbourhoodPhoto} />
            ) : (
              <Single photo={townPhoto} />
            )}
          </div>
        ) : null}
        {localBody ? (
          <RichText
            data={localBody}
            className={cn('md:text-17 md:leading-[1.55]', townPhoto && 'md:col-start-2 md:row-start-2')}
          />
        ) : null}
      </Container>
    </section>
  );
};
