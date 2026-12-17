const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const schema = fs.readFileSync('prisma/schema.prisma', 'utf8')
  .replace('provider = "sqlite"', 'provider = "postgresql"')
  .replace('provider = "prisma-client-js"', 'provider = "prisma-client-js"\n  binaryTargets = ["native", "rhel-openssl-3.0.x"]');
if (!schema.includes('provider = "postgresql"')) throw new Error('Unexpected datasource');
fs.writeFileSync('prisma/netlify.prisma', schema);
execFileSync(process.execPath, [require.resolve('prisma'), 'generate', '--schema=prisma/netlify.prisma'], {stdio:'inherit'});
