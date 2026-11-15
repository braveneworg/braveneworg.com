import type { APIRequestContext } from '@playwright/test';

const LOC = /<loc>([^<]+)<\/loc>/g;

/** Every public route, from the sitemap the site publishes. */
export const sitemapPaths = async (request: APIRequestContext): Promise<string[]> => {
  const xml = await (await request.get('/sitemap.xml')).text();

  return [...xml.matchAll(LOC)].map(([, loc = '']) => new URL(loc).pathname);
};
