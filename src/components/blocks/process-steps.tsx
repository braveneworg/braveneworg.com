/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { BlockIcon } from '@/components/ui/block-icon';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { ProcessStepsBlock } from '@/payload-types';

import { Section } from './section';

/**
 * The chosen board's strip: each step on a 2px rule, the first in the darker orange,
 * with "Step N" beside its icon, then the title and what happens. Two across
 * on a phone, as many as fit at 220px from md up. A real sequence, so it is
 * numbered.
 */
export const ProcessSteps = ({ heading, steps }: ProcessStepsBlock) => (
  <Section heading={heading}>
    <ol className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-x-8 md:gap-y-6">
      {steps.map(({ title, description, icon }, index) => (
        <li
          key={title}
          className={cn(
            'flex flex-col gap-1.5 border-t-2 pt-3 md:gap-2 md:pt-4.5',
            index === 0 ? 'border-t-orange-deep' : 'border-t-line'
          )}
        >
          <span className="text-muted text-13 flex items-center gap-2 font-semibold md:gap-2.5 md:text-sm">
            <BlockIcon name={icon} size={18} className="text-ink md:size-5" />
            Step {index + 1}
          </span>
          <Heading level={3} size="sm" className="text-17 md:text-xl">
            {title}
          </Heading>
          {description ? (
            <Text size="small" tone="muted" className="text-13 md:text-15">
              {description}
            </Text>
          ) : null}
        </li>
      ))}
    </ol>
  </Section>
);
