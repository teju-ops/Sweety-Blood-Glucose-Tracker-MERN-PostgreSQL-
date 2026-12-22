const express = require('express');
const db = require('../db');
const authenticateToken = require('../middleware/auth');
const {
  SLOT_ORDER_SQL,
  getTodayDateString,
  isValidDateString,
} = require('../utils/validation');

const router = express.Router();
router.use(authenticateToken);

function getStats(readings) {
  if (readings.length === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }

  const values = readings.map((item) => item.value);
  const sum = values.reduce((total, num) => total + num, 0);

  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Number((sum / values.length).toFixed(1)),
  };
}

function formatDateObj(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const start = new Date(year, month - 2, 1);
  const end = new Date(year, month - 1, 0);

  return {
    start: formatDateObj(start),
    end: formatDateObj(end),
  };
}

router.get('/', async (req, res) => {
  try {
    const selectedDate = req.query.date || getTodayDateString();

    if (!isValidDateString(selectedDate)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const [year, month] = selectedDate.split('-');
    const monthStart = `${year}-${month}-01`;
    const prevMonth = getPreviousMonthRange(selectedDate);

    const result = await db.query(
      `SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, value
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date ASC, ${SLOT_ORDER_SQL}`,
      [req.user.id, prevMonth.start, selectedDate]
    );

    const rows = result.rows;
    const dailyReadings = rows.filter((item) => item.reading_date === selectedDate);
    const mtdReadings = rows.filter(
      (item) => item.reading_date >= monthStart && item.reading_date <= selectedDate
    );
    const monthlyReadings = rows.filter(
      (item) => item.reading_date >= prevMonth.start && item.reading_date <= prevMonth.end
    );

    res.json({
      selectedDate,
      daily: {
        range: { start: selectedDate, end: selectedDate },
        ...getStats(dailyReadings),
        readings: dailyReadings,
      },
      monthToDate: {
        range: { start: monthStart, end: selectedDate },
        ...getStats(mtdReadings),
        readings: mtdReadings,
      },
      monthly: {
        range: { start: prevMonth.start, end: prevMonth.end },
        ...getStats(monthlyReadings),
        readings: monthlyReadings,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Failed to generate reports.' });
  }
});

module.exports = router;
