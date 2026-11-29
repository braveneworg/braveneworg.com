<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Axiom setup for the site's logs

Vercel keeps a function's logs for a short time and tells no one when an
error appears. A log drain sends every line to Axiom as it is written. Axiom
keeps them for 30 days, lets them be searched, and emails the owner when an
error line arrives. Sentry reports errors as issues; Axiom holds every line
around them, warnings included.

What the site writes: one JSON object per line from `src/lib/logger.ts`, an
error through `console.error`, a warning through `console.warn`. A line
looks like this:

```json
{
  "level": "error",
  "message": "Stripe webhook failed",
  "eventId": "evt_1",
  "err": { "name": "Error", "message": "…", "stack": "…" }
}
```

## What it costs

- **Vercel:** drains need Pro, which the site is on, and are billed by
  volume, $0.50 per GB, with nothing included
  (<https://vercel.com/docs/drains>). This site writes very little; expect
  cents a month.
- **Axiom:** the Personal plan is free, with no card: 500 GB a month of data
  loading, 25 GB of storage, 30 days of retention, 3 datasets, 3 monitors,
  one user, and email notifiers (<https://axiom.co/pricing>,
  <https://axiom.co/docs/reference/limits>).

## What goes to Axiom

The lines hold what the site logs, which can be what a visitor typed: a
contact message that could not be sent, the email address of a promo code
request. Axiom keeps them for 30 days. Before connecting the drain, add
Axiom to the privacy policy (`src/seed/legal.ts`) as a service that holds
server logs, in the same way it names the others.

## 1. The Axiom account

Create the account first, at <https://app.axiom.co>, on the **Personal**
plan. Axiom's pages do not say whether connecting from Vercel creates an
account or only links one, so having it already settles that.

## 2. Connect Vercel to Axiom

Axiom's documented way is its Vercel app, which installs the drain itself
(<https://axiom.co/docs/apps/vercel>).

1. Open the Axiom integration in Vercel's Marketplace:
   <https://vercel.com/integrations/axiom>. Its button is **Connect
   Account**.
2. Choose the team the site belongs to, sign in to Axiom when asked, and
   choose this project alone when Vercel asks which projects to connect.
3. Finish the flow. Axiom says logs start to flow once the project is
   linked, into a dataset named `vercel`.

The labels between **Connect Account** and the end of the flow are not in
either vendor's pages; follow what the screens ask.

## 3. Check the drain in Vercel

The drain the app installed is listed under the team's **Settings →
Drains** (<https://vercel.com/docs/drains/using-drains>).

- **Sources:** the app subscribes to `static`, `lambda`, `build`, `edge`,
  `external` and `firewall`. The site's own lines come from `lambda` (its
  functions). The others cost a little volume; leave them unless the bill
  says otherwise.
- **Environments:** Vercel offers `production` and `preview`. The site has
  no preview deployments (`vercel.json`), so either setting sends the same.
- **Sampling:** none, every line is sent. Keep it that way: a sampled-out
  error line is an alert that never comes.

## 4. See the site's lines in Axiom

After the next deploy, open the `vercel` dataset in Axiom and run this
query (APL):

```kusto
['vercel']
| where message contains '"level":"error"'
| project _time, level, message
| take 20
```

Axiom keeps the site's JSON as a string in `message` and reads it with
`parse_json(message)` (<https://axiom.co/docs/apps/vercel>):

```kusto
['vercel']
| extend line = parse_json(message)
| where line.level == "error"
| project _time, line.message, line.err, vercel.route
```

Look at the `level` column next to one of the site's error lines. Neither
vendor says how Vercel sets it, which is why the monitor below matches the
level the site wrote as well as Vercel's.

## 5. The email notifier

From <https://axiom.co/docs/monitor-data/email-notifier>:

1. Click **Notifiers** in the sidebar, then **New notifier** at the top
   right.
2. Name it ("Owner email"), and click **Email**.
3. In **Recipients**, enter the address and click **Add recipient**.
4. Click **Create**.

## 6. The monitor

A match monitor runs every minute and sends one email for each line that
matches, up to nine a run
(<https://axiom.co/docs/monitor-data/match-monitors>).

1. Click **Monitors** in the sidebar, then **New monitor**.
2. In **Monitor type**, select **Match**.
3. Name it ("Site errors").
4. Click **Add notifier** and choose the email notifier from step 5.
5. Write the query in the editor:

   ```kusto
   ['vercel']
   | where level in ("error", "fatal") or message contains '"level":"error"'
   ```

6. Click **Run**, check the preview shows error lines and nothing else, and
   click **Save**.

A match monitor cannot be created while more than 500 lines match its query
in the past 24 hours. If that ever happens, the site has a bigger problem
than the alert.

## 7. Test the whole path

A webhook call with a made-up signature is refused, and its refusal is
logged as an error ("Stripe webhook signature did not verify"). It changes
nothing.

```sh
curl -X POST https://www.braveneworg.com/api/stripe/webhook \
  -H 'stripe-signature: t=1,v1=test' -d '{}'
```

The answer is `Invalid signature`. Within a few minutes the line is in the
`vercel` dataset and the email has arrived. If the email does not come, run
the query from step 6 in Axiom: no row means the drain, a row means the
monitor or the notifier.

## Removing it

In Vercel, the Axiom integration's **Manage** page has **Settings →
Uninstall Integration**, which removes the drain. The `vercel` dataset stays
in Axiom until it is deleted there (<https://axiom.co/docs/apps/vercel>).
