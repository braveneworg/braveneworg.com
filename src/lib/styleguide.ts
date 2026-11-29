/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** `/styleguide` is a development tool; production builds serve a 404. */
export const styleguideEnabled = (nodeEnv: string | undefined = process.env.NODE_ENV): boolean =>
  nodeEnv !== 'production';
