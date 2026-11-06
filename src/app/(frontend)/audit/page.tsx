import { headers } from 'next/headers';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { AuditForm } from '@/components/forms/audit-form';
import { Container } from '@/components/ui/container';
import { auditSource } from '@/lib/audit-source';
import { loadPage } from '@/lib/load-page';

export default async function AuditPage({ searchParams }: PageProps<'/audit'>) {
  const [page, query, requestHeaders] = await Promise.all([loadPage('audit'), searchParams, headers()]);

  return (
    <>
      <RenderBlocks blocks={page.layout} />
      <Container className="pb-20">
        <AuditForm
          source={auditSource(query, requestHeaders.get('referer'))}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''}
          nonce={requestHeaders.get('x-nonce') ?? undefined}
        />
      </Container>
    </>
  );
}
