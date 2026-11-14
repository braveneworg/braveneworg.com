import { exampleCaseStudies, exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import { examplePosts } from '@/components/blog/example-posts';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';

import sitemap from './sitemap';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { listSlugs: vi.fn() } }));
vi.mock('@/lib/repositories/ServicesRepository', () => ({ ServicesRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/CaseStudiesRepository', () => ({ CaseStudiesRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/TownsRepository', () => ({ TownsRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn() } }));

describe('sitemap', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
    vi.mocked(PagesRepository.listSlugs).mockResolvedValue([
      'home',
      'services',
      'about',
      'audit',
      'contact',
      'work',
      'privacy',
    ]);
    vi.mocked(ServicesRepository.list).mockResolvedValue([{ ...exampleServices[0], updatedAt: '' } as never]);
    vi.mocked(CaseStudiesRepository.list).mockResolvedValue(exampleCaseStudies);
    vi.mocked(TownsRepository.list).mockResolvedValue(exampleTowns.slice(0, 1));
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts.slice(0, 1));
  });

  it('lists every public route once, with absolute URLs', async () => {
    expect((await sitemap()).map(({ url }) => url)).toEqual([
      'https://braveneworg.test/',
      'https://braveneworg.test/services',
      'https://braveneworg.test/work',
      'https://braveneworg.test/audit',
      'https://braveneworg.test/contact',
      'https://braveneworg.test/blog',
      'https://braveneworg.test/about',
      'https://braveneworg.test/privacy',
      'https://braveneworg.test/services/website-audit',
      'https://braveneworg.test/work/north-carolina-pro-services',
      'https://braveneworg.test/work/mkelley33',
      'https://braveneworg.test/work/fake-four-inc',
      'https://braveneworg.test/web-design/wake-forest',
      'https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone',
    ]);
  });

  it('dates documents by their last update', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([
      { ...examplePosts[0], updatedAt: '2026-11-06T10:00:00.000Z' } as never,
    ]);

    const entry = (await sitemap()).find(({ url }) => url.endsWith('/blog/why-your-site-loses-customers-on-a-phone'));

    expect(entry?.lastModified).toBe('2026-11-06T10:00:00.000Z');
  });

  it('leaves the date out when a document has none', async () => {
    const entry = (await sitemap()).find(({ url }) => url.endsWith('/services/website-audit'));

    expect(entry).not.toHaveProperty('lastModified');
  });
});
