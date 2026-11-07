import { Container } from '@/components/ui/container';
import { RichText } from '@/components/ui/rich-text';
import type { RichTextBlock } from '@/payload-types';

export const RichTextContent = ({ content }: RichTextBlock) => (
  <section className="py-12 sm:py-16">
    <Container>
      <RichText data={content} />
    </Container>
  </section>
);
