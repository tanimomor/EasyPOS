/** Rules that keep the layers apart. Run with `npx depcruise src`. */
module.exports = {
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
  forbidden: [
    {
      name: 'controller-goes-through-service',
      severity: 'error',
      comment: 'A controller calls the service, never the repository or the database.',
      from: { path: '\\.controller\\.ts$' },
      to: { path: ['\\.repository\\.ts$', '\\.schema\\.ts$', '^src/db/'] },
    },
    {
      name: 'service-does-not-know-http',
      severity: 'error',
      comment: 'A service knows nothing about Express.',
      from: { path: '\\.service\\.ts$' },
      to: { path: 'node_modules/(@types/)?express/' },
    },
    {
      name: 'only-repository-queries',
      severity: 'error',
      comment: 'Only repositories talk to the database.',
      from: { path: '^src/', pathNot: ['\\.repository\\.ts$', '^src/db/', '\\.schema\\.ts$', '\\.test\\.ts$', '^src/jobs/'] },
      to: { path: 'node_modules/(drizzle-orm|pg|@types/pg)/' },
    },
    {
      name: 'modules-meet-at-index',
      severity: 'error',
      comment: 'One module uses another only through its index.ts (its service), never its repository or table.',
      from: { path: '^src/modules/([^/]+)/' },
      // A table may name another module's table for a foreign key (`.schema.ts`); it must not query it.
      to: { path: '^src/modules/[^/]+/(?!index\\.ts$)', pathNot: ['^src/modules/$1/', '\\.schema\\.ts$'] },
    },
    {
      name: 'lib-knows-no-module',
      severity: 'error',
      from: { path: '^src/(lib|middleware|db|config)/' },
      to: { path: '^src/modules/', pathNot: '^src/modules/[^/]+/[^/]+\\.schema\\.ts$' },
    },
  ],
};
