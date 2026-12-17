import { createRequire } from 'node:module';
import { signingKey } from '../lib/bootstrap.mjs';
import { preview } from '../lib/preview.mjs';
import { getDatabase } from '@netlify/database';
import serverless from 'serverless-http';


let ready;
async function initialize() {
  const database = getDatabase();
  const url = new URL(database.connectionString);
  url.searchParams.set('connection_limit', '2');
  url.searchParams.set('pgbouncer', 'true');
  Object.assign(process.env, { NODE_ENV: 'production' });
  process.env.FRONTEND_URL = 'https://ecommerce187.netlify.app';
  process.env.COMMERCE_FUNCTION = 'true';
  // Use Netlify's driver for the bootstrap query so it uses the site's search path.
  try {
    const key = await signingKey(database.pool);
    process.env.JWT_SECRET = key.secret;
    if (key.namespace) url.searchParams.set('schema', key.namespace);
    process.env.DATABASE_URL = url.href;
  } finally {
    await database.pool.end();
  }
  const requireApp = createRequire(import.meta.url);
  const app = requireApp(process.cwd() + '/apps/api/dist/server.js');
  return serverless(app);
}

export default async function handler(request, context) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/\.netlify\/functions\/api(?=\/|$)/, '/api');
  const body = await request.text();
  if (Buffer.byteLength(body) > 65536) return new Response(null, { status: 413 });
  try {
    ready ??= initialize().catch(error => { ready = undefined; throw error; });
    const run = await ready;
    const headers = Object.fromEntries(request.headers);
    delete headers['x-forwarded-for'];
    delete headers['forwarded'];
    const result = await run({
      version: '2.0', rawPath: path, rawQueryString: url.search.slice(1),
      requestContext: { http: { method: request.method, sourceIp: context.ip } },
      headers, body, isBase64Encoded: false,
    }, {});
    if (result.statusCode >= 500 && request.method === 'GET') {
      const fallback = preview(path, url.searchParams);
      if (fallback) return fallback;
    }
    const outgoing = new Headers(result.headers);
    for (const cookie of result.cookies || []) outgoing.append('Set-Cookie', cookie);
    const empty = [204, 304].includes(result.statusCode) || request.method === 'HEAD';
    return new Response(empty ? null : Buffer.from(result.body, result.isBase64Encoded ? 'base64' : 'utf8'),
      { status: result.statusCode, headers: outgoing });
  } catch (error) {
    console.error('Store function unavailable', error.name, error.code);
    if (request.method === 'GET') {
      const fallback = preview(path, url.searchParams);
      if (fallback) return fallback;
    }
    const reason = error.code === '42P01' ? 'migration-missing'
      : error.code === '42501' ? 'database-permissions'
      : /^[0-9A-Z]{5}$/.test(error.code) ? error.code
      : !process.env.NETLIFY_DB_URL ? 'database-unconfigured'
      : /^P[0-9]{4}$/.test(error.code || error.errorCode) ? error.code || error.errorCode
      : error.name === 'PrismaClientInitializationError' ? 'client-initialization' : ['ENOENT','MODULE_NOT_FOUND','ERR_REQUIRE_ESM'].includes(error.code) ? error.code : error.name === 'TypeError' ? 'adapter' : 'startup';
    return Response.json({ success: false, ...(path === '/api/health' ? { reason } : {}),
      message: 'Sign-in and ordering are temporarily unavailable.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
