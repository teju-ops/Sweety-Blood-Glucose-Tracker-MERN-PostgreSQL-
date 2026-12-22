const express = require('express');
const db = require('../db');
const authenticateToken = require('../middleware/auth');
const {
  SLOT_ORDER_SQL,
  isValidDateString,
  validateReadingInput,
} = require('../utils/validation');

const router = express.Router();
router.use(authenticateToken);

function parseId(rawId) {
  if (!/^\d+$/.test(String(rawId))) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function checkDayRules(userId, date, slot, excludeId = null) {
  const query = excludeId
    ? 'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id != $3'
    : 'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2';
  const params = excludeId ? [userId, date, excludeId] : [userId, date];

  const result = await db.query(query, params);
  const sameSlot = result.rows.find((row) => row.time_slot === slot);

  if (sameSlot) {
    return `You already have an ${slot} reading for this date.`;
  }
  if (result.rows.length >= 4) {
    return 'You can add only 4 readings per day.';
  }
  return null;
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, date } = req.query;
    const params = [req.user.id];
    let whereSql = 'WHERE user_id = $1';

    if (date) {
      if (!isValidDateString(date)) {
        return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
      }
      params.push(date);
      whereSql += ` AND reading_date = $${params.length}`;
    }

    const usePagination = page !== undefined || limit !== undefined;

    if (!usePagination) {
      const result = await db.query(
        `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, value
         FROM readings
         ${whereSql}
         ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}`,
        params
      );
      return res.json(result.rows);
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (currentPage - 1) * pageLimit;

    const countResult = await db.query(
      `SELECT COUNT(*) AS total FROM readings ${whereSql}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);
    const totalPages = Math.max(1, Math.ceil(total / pageLimit));

    const dataParams = [...params, pageLimit, offset];
    const result = await db.query(
      `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, value
       FROM readings
       ${whereSql}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    res.json({
      readings: result.rows,
      pagination: {
        page: currentPage,
        limit: pageLimit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Failed to fetch readings.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { reading_date, time_slot, value } = req.body || {};
    const error = validateReadingInput({ reading_date, time_slot, value });
    if (error) {
      return res.status(400).json({ error });
    }

    const ruleError = await checkDayRules(req.user.id, reading_date, time_slot);
    if (ruleError) {
      return res.status(400).json({ error: ruleError });
    }

    const result = await db.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, value`,
      [req.user.id, reading_date, time_slot, Number(value)]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res
        .status(400)
        .json({ error: `You already have an ${req.body?.time_slot} reading for this date.` });
    }
    console.error(err.message);
    res.status(500).json({ error: 'Failed to add reading.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const readingId = parseId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const { reading_date, time_slot, value } = req.body || {};
    const error = validateReadingInput({ reading_date, time_slot, value });
    if (error) {
      return res.status(400).json({ error });
    }

    const found = await db.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [readingId, req.user.id]
    );
    if (found.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const ruleError = await checkDayRules(req.user.id, reading_date, time_slot, readingId);
    if (ruleError) {
      return res.status(400).json({ error: ruleError });
    }

    const result = await db.query(
      `UPDATE readings
       SET reading_date = $1, time_slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, value`,
      [reading_date, time_slot, Number(value), readingId, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res
        .status(400)
        .json({ error: `You already have an ${req.body?.time_slot} reading for this date.` });
    }
    console.error(err.message);
    res.status(500).json({ error: 'Failed to update reading.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const readingId = parseId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const result = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    res.json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Failed to delete reading.' });
  }
});

module.exports = router;
