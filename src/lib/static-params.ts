/**
 * Never a real slug: `formatSlug` strips underscores, so no document can have
 * it and the page reaches `notFound()`.
 */
export const PLACEHOLDER_PARAM = '__placeholder__';

/**
 * `generateStaticParams` output for one dynamic segment. Cache Components
 * requires at least one entry, so an empty list becomes one placeholder (the
 * pattern `generate-static-params.md` documents under "With Cache Components").
 */
export const staticParams = <TKey extends string>(key: TKey, slugs: string[]): Record<TKey, string>[] =>
  (slugs.length > 0 ? slugs : [PLACEHOLDER_PARAM]).map((slug) => ({ [key]: slug }) as Record<TKey, string>);
