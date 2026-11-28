/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Container } from '@/components/ui/container';
import type { ComparisonTableBlock } from '@/payload-types';

/**
 * The heading is the table's caption, and the first column heading labels the
 * row headings. Cells wrap on a narrow screen rather than scrolling sideways.
 */
export const ComparisonTable = ({ heading, columns, rows }: ComparisonTableBlock) => (
  <section className="pt-9 md:pt-18">
    <Container>
      <table className="w-full border-collapse text-left">
        <caption className="font-display text-ink text-28 md:text-40 mb-4.5 text-left leading-[1.1] font-extrabold tracking-[-0.02em] md:mb-7 md:leading-[1.05]">
          {heading}
        </caption>
        <thead>
          <tr className="border-ink border-b-2">
            {columns.map((column) => (
              <th key={column} scope="col" className="py-3 pr-4 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, values }) => (
            <tr key={label} className="border-line border-b">
              <th scope="row" className="font-display py-3 pr-4 font-bold">
                {label}
              </th>
              {columns.slice(1).map((column, index) => (
                <td key={column} className="text-muted py-3 pr-4">
                  {values.at(index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Container>
  </section>
);
