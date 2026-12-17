import { readFile } from 'node:fs/promises';

const keyQuery = 'SELECT secret, current_schema() AS namespace FROM "StoreSigningKey" WHERE id = 1';

export async function signingKey(pool) {
  try {
    return (await pool.query(keyQuery)).rows[0];
  } catch (error) {
    if (error.code !== '42P01') throw error;
  }

  // A new database may be attached after a deploy. Never reset an existing store.
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(187, 1)');
    const { rows: [state] } = await db.query(`
      SELECT to_regclass('"StoreSigningKey"') IS NOT NULL AS initialized,
             to_regclass('"Product"') IS NOT NULL AS existing
    `);
    if (!state.initialized) {
      const schema = await readFile('netlify/database/migrations/20261217110000_store.sql', 'utf8');
      if (!state.existing) {
        // Plain CREATE TABLE statements deliberately abort on any conflicting object.
        await db.query(schema);
        await db.query(await readFile('netlify/database/migrations/20261217110100_catalogue.sql', 'utf8'));
      } else {
        await db.query('CREATE TABLE "StoreSigningKey" (id INTEGER PRIMARY KEY CHECK (id = 1), secret TEXT NOT NULL)');
        await db.query('INSERT INTO "StoreSigningKey" VALUES (1, gen_random_uuid()::text || gen_random_uuid()::text)');
      }
    }
    const { rows: [key] } = await db.query(keyQuery);
    await db.query('COMMIT');
    return key;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}
