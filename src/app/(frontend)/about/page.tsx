import { RenderBlocks } from '@/components/blocks/render-blocks';
import { Container } from '@/components/ui/container';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { loadPage } from '@/lib/load-page';

export default async function AboutPage() {
  const page = await loadPage('about');
  const splitAt = page.layout.findIndex(({ blockType }) => blockType === 'hero') + 1;

  return (
    <>
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <Container className="pt-12">
        {/* TODO: headshot pending from the owner. */}
        <ImagePlaceholder label="Headshot" aspect="portrait" className="max-w-xs" />
      </Container>
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}
