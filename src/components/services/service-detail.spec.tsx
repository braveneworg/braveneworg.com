/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { exampleServices } from '@/components/blocks/example-docs';

import { ServiceDetail } from './service-detail';

const byslug = (slug: string): (typeof exampleServices)[number] => {
  const service = exampleServices.find((candidate) => candidate.slug === slug);

  if (service === undefined) {
    throw new Error(`no example service ${slug}`);
  }

  return service;
};

describe('ServiceDetail', () => {
  it('opens on the navy band with the price and timeline on one line', () => {
    render(<ServiceDetail service={byslug('rebuild')} />);

    expect(screen.getByText('from $8,500 · 4–6 weeks').closest('section')).toHaveClass('bg-ink');
  });

  it('lists what is included as tint cards', () => {
    render(<ServiceDetail service={byslug('rebuild')} />);

    expect(screen.getByRole('list', { name: "What's included" }).firstElementChild).toHaveClass('bg-tint');
  });

  it('shows the tiers of a plan that has them instead of one price', () => {
    render(<ServiceDetail service={byslug('care-plan')} />);

    expect(screen.getByRole('list', { name: 'Care Plan tiers' })).toHaveTextContent('Essential$149/mo');
  });

  it('says who the package is for', () => {
    render(
      <ServiceDetail service={{ ...byslug('rebuild'), whoFor: 'Businesses with a site that no longer works.' }} />
    );

    expect(screen.getByRole('region', { name: "Who it's for" })).toHaveTextContent(
      'Businesses with a site that no longer works.'
    );
  });

  it('leaves out who it is for when the field is empty', () => {
    render(<ServiceDetail service={{ ...byslug('rebuild'), whoFor: null }} />);

    expect(screen.queryByRole('region', { name: "Who it's for" })).not.toBeInTheDocument();
  });

  it('leaves out the included list when there is none', () => {
    render(<ServiceDetail service={{ ...byslug('rebuild'), included: [] }} />);

    expect(screen.queryByRole('list', { name: "What's included" })).not.toBeInTheDocument();
  });

  it('ends with the audit CTA', () => {
    render(<ServiceDetail service={byslug('rebuild')} />);

    expect(screen.getAllByRole('link', { name: 'Request a website audit' }).at(-1)).toHaveAttribute('href', '/audit');
  });
});
