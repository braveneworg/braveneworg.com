import { Container } from '@/components/ui/container';
import type { StatRowBlock } from '@/payload-types';

/** Each value is the description (`dd`) of its label (`dt`); shown value first. */
export const StatRow = ({ stats }: StatRowBlock) => (
  <section className="bg-tint py-10">
    <Container>
      <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1">
            <dt className="text-muted">{label}</dt>
            <dd className="font-display text-ink text-2xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  </section>
);
