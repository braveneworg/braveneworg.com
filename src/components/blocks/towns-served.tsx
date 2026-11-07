import Link from 'next/link';

import { populated } from '@/lib/populated';
import { townPath } from '@/lib/routes';
import type { Town, TownsServedBlock } from '@/payload-types';

import { Section } from './section';

export const TownsServed = ({ heading, intro, towns }: TownsServedBlock) => (
  <Section heading={heading} intro={intro}>
    <ul className="flex flex-wrap gap-3">
      {populated<Town>(towns).map(({ id, name, slug }) => (
        <li key={id}>
          <Link
            href={townPath(slug)}
            className="border-line text-ink hover:border-accent hover:text-accent focus-visible:outline-accent inline-flex min-h-11 items-center rounded-full border px-5 font-semibold focus-visible:outline-2"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  </Section>
);
