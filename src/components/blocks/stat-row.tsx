import { Container } from '@/components/ui/container';
import type { StatRowBlock } from '@/payload-types';

/**
 * The design's four tint cards under the hero: two across on a phone, as many
 * as fit at 200px from md up. Each value is the description (`dd`) of its
 * label (`dt`), shown value first.
 */
export const StatRow = ({ stats }: StatRowBlock) => (
  <section className="pt-7 md:pt-12">
    <Container>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] md:gap-4">
        {stats.map(({ value, label }) => (
          <div key={label} className="bg-tint flex flex-col-reverse justify-end rounded-lg p-4 md:p-6">
            <dt className="text-muted text-13 md:text-15 mt-1.5 md:mt-2">{label}</dt>
            <dd className="font-display text-accent text-26 md:text-34 leading-none font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  </section>
);
