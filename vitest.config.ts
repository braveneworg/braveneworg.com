/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as path from 'node:path';

import { defineConfig, type ViteUserConfig } from 'vitest/config';

import packageJson from './package.json' with { type: 'json' };

// NOTE: the default `vmThreads` pool cannot reliably load native addons
// (`sharp`, `mongodb` and Payload internals that pull them in). Specs mock at
// the repository boundary (`getPayload`) so they never import those. If a spec
// genuinely needs one, give it its own `forks`-pool project alongside the two
// below, scoped tightly to those spec files:
//
//   { extends: true, test: { name: 'node-forks', environment: 'node',
//     pool: 'forks', include: ['**/my-native.spec.ts'] } }

/** The measured source set, written from the project's root: first-party `.ts`/`.tsx` under `src/`. */
export const COVERAGE_SOURCE_GLOB = 'src/**/*.{ts,tsx}';

/**
 * tinyglobby's own `escapePath` for POSIX, copied character for character:
 * it is no direct dependency, and it turns an absolute pattern back into a
 * relative one by comparing it with the root escaped THIS way.
 */
const UNESCAPED_GLOB_SYMBOLS = /(?<!\\)([()[\]{}*?|]|^!|[!+@](?=\()|\\(?![()[\]{}!*+?@|]))/g;

const escapeGlobSymbols = (directory: string): string => directory.replace(UNESCAPED_GLOB_SYMBOLS, String.raw`\$&`);

/**
 * `coverage.include` for a project at `root`: the source glob, anchored there.
 *
 * Vitest matches the glob against each file's ABSOLUTE path and lets it begin
 * anywhere in that path (`isIncluded` hands picomatch `contains: true`). A
 * bare `src/**` therefore also matches `…/fix-csp-object-src/next.config.ts`,
 * from the last three letters of the directory, and every file under a
 * checkout in `~/src/`: the report then counts `next.config.ts`, `e2e/` and
 * `scripts/`. Starting the glob at the root leaves it one place to begin.
 * `scripts/coverage-gate-fixture.spec.ts` runs it in such a checkout.
 */
export const coverageInclude = (root: string): string[] => [`${escapeGlobSymbols(root)}/${COVERAGE_SOURCE_GLOB}`];

// https://vitejs.dev/config/
export default defineConfig((): ViteUserConfig => {
  const withCoverage = process.argv.includes('--coverage');

  return {
    server: {
      open: true,
    },

    // Cache directory for faster subsequent builds
    cacheDir: 'node_modules/.vite',

    // Optimize build for faster test startup. Vite 8 / Vitest 4 transform with
    // oxc, not esbuild — an `esbuild` block here is silently ignored ("Both
    // esbuild and oxc options were set…"). Keep the target in sync with
    // tsconfig's `target`.
    oxc: {
      target: 'es2024',
    },

    test: {
      root: import.meta.dirname,
      silent: withCoverage ? false : 'passed-only', // Silence test output when not collecting coverage
      name: packageJson.name,
      // Use Vitest 4 workspace projects to split .spec.ts (node) and .spec.tsx
      // (happy-dom). Pure TypeScript spec files run in the lightweight Node
      // environment; skipping DOM init saves 1–3s wall clock. The .spec.ts files
      // that DO need DOM opt back in via a `// @vitest-environment jsdom` comment
      // at the top (jsdom is retained for those explicit opt-ins, which is why
      // setupTests.ts still carries its jsdom-specific shims).
      //
      // Every project below declares its own `environment`, so there is no root
      // `environment` key: projects replace root test discovery entirely, and a
      // root value here would be dead config that contradicts what actually runs.
      projects: [
        {
          extends: true,
          test: {
            name: 'node',
            environment: 'node',
            include: ['**/*.spec.ts'],
            exclude: ['**/node_modules/**'],
          },
        },
        {
          extends: true,
          test: {
            name: 'happy-dom',
            environment: 'happy-dom',
            include: ['**/*.spec.tsx'],
            exclude: ['**/node_modules/**'],
          },
        },
      ],

      // Performance optimizations
      css: false, // Don't process CSS in tests
      // vmThreads is ~3x faster than forks: thread startup is cheap, VM contexts
      // provide per-file isolation identical to forks without subprocess overhead.
      pool: 'vmThreads',

      // Use most cores, but leave headroom. Saturating every core (`'100%'`)
      // invites resource contention — workers spinning up simultaneously under
      // memory pressure can produce rare, non-deterministic VM-context failures
      // that pass on retry. On Apple Silicon it is also measurably SLOWER: a
      // maxWorkers sweep showed wall clock rising monotonically past ~10 workers
      // (9→21.4s, 10→21.7s, 14→22.5s) as work spilled onto efficiency cores.
      // `'75%'` (~10 workers on a 14-core box) keeps throughput at its peak while
      // reducing the flakiness risk.
      maxWorkers: '75%',

      isolate: true, // Required for test isolation
      fileParallelism: true, // Run test files in parallel for speed
      testTimeout: 5000,

      // Randomize test order to catch hidden dependencies, but ONLY within each
      // file (`tests: true`). File order stays UNSHUFFLED (`files: false`) so
      // Vitest's sequencer can schedule the slowest specs first and balance them
      // across workers — shuffling file order piles slow specs onto one worker at
      // the tail and nearly doubles wall clock (measured 23s → 13s here).
      // Use fixed seed for reproducibility, override with VITEST_SEED env var.
      sequence: {
        shuffle: { files: false, tests: true },
        seed: (() => {
          if (process.env.VITEST_SEED) {
            const parsed = parseInt(process.env.VITEST_SEED, 10);
            return Number.isNaN(parsed) || parsed <= 0 ? 42 : parsed;
          }
          return 42;
        })(),
      },

      // Disable typecheck by default for faster runs
      typecheck: {
        enabled: false,
      },

      // Fail fast on first error in CI for faster feedback
      bail: process.env.CI ? 1 : 0,

      globals: true,
      watch: false,
      setupFiles: ['./setupTests.ts'],
      // Auto-clear mock call history after every test — equivalent to calling
      // vi.clearAllMocks() in afterEach but eliminates the hook call overhead.
      clearMocks: true,

      // Optimize dependency pre-bundling
      deps: {
        optimizer: {
          web: {
            include: [
              '@testing-library/react',
              '@testing-library/jest-dom',
              '@testing-library/user-event',
              'react',
              'react-dom',
            ],
          },
        },
        // Inline small dependencies for faster loading
        interopDefault: true,
      },

      // Reporter optimizations
      reporters: process.env.CI ? ['default', 'junit'] : ['default'],
      outputFile: process.env.CI ? { junit: './test-results.xml' } : undefined,

      coverage: {
        provider: 'v8',
        // `scripts/coverage-gate.ts` does NOT import this file — it reads it as
        // TEXT and regexes these four numbers out of the block below. Keep them
        // as bare numeric literals: no nested object, no shared constant, no
        // spread. `vitest.config.spec.ts` asserts the parser and Vitest agree.
        thresholds: {
          lines: 95,
          functions: 95,
          branches: 95,
          statements: 95,
        },
        // In CI, only generate the reporters consumed downstream
        // (json-summary for coverage action + regression check, json for PR diff, text for log).
        // html/lcov/clover are large and unused in CI, and write significant disk I/O.
        reporter: process.env.CI ? ['text', 'json', 'json-summary'] : ['text', 'json', 'json-summary', 'html'],
        // WITHOUT `include`, v8 reports only files a test actually loaded, so an
        // untested module is absent from the report rather than counted as 0% —
        // and the thresholds above become unfailable. Vitest's own docs are
        // explicit: "By default only files covered by tests are included."
        // Naming the source set here is what makes the gate able to fail.
        //
        // This one glob is also what keeps `exclude` short. Coverage is gathered
        // exclusively from first-party `.ts`/`.tsx` under `src/` — everything
        // outside it (config, scripts, build output, node_modules) and every
        // other extension (`.js`, `.jsx`, `.cjs`, `.mjs`, `.json`, `.css`) is
        // already unreachable, so excluding it would be decoration.
        include: coverageInclude(import.meta.dirname),

        // Vitest 4's `coverageConfigDefaults.exclude` is `[]` — nothing is
        // inherited, so this list is the whole list. An entry earns its place
        // only if it can match a `.ts`/`.tsx` file under `src/`.
        // `vitest.config.spec.ts` fails on any entry that cannot.
        exclude: [
          // Test files themselves.
          '**/*.{test,spec}.{ts,tsx}',

          // Design-system primitives (`button`, `card`, `field`, …). They are
          // presentational wrappers around one element each; every one has a
          // spec regardless, and the tests run whether or not the file is
          // instrumented. If you add real logic to one, carve it out of this
          // glob so the number reflects it.
          'src/components/ui/**',

          // Payload's generated admin and REST/GraphQL route group, the config
          // it is built from, and the generated types. None of it is authored
          // logic: the route files carry "do not modify" banners, the config is
          // a declaration whose parts (collections, globals, …) are measured
          // where they live, and the types have no executable statements.
          //
          // Route-group parentheses are written as `[(]…[)]` character classes.
          // Vitest matches these globs with picomatch, which reads a bare
          // `(payload)` as a regex group and silently excludes nothing; Node's
          // `fs.globSync` (used by `vitest.config.spec.ts`) treats it
          // literally. The class form means the same thing to both.
          'src/app/[(]payload[)]/**',
          'src/payload.config.ts',
          'src/payload-types.ts',

          // Root layout of the public site — fonts from `next/font/google` are
          // build-time transforms that neither test environment can execute.
          // Anchored at `src/app/(frontend)` rather than `**/layout.tsx`, which
          // would also swallow nested layouts with real logic.
          'src/app/[(]frontend[)]/layout.tsx',

          // Open Graph image routes and the helper that draws them: `next/og`
          // renders PNGs with Satori and resvg (WebAssembly), which neither test
          // environment loads. The card they draw (`src/lib/seo/og-card.tsx`)
          // and the repositories they read are measured where they live.
          'src/app/[(]frontend[)]/**/opengraph-image.tsx',
          'src/lib/seo/og-image.tsx',

          // Guards: these match nothing today, and `vitest.config.spec.ts`
          // allowlists them for that reason. Both cover type-only modules,
          // which have no executable statements and would land in the report
          // as an unfixable 0%.
          '**/*.d.ts',
          '**/types/**',
        ],
      },

      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/.next/**',
        '**/coverage/**',
        '**/*.config.{ts,js,mjs,cjs}',
        '**/setupTests.ts',
        '**/e2e/**',
        '**/.claude/**',
        '**/.git/**',
      ],
    },

    resolve: {
      alias: [
        { find: '@payload-config', replacement: path.resolve(process.cwd(), './src/payload.config.ts') },
        { find: '@/components', replacement: path.resolve(process.cwd(), './src/components') },
        { find: '@/lib', replacement: path.resolve(process.cwd(), './src/lib') },
        { find: '@/hooks', replacement: path.resolve(process.cwd(), './src/hooks') },
        // Must stay ahead of the bare `@` entry — Vite matches aliases in array
        // order, so a broader prefix listed first would swallow this one. Keep
        // this list in sync with tsconfig.json's `paths`; a spec that resolves
        // differently from `tsc` is the hardest kind of test failure to read.
        { find: '@/utils', replacement: path.resolve(process.cwd(), './src/lib/utils') },
        { find: '@', replacement: path.resolve(process.cwd(), './src') },
      ],
      conditions: ['import', 'module', 'browser', 'default'],
      extensions: ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'],
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify('test'),
    },
  };
});
