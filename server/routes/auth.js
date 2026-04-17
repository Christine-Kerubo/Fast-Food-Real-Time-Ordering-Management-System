// ============================================================
// routes/auth.js — Admin signup & login (plain text passwords)
// NOTE: Passwords stored as plain text — for development only
// ============================================================
const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const pool    = require('../db');

// ── Validation helpers ───────────────────────────────────────
function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
function isValidPhone(p) { return /^\+?[0-9]{10,15}$/.test(p.replace(/[\s\-()]/g, '')); }
function isValidName(n)  { return /^[A-Za-z\s'-]{2,20}$/.test(n); }
function isStrongPassword(p) {
  return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p);
}

// ── POST /api/auth/signup ────────────────────────────────────
router.post('/signup', async (req, res) => {
  const { full_name, email, phone, password } = req.body;  // no username

  if (!full_name || !isValidName(full_name))
    return res.status(400).json({ status: 'error', message: 'Full name must be 2–20 letters only (no numbers).' });

  if (!email || !isValidEmail(email))
    return res.status(400).json({ status: 'error', message: 'Please enter a valid email address (must contain @ and .).' });

  if (!phone || !isValidPhone(phone))
    return res.status(400).json({ status: 'error', message: 'Phone number must be at least 10 digits.' });

  if (!password || !isStrongPassword(password))
    return res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters with uppercase, lowercase and a number.' });

  try {
    const cleanPhone = phone.replace(/[\s\-()]/g, '');

    // Check duplicates — no username check anymore
    const exists = await pool.query(
      'SELECT id FROM admins WHERE email=$1 OR phone=$2',
      [email.toLowerCase(), cleanPhone]
    );
    if (exists.rows.length > 0)
      return res.status(409).json({ status: 'error', message: 'Email or phone number already in use.' });

    // Store password as plain text, use full_name as username fallback
    const result = await pool.query(
      `INSERT INTO admins (full_name, username, email, phone, password)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, full_name, username, email, phone`,
      [full_name, full_name, email.toLowerCase(), cleanPhone, password]
    );

    const admin = result.rows[0];
    const token = jwt.sign(
      { id: admin.id, full_name: admin.full_name, email: admin.email },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.status(201).json({
      status:  'success',
      message: 'Account created successfully.',
      token,
      admin:   { id: admin.id, full_name: admin.full_name, email: admin.email, phone: admin.phone }
    });
  } catch (err) {
    console.error('Signup error:', err.message);
    res.status(500).json({ status: 'error', message: 'Server error during signup.' });
  }
});

// ── POST /api/auth/login (email OR phone + password) ─────────
router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password)
    return res.status(400).json({ status: 'error', message: 'Email/phone and password are required.' });

  try {
    const cleanId    = identifier.trim().toLowerCase();
    const cleanPhone = identifier.replace(/[\s\-()]/g, '');

    const result = await pool.query(
      'SELECT * FROM admins WHERE email=$1 OR phone=$2',
      [cleanId, cleanPhone]
    );

    if (result.rows.length === 0)
      return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });

    const admin = result.rows[0];

    // Plain text password comparison
    if (password !== admin.password)
      return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });

    const token = jwt.sign(
      { id: admin.id, full_name: admin.full_name, email: admin.email },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      status:  'success',
      message: 'Login successful.',
      token,
      admin:   {
        id:        admin.id,
        full_name: admin.full_name,
        username:  admin.username,
        email:     admin.email,
        phone:     admin.phone
      }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ status: 'error', message: 'Server error during login.' });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────
const authMiddleware = require('../middleware/auth');
router.get('/me', authMiddleware, (req, res) => {
  res.json({ status: 'success', admin: req.admin });
});

module.exports = router;
