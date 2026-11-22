import type { LeadSource } from '@/lib/validation/form-fields';

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

/**
 * Where a lead came from: the UTM parameters of the landing URL and the
 * `referer` header. Only the values present are kept; the schema bounds
 * their length when the form is submitted.
 */
export const leadSource = (searchParams: SearchParams, referrer: string | null): LeadSource => {
  const { utm_source, utm_medium, utm_campaign, utm_term, utm_content } = searchParams;
  const values: LeadSource = {
    utm_source: first(utm_source),
    utm_medium: first(utm_medium),
    utm_campaign: first(utm_campaign),
    utm_term: first(utm_term),
    utm_content: first(utm_content),
    referrer: referrer ?? undefined,
  };

  return Object.fromEntries(Object.entries(values).filter(([, value]) => value));
};
