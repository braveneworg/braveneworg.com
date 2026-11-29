/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CaseStudyTeaser } from '@/components/blocks/case-study-teaser';
import { CtaBanner } from '@/components/blocks/cta-banner';
import { Hero } from '@/components/blocks/hero';
import { PackagesGrid } from '@/components/blocks/packages-grid';
import { TownsServed } from '@/components/blocks/towns-served';
import { AUDIT_BANNER, AUDIT_CTA } from '@/lib/audit-cta';
import { populated } from '@/lib/populated';
import type { CaseStudy, Service, Town } from '@/payload-types';

import { TownPlace } from './town-place';

interface TownDetailProps {
  town: Town;
  /** Every service; the page shows the featured packages. */
  services: Service[];
  /** Every town; the page links the others. */
  towns: Town[];
}

/**
 * One service-area page. Every town page has the same structure: what is the
 * town's own first (its copy and its photographs), then the packages, then
 * local proof where a case study links the town.
 */
export const TownDetail = ({ town, services, towns }: TownDetailProps) => {
  const [localProof] = populated<CaseStudy>(town.caseStudies);

  return (
    <>
      <Hero blockType="hero" heading={town.headline} subheading={town.intro} primaryCta={AUDIT_CTA} />
      <TownPlace town={town} />
      <PackagesGrid
        blockType="packagesGrid"
        heading="Packages"
        services={services.filter(({ featured }) => featured)}
        cta={{ label: 'See every package', href: '/services' }}
      />
      {localProof ? (
        <CaseStudyTeaser blockType="caseStudyTeaser" heading={`Work near ${town.name}`} caseStudy={localProof} />
      ) : null}
      <TownsServed
        blockType="townsServed"
        heading="Other towns we serve"
        towns={towns.filter(({ id }) => id !== town.id)}
      />
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
