import { defineConfig } from 'vitest/config';

/** The settings every test runs with. Vitest gives them to the tests; global setup imports them. */
export const testEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://easypos:easypos@localhost:5433/easypos_test',
  JWT_SECRET: 'test-secret-test-secret-test-secret-123',
  RATE_LIMIT_DISABLED: 'true',
  LOG_LEVEL: 'silent',
};

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./tests/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    env: testEnv,
  },
});
