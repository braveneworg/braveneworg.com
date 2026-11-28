/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PLAN_PRICES, PRICE_FIELDS, priceToken, resolvePriceTokens } from './price-tokens';

const PRICES = { ...PLAN_PRICES, auditPrice: 300, carePlanEssentialPrice: 149.5 };

describe('priceToken', () => {
  it('is the price field in double braces', () => {
    expect(priceToken('auditPrice')).toBe('{{auditPrice}}');
  });
});

describe('PLAN_PRICES', () => {
  it('prices every field', () => {
    expect(Object.keys(PLAN_PRICES)).toEqual([...PRICE_FIELDS]);
  });
});

describe('resolvePriceTokens', () => {
  it('writes a token as its price in dollars', () => {
    expect(resolvePriceTokens('A website audit is {{auditPrice}}.', PRICES)).toBe('A website audit is $300.');
  });

  it('writes thousands with a comma, as the site’s copy does', () => {
    expect(resolvePriceTokens('from {{launchSitePrice}}', PRICES)).toBe('from $4,500');
  });

  it('keeps the cents of a price that has them', () => {
    expect(resolvePriceTokens('{{carePlanEssentialPrice}}/mo', PRICES)).toBe('$149.50/mo');
  });

  it('resolves every token in one string', () => {
    expect(resolvePriceTokens('{{rebuildPrice}} or {{growthSitePrice}}, then {{carePlanPlusPrice}}/mo', PRICES)).toBe(
      '$8,500 or $14,000, then $299/mo'
    );
  });

  it('reads a token typed with spaces inside the braces', () => {
    expect(resolvePriceTokens('{{ auditPrice }}', PRICES)).toBe('$300');
  });

  // A misspelt token stays on the page as written, where the owner will see it.
  it('leaves an unknown token as written', () => {
    expect(resolvePriceTokens('{{auditPrcie}}', PRICES)).toBe('{{auditPrcie}}');
  });

  it('leaves a token as written when its price is not set', () => {
    expect(resolvePriceTokens('{{auditPrice}}', { ...PRICES, auditPrice: null })).toBe('{{auditPrice}}');
  });

  it('resolves tokens at any depth of a document, rich text included', () => {
    const doc = {
      title: 'Services',
      order: 2,
      featured: true,
      hero: null,
      layout: [
        { blockType: 'faq', items: [{ question: 'What does an audit cost?', answer: '{{auditPrice}}.' }] },
        { blockType: 'richText', content: { root: { children: [{ type: 'text', text: 'From {{rebuildPrice}}.' }] } } },
      ],
    };

    expect(resolvePriceTokens(doc, PRICES)).toEqual({
      title: 'Services',
      order: 2,
      featured: true,
      hero: null,
      layout: [
        { blockType: 'faq', items: [{ question: 'What does an audit cost?', answer: '$300.' }] },
        { blockType: 'richText', content: { root: { children: [{ type: 'text', text: 'From $8,500.' }] } } },
      ],
    });
  });

  it('never changes the document it was given', () => {
    const doc = { price: '{{auditPrice}}' };

    resolvePriceTokens(doc, PRICES);

    expect(doc).toEqual({ price: '{{auditPrice}}' });
  });

  it('returns null for a document that was not found', () => {
    expect(resolvePriceTokens(null, PRICES)).toBeNull();
  });
});
