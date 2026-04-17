// ============================================================
// routes/orders.js — Orders (public POST, protected GET/PATCH)
// ============================================================
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const auth    = require('../middleware/auth');

// Generate order ref
function genRef() {
  return 'GB-' + Date.now().toString(36).toUpperCase() + '-' +
         Math.random().toString(36).slice(2,6).toUpperCase();
}

// ── POST /api/orders — place order (public) ──────────────────
router.post('/', async (req, res) => {
  const { customer_name, order_type, payment, items, total } = req.body;
  const validTypes    = ['Eat-in','Takeaway'];
  const validPayments = ['Cash','M-Pesa','Card'];

  if (!validTypes.includes(order_type)) {
    return res.status(400).json({ status: 'error', message: 'Invalid order type.' });
  }
  if (!validPayments.includes(payment)) {
    return res.status(400).json({ status: 'error', message: 'Invalid payment method.' });
  }
  if (!items || !items.length) {
    return res.status(400).json({ status: 'error', message: 'Cart is empty.' });
  }

  const order_ref      = genRef();
  const status_history = [{ status: 'Pending', time: new Date().toISOString() }];

  try {
    const result = await pool.query(
      `INSERT INTO orders (order_ref, customer_name, items, total, order_type, payment, status, status_history)
       VALUES ($1,$2,$3,$4,$5,$6,'Pending',$7) RETURNING *`,
      [order_ref, customer_name || 'Guest', JSON.stringify(items), total,
       order_type, payment, JSON.stringify(status_history)]
    );
    res.status(201).json({
      status:    'success',
      message:   'Order placed successfully.',
      order_ref,
      data:      result.rows[0]
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', message: 'Failed to place order.' });
  }
});

// ── GET /api/orders — all orders (admin only) ────────────────
router.get('/', auth, async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM orders';
    const vals = [];
    if (status) { query += ' WHERE status = $1'; vals.push(status); }
    query += ' ORDER BY created_at DESC';
    const result = await pool.query(query, vals);
    res.json({ status: 'success', data: result.rows });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to fetch orders.' });
  }
});

// ── GET /api/orders/:ref — single order by ref (public) ──────
router.get('/:ref', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM orders WHERE order_ref = $1',
      [req.params.ref.toUpperCase()]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Order not found.' });
    }
    res.json({ status: 'success', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to fetch order.' });
  }
});

// ── PATCH /api/orders/:ref/status — update status (admin only)
router.patch('/:ref/status', auth, async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['Pending','Preparing','Completed'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ status: 'error', message: 'Invalid status.' });
  }

  try {
    // Get current history
    const current = await pool.query(
      'SELECT status_history FROM orders WHERE order_ref = $1',
      [req.params.ref.toUpperCase()]
    );
    if (current.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Order not found.' });
    }

    const history = current.rows[0].status_history || [];
    history.push({ status, time: new Date().toISOString() });

    const result = await pool.query(
      `UPDATE orders SET status=$1, status_history=$2
       WHERE order_ref=$3 RETURNING order_ref, status, status_history`,
      [status, JSON.stringify(history), req.params.ref.toUpperCase()]
    );
    res.json({ status: 'success', message: `Order moved to ${status}.`, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to update status.' });
  }
});

module.exports = router;
