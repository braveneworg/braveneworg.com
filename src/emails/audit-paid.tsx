/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

import { EmailShell } from './email-shell';

interface AuditPaidEmailProps extends AuditEmailRequest {
  /** What was paid, in US dollars. */
  amount: number;
}

/** To the requester, from the webhook: paid, and the two-day promise in writing. */
export const AuditPaidEmail = ({ businessName, websiteUrl, contactName, amount }: AuditPaidEmailProps) => (
  <EmailShell preview="Your website audit is confirmed">
    <Heading as="h1">Your audit is confirmed</Heading>
    <Text>Hi {contactName},</Text>
    <Text>
      Your {formatUsd(amount)} payment for the {businessName} website audit went through. You will get a recorded video
      of {websiteUrl} within 2 business days: mobile experience, speed, accessibility, local SEO, and one clear fix
      list.
    </Text>
    <Text>Stripe sends your receipt separately.</Text>
  </EmailShell>
);
