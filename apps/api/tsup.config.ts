import { defineConfig } from 'tsup';

// The shared package is bundled in, so the server runs from dist/ alone.
export default defineConfig([
  {
    entry: ['src/main.ts', 'src/db/migrate.ts', 'src/jobs/run.ts'],
    format: ['cjs'],
    target: 'node20',
    platform: 'node',
    sourcemap: true,
    clean: false,
    noExternal: ['@easypos/shared'],
  },
  {
    // The Vercel function: everything is bundled in, because the function is packed from this folder only
    // and the packages live in node_modules at the repository root, outside it.
    entry: ['src/vercel.ts'],
    format: ['cjs'],
    target: 'node20',
    platform: 'node',
    sourcemap: true,
    clean: false,
    noExternal: [/.*/],
  },
]);
