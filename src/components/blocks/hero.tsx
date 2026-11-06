import { MediaImage } from '@/components/media-image';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import type { HeroBlock } from '@/payload-types';

/** The page's h1. One per page, first in the layout. */
export const Hero = ({ heading, subheading, primaryCta, secondaryCta, image }: HeroBlock) => (
  <section className="border-line border-b bg-white py-14 sm:py-20">
    <Container className="grid items-center gap-10 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Heading level={1} size="display">
          {heading}
        </Heading>
        {subheading ? (
          <Text size="lead" tone="muted">
            {subheading}
          </Text>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row">
          {primaryCta?.href && primaryCta.label ? (
            <Button href={primaryCta.href} size="lg">
              {primaryCta.label}
            </Button>
          ) : null}
          {secondaryCta?.href && secondaryCta.label ? (
            <Button href={secondaryCta.href} size="lg" variant="secondary">
              {secondaryCta.label}
            </Button>
          ) : null}
        </div>
      </div>
      {typeof image === 'object' && image !== null ? (
        <MediaImage
          media={image}
          sizes="(min-width: 1152px) 544px, (min-width: 1024px) 50vw, 100vw"
          priority
          className="h-auto w-full rounded-lg"
        />
      ) : null}
    </Container>
  </section>
);
