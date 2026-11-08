import { z } from 'zod';

/** The challenge form carries one thing: the token Turnstile wrote into it. */
export const loginChallengeSchema = z.object({ turnstileToken: z.string().trim().min(1) });

export type LoginChallengeInput = z.infer<typeof loginChallengeSchema>;
