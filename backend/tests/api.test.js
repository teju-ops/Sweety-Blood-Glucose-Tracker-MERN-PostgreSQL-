process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');
const db = require('../db');

let tokenUserA;
let tokenUserB;

beforeAll(async () => {
  await db.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');

  const resA = await request(app).post('/api/auth/register').send({
    name: 'Alice',
    email: 'alice@example.com',
    password: 'password123',
  });
  tokenUserA = resA.body.token;

  const resB = await request(app).post('/api/auth/register').send({
    name: 'Bob',
    email: 'bob@example.com',
    password: 'password123',
  });
  tokenUserB = resB.body.token;
});

afterAll(async () => {
  await db.pool.end();
});

describe('Sweety API Tests', () => {
  test('Stores hashed password with bcrypt, never plain text', async () => {
    const res = await db.query('SELECT password_hash FROM users WHERE email = $1', [
      'alice@example.com',
    ]);
    expect(res.rows.length).toBe(1);
    expect(res.rows[0].password_hash).not.toBe('password123');
    expect(res.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('Rejects duplicate email registration and supports login + /me', async () => {
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('EMAIL_EXISTS');

    const unknown = await request(app).post('/api/auth/login').send({
      email: 'newuser@example.com',
      password: 'password123',
    });
    expect(unknown.status).toBe(404);
    expect(unknown.body.code).toBe('USER_NOT_FOUND');

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrongpassword',
    });
    expect(wrongPwd.status).toBe(401);
    expect(wrongPwd.body.code).toBe('INVALID_PASSWORD');

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alice@example.com');
  });

  test('Rejects unauthenticated access to readings', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('Rejects missing glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'Morning (fasting)',
        value: '',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  test('Rejects glucose value outside 40-600 or non-integer', async () => {
    for (const badValue of [39, 601, 120.5, '120.5', 'abc']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          reading_date: '2026-10-15',
          time_slot: 'Morning (fasting)',
          value: badValue,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  test('Rejects future date', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2099-01-01',
        time_slot: 'Morning (fasting)',
        value: 110,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('Adds reading and prevents duplicate slot on same day', async () => {
    const first = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'After lunch',
        value: 145,
      });

    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'After lunch',
        value: 150,
      });

    expect(duplicate.status).toBe(400);
    expect(duplicate.body.error).toBe(
      'You already have an After lunch reading for this date.'
    );
  });

  test('User B cannot see, update, or delete User A readings', async () => {
    const listA = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`);
    const targetId = listA.body[0].id;

    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenUserB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.length).toBe(0);

    const putB = await request(app)
      .put(`/api/readings/${targetId}`)
      .set('Authorization', `Bearer ${tokenUserB}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'After lunch',
        value: 130,
      });
    expect(putB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/readings/${targetId}`)
      .set('Authorization', `Bearer ${tokenUserB}`);
    expect(delB.status).toBe(404);
  });

  test('Updates and deletes own reading', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserB}`)
      .send({
        reading_date: '2026-10-14',
        time_slot: 'Morning (fasting)',
        value: 98,
      });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/readings/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenUserB}`)
      .send({
        reading_date: '2026-10-14',
        time_slot: 'Morning (fasting)',
        value: 102,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.value).toBe(102);

    const deleted = await request(app)
      .delete(`/api/readings/${created.body.id}`)
      .set('Authorization', `Bearer ${tokenUserB}`);
    expect(deleted.status).toBe(200);
  });

  test('Reports calculate Daily, Month-to-Date, and Monthly (previous month) accurately', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-10-15',
        time_slot: 'Morning (fasting)',
        value: 100,
      });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-10-05',
        time_slot: 'Morning (fasting)',
        value: 115,
      });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenUserA}`)
      .send({
        reading_date: '2026-09-20',
        time_slot: 'After dinner',
        value: 160,
      });

    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${tokenUserA}`);

    expect(res.status).toBe(200);
    expect(res.body.daily.count).toBe(2);
    expect(res.body.daily.highest).toBe(145);
    expect(res.body.daily.lowest).toBe(100);
    expect(res.body.daily.average).toBe(122.5);
    expect(res.body.daily.readings.length).toBe(2);

    expect(res.body.monthToDate.count).toBe(3);
    expect(res.body.monthToDate.average).toBe(120);
    expect(res.body.monthToDate.readings.length).toBe(3);

    expect(res.body.monthly.count).toBe(1);
    expect(res.body.monthly.highest).toBe(160);
    expect(res.body.monthly.range).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
    });
    expect(res.body.monthly.readings.length).toBe(1);
  });

  test('Supports pagination on GET /api/readings', async () => {
    const res = await request(app)
      .get('/api/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${tokenUserA}`);

    expect(res.status).toBe(200);
    expect(res.body.readings.length).toBe(2);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
    });
  });

  test('Handles empty reports and January -> December rollover', async () => {
    const res = await request(app)
      .get('/api/reports?date=2026-01-15')
      .set('Authorization', `Bearer ${tokenUserB}`);

    expect(res.status).toBe(200);
    expect(res.body.daily.count).toBe(0);
    expect(res.body.daily.average).toBeNull();
    expect(res.body.monthly.range).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
  });
});
