/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';

import { JsonLd } from './json-ld';

describe('JsonLd', () => {
  it('renders the data as a JSON-LD script with the CSP nonce', () => {
    const { container } = render(<JsonLd data={{ '@type': 'Thing', name: 'Brave New Org, LLC' }} nonce="n0nce" />);
    const script = container.querySelector('script');

    expect({
      type: script?.getAttribute('type'),
      nonce: script?.getAttribute('nonce'),
      json: JSON.parse(script?.textContent ?? ''),
    }).toEqual({
      type: 'application/ld+json',
      nonce: 'n0nce',
      json: { '@type': 'Thing', name: 'Brave New Org, LLC' },
    });
  });

  // A CMS value containing `</script>` must not be able to close the tag.
  it('escapes < so no value can end the script early', () => {
    const { container } = render(<JsonLd data={{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }} />);

    expect(container.querySelector('script')?.textContent).not.toContain('</script>');
  });

  it('still parses back to the same data after escaping', () => {
    const { container } = render(<JsonLd data={{ '@type': 'Thing', name: '</script>' }} />);

    expect(JSON.parse(container.querySelector('script')?.textContent ?? '')).toEqual({
      '@type': 'Thing',
      name: '</script>',
    });
  });

  it('renders a list of graphs as one array', () => {
    const { container } = render(<JsonLd data={[{ '@type': 'A' }, { '@type': 'B' }]} />);

    expect(JSON.parse(container.querySelector('script')?.textContent ?? '')).toHaveLength(2);
  });
});
