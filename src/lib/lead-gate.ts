import 'server-only';

import { headers } from 'next/headers';

import type { z } from 'zod';

import { clientIp } from '@/lib/client-ip';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { type FormState, HONEYPOT_FIELD } from '@/lib/validation/form-fields';

const CHECK_FIELDS = 'Check the highlighted fields.';

/** What a form does with a submission that carried no Turnstile token (JavaScript off). */
export type UnverifiedPolicy = 'keep' | 'refuse';

/** The token field, as `TURNSTILE_TOKEN_FIELD` names it and `leadFormFields` declares it. */
interface Submission {
  turnstileToken?: string | undefined;
}

export interface LeadGateOptions<TField extends string, TData extends Submission> {
  /** The form's schema; it must carry `leadFormFields`. */
  schema: z.ZodType<TData, unknown>;
  /** The fields the form shows, so only their errors are returned. */
  fields: readonly TField[];
  unverified: UnverifiedPolicy;
  messages: {
    tooMany: string;
    notAPerson: string;
  };
}

export type GateOutcome<TField extends string, TData> =
  /** The gate has an answer for the visitor; the action returns it as is. */
  | { kind: 'answered'; state: FormState<TField> }
  /** The submission may go ahead. `verified` is false only under the `keep` policy. */
  | { kind: 'accepted'; data: TData; verified: boolean };

const answered = <TField extends string>(state: FormState<TField>): { kind: 'answered'; state: FormState<TField> } => ({
  kind: 'answered',
  state,
});

/**
 * The path every lead takes from form data to a Verified submission: parse,
 * honeypot, rate limit, Turnstile. A filled honeypot is told it succeeded so a
 * bot has nothing to learn. The rate limit is checked before Cloudflare is
 * asked, so a flood never becomes a flood of verify calls. What an unverified
 * submission means is the form's decision, passed in as its policy.
 */
export const receiveSubmission = async <TField extends string, TData extends Submission>(
  formData: FormData,
  { schema, fields, unverified, messages }: LeadGateOptions<TField, TData>
): Promise<GateOutcome<TField, TData>> => {
  const result = schema.safeParse(Object.fromEntries(formData));

  if (!result.success) {
    if (result.error.issues.some(({ path }) => path[0] === HONEYPOT_FIELD)) {
      return answered({ success: true });
    }

    const shown: ReadonlySet<string> = new Set(fields);
    // The first message per field, for the fields the form shows.
    const fieldErrors = Object.fromEntries(
      result.error.issues
        .map(({ path, message }) => [String(path[0]), message] as const)
        .filter(([field]) => shown.has(field))
        .reverse()
    ) as Partial<Record<TField, string>>;

    return answered({ success: false, error: CHECK_FIELDS, fieldErrors });
  }

  const requestHeaders = await headers();

  if (!RateLimiter.check(clientIp(requestHeaders)).allowed) {
    return answered({ success: false, error: messages.tooMany });
  }

  const { turnstileToken: token } = result.data;

  if (!token) {
    return unverified === 'keep'
      ? { kind: 'accepted', data: result.data, verified: false }
      : answered({ success: false, error: messages.notAPerson });
  }

  if (!(await TurnstileService.verifySubmission(token, requestHeaders))) {
    return answered({ success: false, error: messages.notAPerson });
  }

  return { kind: 'accepted', data: result.data, verified: true };
};

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
export const logLeadError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the visitor still gets the form's error.
  }
};
