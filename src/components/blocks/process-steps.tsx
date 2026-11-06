import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import type { ProcessStepsBlock } from '@/payload-types';

import { Section } from './section';

export const ProcessSteps = ({ heading, steps }: ProcessStepsBlock) => (
  <Section heading={heading} tone="tint">
    <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(({ title, description }, index) => (
        <li key={title} className="flex flex-col gap-3">
          <span
            aria-hidden="true"
            className="bg-ink font-display flex size-10 items-center justify-center rounded-full font-extrabold text-white"
          >
            {index + 1}
          </span>
          <Heading level={3} size="sm">
            {title}
          </Heading>
          {description ? (
            <Text size="small" tone="muted">
              {description}
            </Text>
          ) : null}
        </li>
      ))}
    </ol>
  </Section>
);
