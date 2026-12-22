const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function main() {
  const adminUrl = new URL(process.env.DATABASE_URL);
  adminUrl.pathname = '/postgres';

  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();

  for (const dbName of ['sweety_db', 'sweety_test_db']) {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rowCount === 0) {
      await admin.query(`CREATE DATABASE ${dbName}`);
      console.log(`Created database: ${dbName}`);
    } else {
      console.log(`Database already exists: ${dbName}`);
    }
  }
  await admin.end();

  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  for (const connStr of [process.env.DATABASE_URL, process.env.TEST_DATABASE_URL]) {
    const client = new Client({ connectionString: connStr });
    await client.connect();
    await client.query(schemaSql);
    const tables = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    const dbName = new URL(connStr).pathname.slice(1);
    console.log(`Schema applied to ${dbName} -> tables: ${tables.rows.map((r) => r.table_name).join(', ')}`);
    await client.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.code || err.message);
  process.exit(1);
});
