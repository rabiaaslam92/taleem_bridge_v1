import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so the PWA/api-dev plugins don't load during unit tests.
// `npm test` = offline unit tests. `npm run test:ai` (--mode live) = calls the real model (needs OPENAI_API_KEY or GROQ_API_KEY in .env.local).
const live = process.argv.includes('live');

export default defineConfig({
  test: {
    include: live ? ['tests/**/*.live.test.ts'] : ['tests/**/*.test.ts'],
    exclude: live ? ['node_modules/**'] : ['tests/**/*.live.test.ts', 'node_modules/**'],
    environment: 'node',
    env: live ? loadEnv('live', process.cwd(), '') : {},
    fsModuleCache: false, // stale transformed-module cache caused sporadic 'reading config' failures
    testTimeout: live ? 60_000 : 5_000,
  },
});
