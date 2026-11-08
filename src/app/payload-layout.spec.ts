import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The admin reads cookies and the database on every request, so it can never
 * be prerendered. Cache Components' blocking-route check looks only for an
 * `instant = false` in the route's tree and ignores the validation level, so
 * without one every admin page raises "Blocking Route" in the dev overlay.
 * The file is Payload's scaffold; this spec keeps the line if it is ever
 * regenerated.
 */
describe('the Payload admin layout', () => {
  it('allows the admin to block, as the frontend layout does', () => {
    const layout = readFileSync(join(import.meta.dirname, '(payload)', 'layout.tsx'), 'utf-8');

    expect(layout).toContain('export const instant = false');
  });
});
