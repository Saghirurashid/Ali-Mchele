import { spawnSync } from 'node:child_process';
import { seedTestAccounts } from './seed-test-accounts.js';
import { TEST_PROJECT_ID } from './test-accounts.js';

if (process.env.GCLOUD_PROJECT !== TEST_PROJECT_ID) {
  throw new Error('Tests must run inside the demo-ali-mchele Firebase Emulator Suite.');
}

await seedTestAccounts();

const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run'], {
  stdio: 'inherit',
  env: process.env
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
