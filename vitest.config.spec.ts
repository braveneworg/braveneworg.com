/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ViteUserConfig } from 'vitest/config';

import { parseThresholdsFromConfig } from './scripts/coverage-gate';
import vitestConfig, { COVERAGE_SOURCE_GLOB, coverageInclude } from './vitest.config';

/**
 * The coverage gate has two halves that must agree: the `coverage` block Vitest
 * actually resolves, and the TEXT of this same file that `scripts/coverage-gate.ts`
 * greps for the four thresholds. This spec imports the config as a MODULE — so
 * every assertion below is about the object Vitest really runs with, not a
 * string that happens to look right.
 */
const REPO_ROOT = import.meta.dirname;

type CoverageOptions = NonNullable<NonNullable<ViteUserConfig['test']>['coverage']>;

const resolveCoverage = (): CoverageOptions => {
  const coverage = vitestConfig({ command: 'serve', mode: 'test' }).test?.coverage;

  if (coverage === undefined) {
    throw new Error('vitest.config.ts resolved with no test.coverage block');
  }

  return coverage;
};

const resolveExclude = (): readonly string[] => {
  const { exclude } = resolveCoverage();

  if (exclude === undefined) {
    throw new Error('vitest.config.ts resolved with no coverage.exclude array');
  }

  return exclude;
};

const resolveInclude = (): readonly string[] => {
  const { include } = resolveCoverage();

  if (include === undefined) {
    throw new Error('vitest.config.ts resolved with no coverage.include array');
  }

  return include;
};

/**
 * The set of files the coverage report actually measures: the source glob
 * minus `coverage.exclude`, resolved against the real working tree. The glob
 * is read from the root here; `coverage.include` is the same glob with the
 * root written in front, which is how Vitest has to be given it.
 */
const measuredFiles = (exclude: readonly string[]): readonly string[] =>
  globSync(COVERAGE_SOURCE_GLOB, { cwd: REPO_ROOT, exclude: [...exclude] }).sort();

describe('coverage.thresholds', () => {
  // Exact values, not `toBeGreaterThanOrEqual`. RAISING THE BAR IS MEANT TO FAIL
  // THIS TEST: the number lives in three places — here, in `COVERAGE_METRICS.md`,
  // and in the prose of the docs — and a green suite after a one-sided bump is
  // how those drift apart. Failing here is the reminder to edit the others.
  it('is 95 on all four metrics', () => {
    expect(resolveCoverage().thresholds).toEqual({
      lines: 95,
      functions: 95,
      branches: 95,
      statements: 95,
    });
  });

  // The real invariant. `scripts/coverage-gate.ts` never imports this config; it
  // reads the file as TEXT and regexes the four numbers out of it. A refactor
  // that keeps the object valid but breaks the parse — a nested object, a spread,
  // a shared constant — leaves the gate enforcing whatever it last managed to
  // read. This is the only assertion that runs both halves against each other.
  it('is read identically by the text parser and by Vitest', () => {
    const fromText = parseThresholdsFromConfig(readFileSync(join(REPO_ROOT, 'vitest.config.ts'), 'utf-8'));

    expect(fromText).toEqual(resolveCoverage().thresholds);
  });
});

describe('coverage.include', () => {
  // Load-bearing, and it has been deleted once already (cf1cce4). WITHOUT it the
  // v8 provider reports only the files a test loaded, so an untested module is
  // ABSENT from the report rather than counted as 0% — and every threshold above
  // becomes unfailable. `scripts/coverage-gate-fixture.spec.ts` proves that
  // failure mode end-to-end against a real child `vitest --coverage`.
  it('names the first-party source set', () => {
    expect(COVERAGE_SOURCE_GLOB).toBe('src/**/*.{ts,tsx}');
  });

  // Vitest matches the glob against each file's absolute path and lets it begin
  // anywhere in it, so a bare `src/**` also matches `…/fix-csp-object-src/
  // next.config.ts`. `scripts/coverage-gate-fixture.spec.ts` runs a real child
  // in such a checkout; these pin the shape that run depends on.
  it('starts the glob at the root it is given', () => {
    expect(coverageInclude('/work/site')).toEqual(['/work/site/src/**/*.{ts,tsx}']);
  });

  it('escapes what a glob would read as syntax in the root', () => {
    expect(coverageInclude('/work/site (copy) [2]')).toEqual([String.raw`/work/site \(copy\) \[2\]/src/**/*.{ts,tsx}`]);
  });

  it('is anchored at this checkout in the config Vitest runs with', () => {
    expect(resolveInclude()).toEqual(coverageInclude(REPO_ROOT));
  });
});

describe('coverage.exclude', () => {
  it('has no duplicate entries', () => {
    const exclude = resolveExclude();
    const duplicates = exclude.filter((entry, index) => exclude.indexOf(entry) !== index);

    expect(duplicates).toEqual([]);
  });

  /**
   * Globs that match nothing in the tree today and are kept anyway, because the
   * thing they guard against is a file someone is likely to add tomorrow.
   * Anything NOT listed here has to earn its place by removing a real file.
   */
  const GUARD_GLOBS: ReadonlySet<string> = new Set([
    // `src/**/*.{ts,tsx}` matches a `.d.ts`, and an ambient declaration has no
    // executable statements to cover — it would land in the report as an
    // unfixable 0%.
    '**/*.d.ts',
    // `src/types/**` is where type-only modules go. Same reasoning as above,
    // pre-empted for the directory rather than the extension.
    '**/types/**',
    // `src/components/ui/` is where the design-system primitives live. The
    // template's shadcn set is gone and the Blueprint primitives have not
    // landed yet; once they do, this entry removes real files and can leave
    // this list.
    'src/components/ui/**',
  ]);

  // `coverage.include` is `src/**/*.{ts,tsx}` and Vitest 4's
  // `coverageConfigDefaults.exclude` is `[]`, so nothing is inherited: an entry
  // that cannot match a `.ts`/`.tsx` file under `src/` excludes nothing from
  // anything. Such entries read as protection that isn't there.
  it('contains no entry that neither removes a file nor guards a future one', () => {
    const everySourceFile = globSync(COVERAGE_SOURCE_GLOB, { cwd: REPO_ROOT });

    const inert = resolveExclude().filter((entry) => {
      if (GUARD_GLOBS.has(entry)) {
        return false;
      }

      return globSync(COVERAGE_SOURCE_GLOB, { cwd: REPO_ROOT, exclude: [entry] }).length === everySourceFile.length;
    });

    expect(inert).toEqual([]);
  });
});

describe('the measured source set', () => {
  // Pinned deliberately. Adding a source file under `src/` puts it here, and a
  // new file with no spec drags the headline number down — that should be a
  // visible edit to this list, made on purpose, not a silent coverage drop
  // discovered in CI.
  it('is exactly the first-party modules with specs', () => {
    expect(measuredFiles(resolveExclude())).toEqual([
      'src/app/(frontend)/[slug]/page.tsx',
      'src/app/(frontend)/api/exit-preview/route.ts',
      'src/app/(frontend)/api/preview/route.ts',
      'src/app/(frontend)/api/stripe/webhook/route.ts',
      'src/app/(frontend)/audit/page.tsx',
      'src/app/(frontend)/audit/pay/[token]/page.tsx',
      'src/app/(frontend)/blog/[slug]/page.tsx',
      'src/app/(frontend)/blog/feed.xml/route.ts',
      'src/app/(frontend)/blog/page.tsx',
      'src/app/(frontend)/contact/page.tsx',
      'src/app/(frontend)/error.tsx',
      'src/app/(frontend)/estimate/[token]/page.tsx',
      'src/app/(frontend)/invoice/[token]/page.tsx',
      'src/app/(frontend)/login-challenge/failed/page.tsx',
      'src/app/(frontend)/login-challenge/page.tsx',
      'src/app/(frontend)/not-found.tsx',
      'src/app/(frontend)/page.tsx',
      'src/app/(frontend)/quote/page.tsx',
      'src/app/(frontend)/services/[slug]/page.tsx',
      'src/app/(frontend)/services/page.tsx',
      'src/app/(frontend)/sitemap.ts',
      'src/app/(frontend)/styleguide/page.tsx',
      'src/app/(frontend)/web-design/[town]/page.tsx',
      'src/app/(frontend)/work/[slug]/page.tsx',
      'src/app/(frontend)/work/page.tsx',
      'src/app/global-error.tsx',
      'src/app/robots.ts',
      'src/blocks/caseStudyTeaser/config.ts',
      'src/blocks/comparisonTable/config.ts',
      'src/blocks/ctaBanner/config.ts',
      'src/blocks/faq/config.ts',
      'src/blocks/hero/config.ts',
      'src/blocks/index.ts',
      'src/blocks/packagesGrid/config.ts',
      'src/blocks/processSteps/config.ts',
      'src/blocks/profile/config.ts',
      'src/blocks/quoteBand/config.ts',
      'src/blocks/richText/config.ts',
      'src/blocks/statRow/config.ts',
      'src/blocks/testimonials/config.ts',
      'src/blocks/townsServed/config.ts',
      'src/collections/AuditRequests.ts',
      'src/collections/CaseStudies.ts',
      'src/collections/Categories.ts',
      'src/collections/DocumentNumbers.ts',
      'src/collections/Estimates.ts',
      'src/collections/Invoices.ts',
      'src/collections/Media.ts',
      'src/collections/Pages.ts',
      'src/collections/Posts.ts',
      'src/collections/PromoCodes.ts',
      'src/collections/QuoteRequests.ts',
      'src/collections/Services.ts',
      'src/collections/Testimonials.ts',
      'src/collections/Towns.ts',
      'src/collections/Users.ts',
      'src/collections/WaitlistEntries.ts',
      'src/components/admin/document-actions.tsx',
      'src/components/admin/document-questions.tsx',
      'src/components/analytics.tsx',
      'src/components/blocks/case-study-teaser.example.ts',
      'src/components/blocks/case-study-teaser.tsx',
      'src/components/blocks/comparison-table.example.ts',
      'src/components/blocks/comparison-table.tsx',
      'src/components/blocks/cta-banner.example.ts',
      'src/components/blocks/cta-banner.tsx',
      'src/components/blocks/example-docs.ts',
      'src/components/blocks/faq.example.ts',
      'src/components/blocks/faq.tsx',
      'src/components/blocks/hero.example.ts',
      'src/components/blocks/hero.tsx',
      'src/components/blocks/packages-grid.example.ts',
      'src/components/blocks/packages-grid.tsx',
      'src/components/blocks/process-steps.example.ts',
      'src/components/blocks/process-steps.tsx',
      'src/components/blocks/profile.example.ts',
      'src/components/blocks/profile.tsx',
      'src/components/blocks/quote-band.example.ts',
      'src/components/blocks/quote-band.tsx',
      'src/components/blocks/render-blocks.tsx',
      'src/components/blocks/rich-text.example.ts',
      'src/components/blocks/rich-text.tsx',
      'src/components/blocks/section.tsx',
      'src/components/blocks/site-quote-band.tsx',
      'src/components/blocks/stat-row.example.ts',
      'src/components/blocks/stat-row.tsx',
      'src/components/blocks/testimonials.example.ts',
      'src/components/blocks/testimonials.tsx',
      'src/components/blocks/towns-served.example.ts',
      'src/components/blocks/towns-served.tsx',
      'src/components/blog/example-posts.ts',
      'src/components/blog/post-byline.tsx',
      'src/components/blog/post-detail.tsx',
      'src/components/contact/contact-channels.tsx',
      'src/components/forms/audit-checkout.tsx',
      'src/components/forms/audit-form.tsx',
      'src/components/forms/audits-full.tsx',
      'src/components/forms/contact-form.tsx',
      'src/components/forms/field-errors.ts',
      'src/components/forms/honeypot-field.tsx',
      'src/components/forms/lead-form.tsx',
      'src/components/forms/other-channels.tsx',
      'src/components/forms/promo-code-field.tsx',
      'src/components/forms/promo-code-request-form.tsx',
      'src/components/forms/quote-form.tsx',
      'src/components/forms/stripe-loader.ts',
      'src/components/forms/turnstile.tsx',
      'src/components/forms/waitlist-form.tsx',
      'src/components/google-analytics.tsx',
      'src/components/invoicing/document-sheet.tsx',
      'src/components/invoicing/estimate-detail.tsx',
      'src/components/invoicing/invoice-checkout.tsx',
      'src/components/invoicing/invoice-detail.tsx',
      'src/components/invoicing/invoice-payment.tsx',
      'src/components/invoicing/invoice-promo-code.tsx',
      'src/components/invoicing/print-button.tsx',
      'src/components/key-event-clicks.tsx',
      'src/components/layout/audits-full-intercept.tsx',
      'src/components/layout/brand-link.tsx',
      'src/components/layout/consent-banner.tsx',
      'src/components/layout/consent-settings-button.tsx',
      'src/components/layout/main-nav.tsx',
      'src/components/layout/mobile-action-bar.tsx',
      'src/components/layout/mobile-menu.tsx',
      'src/components/layout/outside-link-tips.tsx',
      'src/components/layout/page-end.tsx',
      'src/components/layout/site-footer.tsx',
      'src/components/layout/site-header.tsx',
      'src/components/layout/skip-link.tsx',
      'src/components/live-preview/preview-bar.tsx',
      'src/components/live-preview/refresh-route-on-save.tsx',
      'src/components/login-challenge/login-challenge-failed.tsx',
      'src/components/login-challenge/login-challenge-form.tsx',
      'src/components/media-image.tsx',
      'src/components/seo/json-ld.tsx',
      'src/components/seo/page-json-ld.tsx',
      'src/components/services/add-ons.tsx',
      'src/components/services/service-detail.tsx',
      'src/components/styleguide/block-gallery.tsx',
      'src/components/styleguide/primitive-gallery.tsx',
      'src/components/styleguide/styleguide.tsx',
      'src/components/towns/town-detail.tsx',
      'src/components/towns/town-place.tsx',
      'src/components/work/case-study-detail.tsx',
      'src/components/work/case-study-list.tsx',
      'src/emails/audit-paid-owner.tsx',
      'src/emails/audit-paid.tsx',
      'src/emails/contact-owner.tsx',
      'src/emails/document-parts.tsx',
      'src/emails/email-shell.tsx',
      'src/emails/estimate.tsx',
      'src/emails/invoice-paid-owner.tsx',
      'src/emails/invoice-receipt.tsx',
      'src/emails/invoice.tsx',
      'src/emails/promo-code-requested.tsx',
      'src/emails/promo-code.tsx',
      'src/emails/quote-owner.tsx',
      'src/emails/waitlist-owner.tsx',
      'src/emails/with-promo.ts',
      'src/globals/AuditCapacity.ts',
      'src/globals/Footer.ts',
      'src/globals/Header.ts',
      'src/globals/Pricing.ts',
      'src/globals/SiteSettings.ts',
      'src/hooks/useAnalyticsConsent.ts',
      'src/instrumentation-client.ts',
      'src/instrumentation.ts',
      'src/lib/access/anyone.ts',
      'src/lib/access/authenticated.ts',
      'src/lib/access/authenticatedDrafts.ts',
      'src/lib/access/authenticatedOrPublished.ts',
      'src/lib/actions/apply-promo-code.ts',
      'src/lib/actions/audit-checkout.ts',
      'src/lib/actions/invoice-payment.ts',
      'src/lib/actions/invoicing.ts',
      'src/lib/actions/join-waitlist.ts',
      'src/lib/actions/pass-login-challenge.ts',
      'src/lib/actions/request-promo-code.ts',
      'src/lib/actions/send-contact-message.ts',
      'src/lib/actions/submit-audit-request.ts',
      'src/lib/actions/submit-quote-request.ts',
      'src/lib/active-path.ts',
      'src/lib/admin-session.ts',
      'src/lib/analytics-consent.ts',
      'src/lib/audit-capacity.ts',
      'src/lib/audit-checkout-settings.ts',
      'src/lib/audit-cta.ts',
      'src/lib/audit-payment.ts',
      'src/lib/blob-origin.ts',
      'src/lib/blob-token.ts',
      'src/lib/browser-sentry.ts',
      'src/lib/business-day.ts',
      'src/lib/cache-tags.ts',
      'src/lib/checkout-session.ts',
      'src/lib/client-hint-headers.ts',
      'src/lib/client-ip.ts',
      'src/lib/document-lifecycle.ts',
      'src/lib/fields/icon.ts',
      'src/lib/fields/invoicing.ts',
      'src/lib/fields/link.ts',
      'src/lib/fields/price.ts',
      'src/lib/fields/seo.ts',
      'src/lib/fields/slug.ts',
      'src/lib/fields/source.ts',
      'src/lib/format-date.ts',
      'src/lib/format-usd.ts',
      'src/lib/full-name.ts',
      'src/lib/google-analytics.ts',
      'src/lib/hooks/require-login-challenge.ts',
      'src/lib/hooks/revalidate.ts',
      'src/lib/invoice-view.ts',
      'src/lib/invoicing.ts',
      'src/lib/key-events.ts',
      'src/lib/lead-gate.ts',
      'src/lib/lead-source.ts',
      'src/lib/load-document.ts',
      'src/lib/logger.ts',
      'src/lib/login-challenge.ts',
      'src/lib/lowest-usd.ts',
      'src/lib/nonce.ts',
      'src/lib/outside-link.ts',
      'src/lib/payload-email.ts',
      'src/lib/phone.ts',
      'src/lib/populated.ts',
      'src/lib/preview-secret.ts',
      'src/lib/preview-url.ts',
      'src/lib/price-tokens.ts',
      'src/lib/promo-code.ts',
      'src/lib/repositories/AuditCapacityRepository.ts',
      'src/lib/repositories/AuditRequestsRepository.ts',
      'src/lib/repositories/CaseStudiesRepository.ts',
      'src/lib/repositories/EstimatesRepository.ts',
      'src/lib/repositories/GlobalsRepository.ts',
      'src/lib/repositories/InvoicesRepository.ts',
      'src/lib/repositories/PagesRepository.ts',
      'src/lib/repositories/PostsRepository.ts',
      'src/lib/repositories/PromoCodesRepository.ts',
      'src/lib/repositories/QuoteRequestsRepository.ts',
      'src/lib/repositories/ServicesRepository.ts',
      'src/lib/repositories/TownsRepository.ts',
      'src/lib/repositories/WaitlistEntriesRepository.ts',
      'src/lib/repositories/closed-store.ts',
      'src/lib/repositories/document-reader.ts',
      'src/lib/repositories/global-reader.ts',
      'src/lib/repositories/payload-client.ts',
      'src/lib/repositories/priced.ts',
      'src/lib/routed-collections.ts',
      'src/lib/routes.ts',
      'src/lib/security-headers.ts',
      'src/lib/sentry-build.ts',
      'src/lib/sentry.ts',
      'src/lib/seo/indexing.ts',
      'src/lib/seo/json-ld.ts',
      'src/lib/seo/metadata.ts',
      'src/lib/seo/og-card.tsx',
      'src/lib/seo/og-route.ts',
      'src/lib/seo/page-metadata.ts',
      'src/lib/seo/rss.ts',
      'src/lib/server-sentry.ts',
      'src/lib/services/AuditCapacityService.ts',
      'src/lib/services/AuditPaymentService.ts',
      'src/lib/services/CheckoutService.ts',
      'src/lib/services/DocumentPageService.ts',
      'src/lib/services/EmailService.ts',
      'src/lib/services/InvoicePaymentService.ts',
      'src/lib/services/InvoicingService.ts',
      'src/lib/services/PromoCodeService.ts',
      'src/lib/services/RateLimiter.ts',
      'src/lib/services/StripeService.ts',
      'src/lib/services/TurnstileService.ts',
      'src/lib/services/emails-after-write.ts',
      'src/lib/services/invoicing-answers.ts',
      'src/lib/services/invoicing-kinds.ts',
      'src/lib/services/invoicing-one-kind.ts',
      'src/lib/static-params.ts',
      'src/lib/stripe-webhook-events.ts',
      'src/lib/styleguide.ts',
      'src/lib/turnstile.ts',
      'src/lib/utils.ts',
      'src/lib/validation/audit-payment.ts',
      'src/lib/validation/audit-request.ts',
      'src/lib/validation/contact-message.ts',
      'src/lib/validation/form-fields.ts',
      'src/lib/validation/invoicing.ts',
      'src/lib/validation/login-challenge.ts',
      'src/lib/validation/preview.ts',
      'src/lib/validation/promo-code-request.ts',
      'src/lib/validation/promo-code.ts',
      'src/lib/validation/quote-request.ts',
      'src/lib/validation/waitlist-entry.ts',
      'src/lib/webpack-deployment-cache.ts',
      'src/proxy.ts',
      'src/seed/case-studies.ts',
      'src/seed/catalogue.ts',
      'src/seed/categories.ts',
      'src/seed/footer.ts',
      'src/seed/header.ts',
      'src/seed/legal.ts',
      'src/seed/lexical.ts',
      'src/seed/media-files.ts',
      'src/seed/media.ts',
      'src/seed/pages.ts',
      'src/seed/posts.ts',
      'src/seed/pricing.ts',
      'src/seed/promo-code-draw.ts',
      'src/seed/promo-code-shapes.ts',
      'src/seed/promo-codes.ts',
      'src/seed/refs.ts',
      'src/seed/run.ts',
      'src/seed/seed-invariants.ts',
      'src/seed/seed-town-invariants.ts',
      'src/seed/services.ts',
      'src/seed/site-settings.ts',
      'src/seed/towns.ts',
    ]);
  });
});
