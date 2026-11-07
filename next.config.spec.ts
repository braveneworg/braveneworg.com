import nextConfig from './next.config';

/**
 * The `<meta name="robots">` tag in `src/app/layout.tsx` only reaches crawlers
 * that fetch and parse HTML. The `X-Robots-Tag` response header covers every
 * response the server sends — pages, images, feeds, API routes — so a bot
 * that never renders the page still gets the instruction.
 */
const resolveHeaders = async (): Promise<Awaited<ReturnType<NonNullable<typeof nextConfig.headers>>>> => {
  if (typeof nextConfig.headers !== 'function') {
    throw new Error('next.config.ts must define headers()');
  }

  return nextConfig.headers();
};

describe('next.config headers', () => {
  it('applies a rule to every path', async () => {
    const rules = await resolveHeaders();

    expect(rules.map(({ source }) => source)).toContain('/:path*');
  });

  it('tells crawlers not to index or follow on every response', async () => {
    const rules = await resolveHeaders();
    const everyPath = rules.find(({ source }) => source === '/:path*');

    expect(everyPath?.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  });
});
