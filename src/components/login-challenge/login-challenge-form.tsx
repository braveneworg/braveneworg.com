/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Turnstile } from '@/components/forms/turnstile';
import { Button } from '@/components/ui/button';
import { passLoginChallenge } from '@/lib/actions/pass-login-challenge';

interface LoginChallengeFormProps {
  siteKey: string;
  /** The request's CSP nonce, for the Turnstile script. */
  nonce?: string;
}

/**
 * The challenge itself: Turnstile's widget, which submits the form the moment
 * it passes. The button is for a widget that asks the visitor for a click.
 */
export const LoginChallengeForm = ({ siteKey, nonce }: LoginChallengeFormProps) => (
  <form action={passLoginChallenge} aria-label="Login challenge" className="flex max-w-xl flex-col items-start gap-6">
    <Turnstile siteKey={siteKey} nonce={nonce} submitOnSuccess />
    <Button type="submit">Continue to the login</Button>
  </form>
);
