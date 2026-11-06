import { RenderBlocks } from '@/components/blocks/render-blocks';
import { loadPage } from '@/lib/load-page';
import { HOME_SLUG } from '@/lib/routes';

export default async function Home() {
  const page = await loadPage(HOME_SLUG);

  return <RenderBlocks blocks={page.layout} />;
}
