// Proves packages/occc still contains the ported ssm/ssm files byte-for-byte.
// Usage (repo root): npm run check:occc
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const lines = readFileSync(join(here, 'occc-original.sha256'), 'utf8').trim().split('\n');
let failed = false;
for (const line of lines) {
  const [expected, file] = line.split(/\s+/);
  const path = join('packages/occc', file);
  if (!existsSync(path)) {
    console.log(`  missing  ${path}`);
    failed = true;
    continue;
  }
  const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (actual !== expected) {
    console.log(`  CHANGED  ${path}  (ported files must stay byte-for-byte identical — restore with: git checkout <original-commit> -- ssm/ssm/${file} and git mv again)`);
    failed = true;
  }
}
if (existsSync('ssm/ssm')) {
  console.log('  ssm/ssm still exists — it must be MOVED (git mv), not copied');
  failed = true;
}
if (existsSync('packages/occc/package-lock.json')) {
  console.log('  packages/occc/package-lock.json must be deleted (the workspace root lock file is used)');
  failed = true;
}
process.exit(failed ? 1 : 0);
