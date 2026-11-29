/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Container } from '@/components/ui/container';
import { RichText } from '@/components/ui/rich-text';
import type { RichTextBlock } from '@/payload-types';

export const RichTextContent = ({ content }: RichTextBlock) => (
  <section className="pt-9 md:pt-18">
    <Container>
      <RichText data={content} />
    </Container>
  </section>
);
