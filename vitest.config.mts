import { fileURLToPath } from 'node:url';
import { defineConfig, type TestProjectInlineConfiguration } from 'vitest/config';

// Contract tests against the Firestore emulator. Defined only under `npm run test:emulator`
// (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), so `vitest run`, the pre-push hook and
// Stryker never try to reach an emulator that isn't running.
const coreFirestore: TestProjectInlineConfiguration = {
  test: {
    name: 'core-firestore',
    root: './packages/core',
    include: ['src/**/*.firestore.test.ts'],
    environment: 'node',
    // Every file clears the one emulator database in beforeEach, so files must not overlap.
    fileParallelism: false,
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'occc',
          root: './packages/occc',
          include: ['testing/**/*.test.ts'],
          globals: true,
          environment: 'node',
          testTimeout: 10000,
        },
      },
      {
        test: {
          name: 'core',
          root: './packages/core',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.firestore.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'tooling',
          root: '.',
          include: ['eslint/**/*.test.ts'],
          environment: 'node',
          testTimeout: 60000,
        },
      },
      {
        // src imports its own files as "@/...".
        resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
        // tsconfig.json leaves JSX for Next to compile, so Vitest has to compile it here.
        oxc: { jsx: { runtime: 'automatic' } },
        test: {
          name: 'app',
          root: '.',
          include: ['src/**/*.test.{ts,tsx}'],
          environment: 'node',
        },
      },
      ...(process.env.FIRESTORE_EMULATOR_HOST === undefined ? [] : [coreFirestore]),
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/core/src/shared/domain/**/*.ts',
        'packages/core/src/features/*/domain/**/*.ts',
      ],
      exclude: ['**/*.test.ts', '**/index.ts', '**/test-support/**'],
      reporter: ['text-summary', 'text'],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
});
