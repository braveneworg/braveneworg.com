import { RenderBlocks } from '@/components/blocks/render-blocks';
import { AddOns } from '@/components/services/add-ons';
import { loadPage } from '@/lib/load-page';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';

export default async function ServicesPage() {
  const [page, pricing] = await Promise.all([loadPage('services'), GlobalsRepository.pricing()]);

  // The add-ons sit right after the packages; with no packages block in the
  // layout, they close the page.
  const packagesAt = page.layout.findIndex(({ blockType }) => blockType === 'packagesGrid');
  const splitAt = packagesAt === -1 ? page.layout.length : packagesAt + 1;

  return (
    <>
      <RenderBlocks blocks={page.layout.slice(0, splitAt)} />
      <AddOns addOns={pricing.addOns} />
      <RenderBlocks blocks={page.layout.slice(splitAt)} />
    </>
  );
}
