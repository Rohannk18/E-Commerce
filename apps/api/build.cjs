const { buildSync } = require('esbuild');
const netlify = process.argv.includes('--netlify');
const options = {
  entryPoints: ['src/server.ts'],
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  bundle: true,
  alias: { '@commerceflow/shared': '../../packages/shared/src/index.ts' },
};
if (netlify) {
  // Keep the CJS dependency tree inside a factory so configuration runs after DB setup.
  const bundle = buildSync({ ...options, write: false, external: ['@prisma/client'] });
  const source = bundle.outputFiles[0].text.replaceAll('require("@prisma/client")', 'prismaModule');
  require('node:fs').writeFileSync('../../netlify/lib/runtime.mjs', [
    "import { createRequire } from 'node:module';",
    "import prismaModule from '@prisma/client';",
    "const require = createRequire(import.meta.url);",
    "export function createApp() {",
    "const module = { exports: {} }, exports = module.exports, __dirname = process.cwd();",
    source,
    "return module.exports.default;",
    "}",
  ].join('\n'));
} else {
  buildSync({ ...options, packages: 'external', outfile: 'dist/server.js',
    footer: { js: 'module.exports = module.exports.default;' } });
}
