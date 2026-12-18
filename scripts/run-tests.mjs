import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const outFile = path.join(
  os.tmpdir(),
  `world-explorer-tests-${process.pid}.mjs`
);

try {
  await build({
    entryPoints: ['tests/core.test.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    outfile: outFile,
  });

  const result = spawnSync(process.execPath, ['--test', outFile], {
    stdio: 'inherit',
  });
  process.exit(result.status ?? 1);
} finally {
  fs.rmSync(outFile, { force: true });
}
