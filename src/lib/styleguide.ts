/** `/styleguide` is a development tool; production builds serve a 404. */
export const styleguideEnabled = (nodeEnv: string | undefined = process.env.NODE_ENV): boolean =>
  nodeEnv !== 'production';
