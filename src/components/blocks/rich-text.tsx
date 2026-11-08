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
