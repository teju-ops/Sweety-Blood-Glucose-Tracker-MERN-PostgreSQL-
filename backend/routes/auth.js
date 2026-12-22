const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function sendServerError(res, err, fallback) {
  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({ error: 'Cannot connect to database. Please start PostgreSQL.' });
  }
  console.error(err.message);
  return res.status(500).json({ error: fallback });
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);

    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'You are already signed up with this email. Please log in instead.',
        code: 'EMAIL_EXISTS',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name.trim(), cleanEmail, passwordHash]
    );

    const user = result.rows[0];
    const token = createToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'You are already signed up with this email. Please log in instead.',
        code: 'EMAIL_EXISTS',
      });
    }
    sendServerError(res, err, 'Server error during registration.');
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !email.trim() || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const result = await db.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'No account found with this email. Please sign up if you are a new user.',
        code: 'USER_NOT_FOUND',
      });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        error: 'Incorrect password for this account. Please try again.',
        code: 'INVALID_PASSWORD',
      });
    }

    const safeUser = { id: user.id, name: user.name, email: user.email };
    const token = createToken(safeUser);
    res.json({ user: safeUser, token });
  } catch (err) {
    sendServerError(res, err, 'Server error during login.');
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, email FROM users WHERE id = $1', [
      req.user.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    sendServerError(res, err, 'Failed to load user profile.');
  }
});

module.exports = router;
