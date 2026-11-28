/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export const OG_SIZE = { width: 1200, height: 630 };

interface OgCardProps {
  /** The section, e.g. "Services" or "Case study". */
  eyebrow: string;
  title: string;
}

// `next/og` renders with Satori, which reads only the `style` prop: no
// stylesheet, no Tailwind. The values are the Blueprint tokens from
// `globals.css`. This is the one place in the app with inline styles.
export const OgCard = ({ eyebrow, title }: OgCardProps) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      width: '100%',
      height: '100%',
      padding: 80,
      background: '#0B2545',
      color: '#FFFFFF',
      fontFamily: 'Manrope',
    }}
  >
    <div style={{ display: 'flex', fontSize: 32, color: '#EEF3FB' }}>{eyebrow}</div>
    <div style={{ display: 'flex', fontSize: 72, lineHeight: 1.1, fontWeight: 800 }}>{title}</div>
    <div style={{ display: 'flex', alignItems: 'center', fontSize: 32 }}>
      <div style={{ width: 48, height: 8, marginRight: 24, background: '#F97316' }} />
      Brave New Org, LLC
    </div>
  </div>
);
