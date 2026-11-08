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
const layout = (): string => readFileSync(join(import.meta.dirname, '(payload)', 'layout.tsx'), 'utf-8');

describe('the Payload admin layout', () => {
  it('allows the admin to block, as the frontend layout does', () => {
    expect(layout()).toContain('export const instant = false');
  });

  // Payload reads the clock while rendering, which Cache Components refuses
  // during a prerender ("the unstable value Date.now()"). Waiting for the
  // request first means the admin is never prerendered at all.
  it('renders only at request time', () => {
    expect(layout()).toMatch(/import \{ connection \} from 'next\/server'[\s\S]*await connection\(\)/);
  });
});
