const path = require('path');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const db = require('../db');

const DEMO_USER = {
  name: 'Maya Lin',
  email: 'maya@example.com',
  password: 'password123',
};

const SAMPLE_READINGS = [
  ['2026-11-03', 'Morning (fasting)', 96],
  ['2026-11-03', 'After lunch', 138],
  ['2026-11-06', 'Morning (fasting)', 101],
  ['2026-11-06', 'After breakfast', 142],
  ['2026-11-10', 'Morning (fasting)', 94],
  ['2026-11-10', 'After dinner', 151],
  ['2026-11-14', 'After breakfast', 135],
  ['2026-11-14', 'After lunch', 148],
  ['2026-11-18', 'Morning (fasting)', 99],
  ['2026-11-18', 'After dinner', 160],
  ['2026-11-23', 'Morning (fasting)', 92],
  ['2026-11-23', 'After lunch', 131],
  ['2026-12-02', 'Morning (fasting)', 97],
  ['2026-12-02', 'After breakfast', 136],
  ['2026-12-05', 'Morning (fasting)', 102],
  ['2026-12-05', 'After lunch', 146],
  ['2026-12-08', 'After breakfast', 139],
  ['2026-12-08', 'After dinner', 154],
  ['2026-12-11', 'Morning (fasting)', 95],
  ['2026-12-11', 'After lunch', 141],
  ['2026-12-14', 'Morning (fasting)', 100],
  ['2026-12-14', 'After dinner', 149],
  ['2026-12-17', 'Morning (fasting)', 93],
  ['2026-12-17', 'After breakfast', 129],
  ['2026-12-17', 'After lunch', 137],
  ['2026-12-20', 'Morning (fasting)', 98],
  ['2026-12-20', 'After lunch', 144],
  ['2026-12-21', 'Morning (fasting)', 96],
  ['2026-12-21', 'After dinner', 145],
];

async function seed() {
  let userResult = await db.query(
    'SELECT id FROM users WHERE email = $1',
    [DEMO_USER.email]
  );

  let userId;
  if (userResult.rows.length > 0) {
    userId = userResult.rows[0].id;
    console.log(`Demo user already exists: ${DEMO_USER.email}`);
  } else {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const created = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    userId = created.rows[0].id;
    console.log(`Created demo user: ${DEMO_USER.email}`);
  }

  let added = 0;
  for (const [date, slot, value] of SAMPLE_READINGS) {
    const res = await db.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
      [userId, date, slot, value]
    );
    added += res.rowCount;
  }

  console.log(`Seed complete. Added ${added} new readings.`);
  console.log(`Login email: ${DEMO_USER.email}`);
  console.log(`Login password: ${DEMO_USER.password}`);
  await db.pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
