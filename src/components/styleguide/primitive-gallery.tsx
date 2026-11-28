/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ReactNode } from 'react';

import { AnyLink } from '@/components/ui/any-link';
import { Badge } from '@/components/ui/badge';
import { BrowserFrame } from '@/components/ui/browser-frame';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Container } from '@/components/ui/container';
import { Field } from '@/components/ui/field';
import { Heading } from '@/components/ui/heading';
import { HeadingLink } from '@/components/ui/heading-link';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { Input } from '@/components/ui/input';
import { LiveSiteLink } from '@/components/ui/live-site-link';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { PhoneLink } from '@/components/ui/phone-link';
import { RichText } from '@/components/ui/rich-text';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { paragraphs } from '@/seed/lexical';

/** A link in running text, as the rich text draws one. */
const TEXT_LINK =
  'text-accent focus-visible:outline-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2';

const Specimen = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="border-line flex flex-col gap-4 border-t pt-6">
    <Heading level={3} size="sm" className="text-muted font-mono">
      {name}
    </Heading>
    {children}
  </div>
);

export const PrimitiveGallery = () => (
  <div className="flex flex-col gap-10">
    <Specimen name="Button">
      <div className="flex flex-wrap gap-3">
        <Button href="/services">Primary link</Button>
        <Button href="/audit">Audit link</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ink">Ink</Button>
        <Button variant="ghost">Ghost</Button>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div className="bg-ink flex flex-wrap gap-3 rounded-lg p-4">
        <Button variant="on-ink">On ink</Button>
        <Button variant="white">White</Button>
      </div>
    </Specimen>
    <Specimen name="Heading">
      <Heading level={4} size="md">
        Level 4, size md
      </Heading>
    </Specimen>
    <Specimen name="HeadingLink">
      <Heading level={4} size="feature">
        <HeadingLink href="/services">A heading that goes somewhere</HeadingLink>
      </Heading>
      <div className="bg-paper rounded-lg p-4">
        <Heading level={4} size="sm">
          <HeadingLink href="/services">On the paper band</HeadingLink>
        </Heading>
      </div>
    </Specimen>
    {/* An outside link in each place it stands: running text, a heading, a button, a navy band, beside a link to this site. */}
    <Specimen name="AnyLink">
      <Text>
        An outside link, such as{' '}
        <AnyLink href="https://webaim.org/projects/million/" className={TEXT_LINK}>
          the WebAIM Million
        </AnyLink>
        , opens in a new tab and ends in the up-right arrow. A link to{' '}
        <AnyLink href="/services" className={TEXT_LINK}>
          a page of this site
        </AnyLink>{' '}
        stays in this tab and carries no arrow.
      </Text>
      <Heading level={4} size="sm">
        <HeadingLink href="https://webaim.org/projects/million/">A heading that leaves the site</HeadingLink>
      </Heading>
      <div className="flex flex-wrap items-center gap-3">
        <Button href="https://www.linkedin.com/" variant="secondary">
          Outside button
        </Button>
        <div className="bg-ink rounded-lg px-6 py-4">
          <AnyLink
            href="https://www.google.com/maps"
            className="text-orange-light text-13 font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            On a navy band
          </AnyLink>
        </div>
      </div>
    </Specimen>
    <Specimen name="Text">
      <Text size="lead">Lead text for introductions.</Text>
      <Text>Body text, the default.</Text>
      <Text size="small" tone="muted">
        Small muted text for secondary details.
      </Text>
    </Specimen>
    <Specimen name="Badge">
      <div className="flex gap-2">
        <Badge>3 weeks</Badge>
        <Badge>ongoing</Badge>
      </div>
    </Specimen>
    <Specimen name="Card">
      <Card className="max-w-sm">
        <Text>A card groups one item: a package, a town, a post.</Text>
      </Card>
    </Specimen>
    <Specimen name="Field, Input and Textarea">
      <div className="grid max-w-xl gap-6">
        <Field label="Business name" hint="As customers know it.">
          {(control) => <Input {...control} />}
        </Field>
        <Field label="Email" error="Enter an email address.">
          {(control) => <Input type="email" {...control} />}
        </Field>
        <Field label="What's bothering you?" optional>
          {(control) => <Textarea {...control} />}
        </Field>
      </div>
    </Specimen>
    <Specimen name="PhoneLink">
      <PhoneLink phone="(919) 555-0100" className="text-accent underline" />
    </Specimen>
    <Specimen name="ImagePlaceholder">
      <ImagePlaceholder label="Headshot" aspect="portrait" className="max-w-xs" />
    </Specimen>
    <Specimen name="PhoneFrame">
      <div className="bg-ink rounded-lg p-6">
        <PhoneFrame placeholder="Phone screenshot: client site, above the fold" />
      </div>
    </Specimen>
    <Specimen name="BrowserFrame">
      <BrowserFrame placeholder="Desktop screenshot" sizes="384px" className="max-w-sm" />
    </Specimen>
    <Specimen name="LiveSiteLink">
      <div className="flex flex-wrap items-center gap-6">
        <LiveSiteLink website="https://ncpsweb.com" className="text-accent focus-visible:outline-accent" />
        <div className="bg-ink rounded-lg px-6 py-4">
          <LiveSiteLink website="https://ncpsweb.com" className="text-white focus-visible:outline-white" />
        </div>
      </div>
    </Specimen>
    <Specimen name="RichText">
      <RichText data={paragraphs('Rich text from the CMS.', 'Each paragraph keeps a readable measure.')} />
    </Specimen>
    <Specimen name="Container">
      <Container className="bg-tint py-4">
        <Text size="small">Content width with side padding.</Text>
      </Container>
    </Specimen>
  </div>
);
