// ESLint flat config. The backend rewrite packages (packages/**) get the full type-aware rule set.
// Everything else (the legacy Next.js app, scripts, tests) gets only the repo-wide import bans.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importX from 'eslint-plugin-import-x';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import prettier from 'eslint-config-prettier';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { LEGACY_CLIENT_DATA_SDK_FILES } from './eslint/legacy-client-data-sdk-files.mjs';

const CORE = './packages/core/src';
// Dependency order between feature domains (a domain may import only the domains listed for it).
const FEATURES = ['payments', 'jobs', 'applications', 'reviews', 'delivery', 'users', 'admin'];
const DOMAIN_MAY_IMPORT = {
  payments: [],
  jobs: [],
  applications: ['jobs'],
  reviews: ['jobs', 'applications'],
  delivery: ['jobs', 'applications', 'reviews'],
  users: ['reviews'],
  admin: [],
};

const zones = [];
// 1. shared/domain is pure: it may not import shared/infra or any feature.
zones.push({
  target: `${CORE}/shared/domain`,
  from: [`${CORE}/shared/infra`, `${CORE}/features`],
  message: 'shared/domain must stay pure: no infra, no features.',
});
for (const feature of FEATURES) {
  const domain = `${CORE}/features/${feature}/domain`;
  // 2. A feature domain never imports impure layers.
  zones.push({
    target: domain,
    from: [
      `${CORE}/features/${feature}/services`,
      `${CORE}/features/${feature}/repositories`,
      `${CORE}/shared/infra`,
    ],
    message: 'domain/ must stay pure: never import services/, repositories/ or shared/infra.',
  });
  for (const other of FEATURES) {
    if (other === feature) continue;
    const allowed = DOMAIN_MAY_IMPORT[feature].includes(other);
    // 3. Domain-to-domain imports follow the dependency order and go through domain/index.ts only.
    zones.push({
      target: domain,
      from: `${CORE}/features/${other}`,
      except: allowed ? ['./domain/index.ts'] : [],
      message: allowed
        ? `Import ${other} domain only via features/${other}/domain/index.ts.`
        : `features/${feature}/domain may not import features/${other} (dependency order: shared <- jobs <- applications <- reviews <- delivery, reviews <- users; payments <- shared).`,
    });
    // 4. Non-domain code imports other features only via their public index files.
    for (const layer of ['services', 'repositories']) {
      zones.push({
        target: `${CORE}/features/${feature}/${layer}`,
        from: `${CORE}/features/${other}`,
        except: ['./index.ts', './domain/index.ts'],
        message: `Import features/${other} only via its index.ts. Never import another feature's repositories.`,
      });
    }
  }
}

// 5. The seed uses features only through their public index files, and no other code uses the seed.
zones.push(
  {
    target: `${CORE}/seed`,
    from: `${CORE}/features`,
    except: FEATURES.map((feature) => `./${feature}/index.ts`),
    message: 'The seed imports a feature only via its index.ts.',
  },
  {
    target: [`${CORE}/features`, `${CORE}/shared`],
    from: `${CORE}/seed`,
    message: 'Only scripts/ may import the seed: it creates dev data and an admin.',
  },
);

const DOMAIN_FILES = ['packages/core/src/shared/domain/**/*.ts', 'packages/core/src/features/*/domain/**/*.ts'];

// Hosting stays portable (ADR-0008).
const VERCEL_BAN = { group: ['@vercel/*'], message: 'No @vercel/* dependencies: hosting stays portable (ADR-0008).' };

// The browser has no database or storage access (ADR-0007).
const CLIENT_DATA_SDK_MESSAGE =
  'No Firestore, Storage or Realtime Database client SDK: read and write through server code (ADR-0007).';
const clientDataSdkBan = (sdks) => ({
  group: sdks.flatMap((sdk) => [
    `firebase/${sdk}`,
    `firebase/${sdk}/*`,
    `firebase/compat/${sdk}`,
    `@firebase/${sdk}`,
    `@firebase/${sdk}/*`,
    `@firebase/${sdk}-*`,
  ]),
  message: CLIENT_DATA_SDK_MESSAGE,
});
const CLIENT_DATA_SDK_BAN = clientDataSdkBan(['firestore', 'storage', 'database']);
// no-restricted-imports misses import() and require(). `module` is an esquery regex, which cannot hold a '/', hence '.'.
const dynamicImportBan = (module, message) =>
  [
    `ImportExpression[source.value=${module}]`,
    `ImportExpression[source.quasis.0.value.raw=${module}]`,
    `CallExpression[callee.name='require'][arguments.0.value=${module}]`,
  ].map((selector) => ({ selector, message }));
const CLIENT_DATA_SDK_SYNTAX = dynamicImportBan(
  '/^(@?firebase.|firebase.compat.)(firestore|storage|database)\\b/',
  CLIENT_DATA_SDK_MESSAGE,
);

// The Next app may not import the seed either. scripts/ may.
const SEED_MESSAGE = 'The app must not import the seed: it creates dev data and an admin.';
const SEED_BAN = {
  group: ['@sieve/core/seed', '**/packages/core/src/seed', '**/packages/core/src/seed/**'],
  message: SEED_MESSAGE,
};
const SEED_SYNTAX = dynamicImportBan('/core.(src.)?seed\\b/', SEED_MESSAGE);

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      'packages/occc/**',
      'functions/**',
      '.next/**',
      'public/**',
      'coverage/**',
      'reports/**',
      '.stryker-tmp/**',
    ],
  },
  {
    files: ['packages/**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'import-x': importX, '@eslint-community/eslint-comments': comments },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: './packages/core/tsconfig.json' })],
    },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { requireDefaultForNonUnion: true, considerDefaultExhaustiveForUnions: false },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // Non-null assertions are banned, so explicit 'as T' narrowing (with a comment) is the allowed form.
      '@typescript-eslint/non-nullable-type-assertion-style': 'off',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      'import-x/no-default-export': 'error',
      'import-x/no-cycle': 'error',
      'import-x/no-restricted-paths': ['error', { zones }],
      'no-restricted-imports': ['error', { patterns: [VERCEL_BAN, CLIENT_DATA_SDK_BAN] }],
      'no-restricted-syntax': ['error', ...CLIENT_DATA_SDK_SYNTAX],
      eqeqeq: ['error', 'always'],
      'no-param-reassign': ['error', { props: true }],
      'prefer-const': 'error',
    },
  },
  {
    // Domain purity: no I/O, no clock, no randomness, no console, no escape hatches.
    files: DOMAIN_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            VERCEL_BAN,
            CLIENT_DATA_SDK_BAN,
            {
              group: [
                'firebase', 'firebase/*', '@firebase/*', 'firebase-admin', 'firebase-admin/*', 'firebase-functions', 'firebase-functions/*',
                'next', 'next/*', 'react', 'react/*', 'stripe', '@paypal/*', 'genkit', 'genkit/*', '@genkit-ai/*',
                'node:*', 'fs', 'path', 'http', 'https', 'crypto', 'os', 'child_process', 'zod',
              ],
              message: 'domain/ is pure TypeScript: no I/O, framework, provider or validation-library imports.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...CLIENT_DATA_SDK_SYNTAX,
        { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']", message: 'Do not read the clock in domain/. Take `now: Instant` as a parameter.' },
        { selector: "NewExpression[callee.name='Date']", message: 'Do not use Date in domain/. Use Instant (epoch ms) helpers.' },
        { selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']", message: 'Do not use Math.random in domain/. Take an Rng parameter.' },
        { selector: "MemberExpression[object.name='console']", message: 'No console in domain/.' },
      ],
      'no-warning-comments': [
        'error',
        { terms: ['v8 ignore', 'c8 ignore', 'istanbul ignore', 'eslint-disable', '@ts-ignore', '@ts-expect-error', '@ts-nocheck'], location: 'start' },
      ],
      '@eslint-community/eslint-comments/no-use': ['error', { allow: [] }],
    },
  },
  {
    // Outside packages/: only the repo-wide import bans, no type information.
    files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    ignores: ['packages/**'],
    languageOptions: { parser: tseslint.parser },
    // eslint-disable comments here name rules this config doesn't load, and must never lift the bans.
    linterOptions: { noInlineConfig: true },
    rules: {
      'no-restricted-imports': ['error', { patterns: [VERCEL_BAN, CLIENT_DATA_SDK_BAN] }],
      'no-restricted-syntax': ['error', ...CLIENT_DATA_SDK_SYNTAX],
    },
  },
  {
    files: ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [VERCEL_BAN, CLIENT_DATA_SDK_BAN, SEED_BAN] }],
      'no-restricted-syntax': ['error', ...CLIENT_DATA_SDK_SYNTAX, ...SEED_SYNTAX],
    },
  },
  {
    // The rules tests act as the browser, to prove what firestore.rules and storage.rules refuse.
    files: [
      'packages/core/src/shared/infra/firebase/firestore-rules.firestore.test.ts',
      'packages/core/src/shared/infra/firebase/storage-rules.firestore.test.ts',
    ],
    rules: {
      'no-restricted-imports': ['error', { patterns: [VERCEL_BAN, clientDataSdkBan(['database'])] }],
    },
  },
  {
    // Legacy client-SDK users keep the SDK until their feature issue migrates them (ADR-0007).
    // Escaped: Next route groups ((console)) and segments ([jobId]) are glob syntax.
    files: LEGACY_CLIENT_DATA_SDK_FILES.map((file) => file.replace(/[[\]()*?!{}]/g, '\\$&')),
    rules: {
      'no-restricted-imports': ['error', { patterns: [VERCEL_BAN, SEED_BAN] }],
      'no-restricted-syntax': ['error', ...SEED_SYNTAX],
    },
  },
  prettier,
);
