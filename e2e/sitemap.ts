import type { APIRequestContext } from '@playwright/test';

const LOC = /<loc>([^<]+)<\/loc>/g;

/** Every public route, from the sitemap the site publishes. */
export const sitemapPaths = async (request: APIRequestContext): Promise<string[]> => {
  const xml = await (await request.get('/sitemap.xml')).text();

  return [...xml.matchAll(LOC)].map(([, loc = '']) => new URL(loc).pathname);
};

/**
 * The routes dealt into at most `lanes` lists, each for a page of its own to
 * walk while the others walk theirs. Every route is in exactly one list, and
 * no list is empty.
 */
export const inLanes = (paths: readonly string[], lanes: number): string[][] =>
  Array.from({ length: Math.min(lanes, paths.length) }, (_, lane) =>
    paths.filter((_path, index) => index % lanes === lane)
  );
