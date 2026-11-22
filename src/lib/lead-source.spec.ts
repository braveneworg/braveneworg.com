import { leadSource } from './lead-source';

describe('leadSource', () => {
  it('keeps the UTM parameters of the landing URL and the referrer', () => {
    expect(
      leadSource({ utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'fall', page: '2' }, 'https://google.com/')
    ).toEqual({ utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'fall', referrer: 'https://google.com/' });
  });

  it('takes the first value of a parameter given twice', () => {
    expect(leadSource({ utm_term: ['web design', 'websites'] }, null)).toEqual({ utm_term: 'web design' });
  });

  it('is empty for a visitor who came with neither', () => {
    expect(leadSource({}, null)).toEqual({});
  });
});
