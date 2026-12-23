import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// The real config, narrowed to the ban rules. Without type-aware rules, files need not exist on disk.
const eslint = new ESLint({
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  overrideConfig: { languageOptions: { parserOptions: { projectService: false } } },
  ruleFilter: ({ ruleId }) =>
    ruleId === 'no-restricted-imports' ||
    ruleId === 'no-restricted-syntax' ||
    ruleId === 'import-x/no-restricted-paths',
});

/** The rule ids that fire for `code` as if it lived at `filePath` (relative to the repo root). */
async function violations(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => m.ruleId ?? `fatal: ${m.message}`);
}

const NEW_CODE = [
  'packages/core/src/shared/infra/new-file.ts',
  'packages/core/src/features/jobs/domain/new-file.ts',
  'src/app/new-page/page.tsx',
  'scripts/new-script.ts',
];

describe('import bans', () => {
  it.each([...NEW_CODE, 'src/app/clients/page.tsx'])('bans @vercel/* in %s', async (filePath) => {
    expect(
      await violations("import { kv } from '@vercel/kv';\nexport const store = kv;\n", filePath),
    ).toContain('no-restricted-imports');
  });

  describe.each([
    'firebase/firestore',
    'firebase/storage',
    'firebase/database',
    'firebase/firestore/lite',
    'firebase/compat/firestore',
    'firebase/compat/storage',
    'firebase/compat/database',
    '@firebase/firestore',
    '@firebase/storage',
    '@firebase/database',
    '@firebase/firestore-compat',
  ])('the client data SDK %s', (sdk) => {
    it.each(NEW_CODE)('is banned as a static import in %s', async (filePath) => {
      expect(
        await violations(`import * as sdk from '${sdk}';\nexport { sdk };\n`, filePath),
      ).toContain('no-restricted-imports');
    });

    it.each(NEW_CODE)('is banned as a dynamic import in %s', async (filePath) => {
      expect(await violations(`export const sdk = import('${sdk}');\n`, filePath)).toContain(
        'no-restricted-syntax',
      );
    });

    it.each(NEW_CODE)('is banned as a template-literal dynamic import in %s', async (filePath) => {
      expect(await violations(`export const sdk = import(\`${sdk}\`);\n`, filePath)).toContain(
        'no-restricted-syntax',
      );
    });

    it.each(NEW_CODE)('is banned through require in %s', async (filePath) => {
      expect(await violations(`export const sdk = require('${sdk}');\n`, filePath)).toContain(
        'no-restricted-syntax',
      );
    });
  });

  // Next route groups and segments put glob characters in legacy paths: (console), [jobId].
  describe.each(['src/app/clients/page.tsx', 'src/app/admin/(console)/jobs/[jobId]/page.tsx'])(
    'the legacy client-SDK file %s (until its feature issue migrates it)',
    (legacyFile) => {
      it('may still import the client data SDKs', async () => {
        const code =
          "import { doc } from 'firebase/firestore';\nimport { ref } from 'firebase/storage';\nexport { doc, ref };\n";
        expect(await violations(code, legacyFile)).toEqual([]);
      });

      it('may still import them dynamically', async () => {
        expect(
          await violations("export const sdk = import('firebase/firestore');\n", legacyFile),
        ).toEqual([]);
      });
    },
  );

  // They act as the browser, to prove what the rules refuse.
  describe.each([
    'packages/core/src/shared/infra/firebase/firestore-rules.firestore.test.ts',
    'packages/core/src/shared/infra/firebase/storage-rules.firestore.test.ts',
  ])('the rules test %s', (rulesTest) => {
    it('may import the Firestore and Storage client SDKs', async () => {
      const code =
        "import { doc } from 'firebase/firestore';\nimport { ref } from 'firebase/storage';\nexport { doc, ref };\n";
      expect(await violations(code, rulesTest)).toEqual([]);
    });

    it('may not import the Realtime Database SDK or @vercel/*', async () => {
      const code =
        "import { ref } from 'firebase/database';\nimport { kv } from '@vercel/kv';\nexport { kv, ref };\n";
      expect(await violations(code, rulesTest)).toEqual([
        'no-restricted-imports',
        'no-restricted-imports',
      ]);
    });
  });

  it('keeps the ban on every other emulator test', async () => {
    expect(
      await violations(
        "import { doc } from 'firebase/firestore';\nexport { doc };\n",
        'packages/core/src/shared/infra/firebase/emulators.firestore.test.ts',
      ),
    ).toContain('no-restricted-imports');
  });

  it('cannot be lifted by an eslint-disable comment outside packages/', async () => {
    const code =
      "// eslint-disable-next-line no-restricted-imports\nimport { doc } from 'firebase/firestore';\nexport { doc };\n";
    expect(await violations(code, 'src/app/new-page/page.tsx')).toContain('no-restricted-imports');
  });

  describe.each(['firebase/app', 'firebase/auth', 'firebase/compat/auth', '@firebase/auth'])(
    'the sign-in SDK %s',
    (sdk) => {
      it.each(['src/app/new-page/page.tsx', 'packages/core/src/shared/infra/new-file.ts'])(
        'is still allowed in %s',
        async (filePath) => {
          expect(
            await violations(`import * as sdk from '${sdk}';\nexport { sdk };\n`, filePath),
          ).toEqual([]);
        },
      );
    },
  );
});

// The seed creates an admin whose password may be public: only scripts/seed.ts may run it.
describe('the seed', () => {
  describe.each([
    'packages/core/src/shared/infra/new-file.ts',
    'packages/core/src/shared/domain/new-file.ts',
    'packages/core/src/features/jobs/repositories/new-file.ts',
    'packages/core/src/features/jobs/new-file.ts',
    'src/app/new-page/page.tsx',
    'src/app/clients/page.tsx',
    'src/app/admin/(console)/jobs/[jobId]/page.tsx',
  ])('in %s', (filePath) => {
    it('is banned as a static import', async () => {
      expect(
        await violations(
          "import { runSeed } from '@sieve/core/seed';\nexport { runSeed };\n",
          filePath,
        ),
      ).not.toEqual([]);
    });

    it('is banned as a dynamic import', async () => {
      expect(
        await violations("export const seed = import('@sieve/core/seed');\n", filePath),
      ).not.toEqual([]);
    });
  });

  it.each([
    ['packages/core/src/shared/infra/new-file.ts', '../../seed'],
    ['packages/core/src/features/jobs/new-file.ts', '../../seed/seed'],
    ['src/server/new-file.ts', '../../packages/core/src/seed'],
    ['src/server/new-file.ts', '../../packages/core/src/seed/seed'],
  ])('is banned in %s by its path %s', async (filePath, path) => {
    expect(
      await violations(`import { runSeed } from '${path}';\nexport { runSeed };\n`, filePath),
    ).not.toEqual([]);
  });

  it('may be imported by scripts', async () => {
    expect(
      await violations(
        "import { runSeed } from '@sieve/core/seed';\nexport { runSeed };\n",
        'scripts/seed.ts',
      ),
    ).toEqual([]);
  });

  it.each(['../features/jobs', '../features/users/index', '../shared/infra/uow'])(
    'may import %s',
    async (path) => {
      expect(
        await violations(`export * from '${path}';\n`, 'packages/core/src/seed/new-file.ts'),
      ).toEqual([]);
    },
  );

  it.each([
    '../features/jobs/domain',
    '../features/jobs/repositories',
    '../features/users/repositories/users.mapper',
  ])('may not import %s, behind a feature index', async (path) => {
    expect(
      await violations(`export * from '${path}';\n`, 'packages/core/src/seed/new-file.ts'),
    ).toEqual(['import-x/no-restricted-paths']);
  });
});
