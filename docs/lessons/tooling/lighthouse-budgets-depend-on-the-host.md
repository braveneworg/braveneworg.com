# A Lighthouse performance budget is a claim about the machine that ran it

**Date:** 2026-11-07
**Category:** tooling

## What happened

The performance budget of 0.95 passed on an Apple-silicon Mac, where every page
scored 1.00. On GitHub's `ubuntu-latest` runner (run 42385118231) the same build
failed it:

```
http://localhost:3000/services                performance  found 0.93  (0.93, 0.93, 0.93)
http://localhost:3000/web-design/wake-forest  performance  found 0.94  (0.93, 0.94, 0.89)
```

Accessibility, best practices, SEO, LCP and CLS passed on both machines.

## Why

Lighthouse's mobile preset slows the CPU by a fixed multiplier of the host's
own speed. A shared CI runner is slower than a Mac before that multiplier is
applied, so the same page scores lower. The score is not portable;
the accessibility, best-practice and SEO audits, which do not depend on speed,
are.

## The rule

- The budget stays 0.95 locally (AGENTS.md). CI asserts 0.90:
  `.github/workflows/ci.yml` sets `LHCI_MIN_PERFORMANCE` on the Lighthouse step,
  and `lighthouserc.cjs` reads it, refusing anything that is not a score above
  0 and at most 1. Every other budget is the same in both places.
- Change a floor only with measurements from the host it applies to, recorded
  in the config's comment.
- Lighthouse CI's default aggregation for `minScore` is the best of the runs,
  so one slow run (0.89 above) does not fail the page; three slow runs do.

## Generalisation

A threshold measured on one machine and enforced on another is two thresholds,
whether or not anyone writes the second down. Write it down, next to the
measurement that justifies it.
