<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Promo codes for the end-to-end run

Made-up codes, one for each kind, for the throwaway database the end-to-end
specs run against (`PROMO_CODES_DIR=e2e/promo-codes`). The seed reads them by
the made-up shapes in `PROMO_CODE_SHAPES`, in the `env:` of the e2e job in
`.github/workflows/ci.yml`: copy that value to seed a throwaway database on
your own machine. Codes and shapes here are public, so they are never seeded
into a database a real site reads: the codes a site gives out, and what they
look like, are kept outside this repository.

| Kind    | Code      |
| ------- | --------- |
| Tiered  | `EAKWTMC` |
| 50% off | `FFKWTMC` |
| 33% off | `THKWTMC` |
| 20% off | `TWKWTMC` |
| 15% off | `FTKWTMC` |
