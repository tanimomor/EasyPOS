import { defineConfig } from 'tsup';

// One bundle per entry. The shared package is bundled in, so the server runs from dist/ alone.
export default defineConfig({
  entry: ['src/main.ts', 'src/vercel.ts', 'src/db/migrate.ts', 'src/jobs/run.ts'],
  format: ['cjs'],
  target: 'node20',
  platform: 'node',
  sourcemap: true,
  clean: true,
  noExternal: ['@easypos/shared'],
});
