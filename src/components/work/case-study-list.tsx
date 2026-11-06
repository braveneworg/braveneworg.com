import Link from 'next/link';

import { Section } from '@/components/blocks/section';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import type { CaseStudy } from '@/payload-types';

interface CaseStudyListProps {
  caseStudies: CaseStudy[];
}

export const CaseStudyList = ({ caseStudies }: CaseStudyListProps) => (
  <Section heading="Case studies">
    {caseStudies.length > 0 ? (
      <ul className="grid gap-6 md:grid-cols-2">
        {caseStudies.map(({ id, title, slug, summary }) => (
          <Card key={id} as="li">
            <Heading level={3} size="md">
              <Link href={caseStudyPath(slug)} className="hover:text-accent underline-offset-4 hover:underline">
                {title}
              </Link>
            </Heading>
            <Text size="small" tone="muted">
              {summary}
            </Text>
          </Card>
        ))}
      </ul>
    ) : (
      <Text tone="muted">Case studies are on their way.</Text>
    )}
  </Section>
);
