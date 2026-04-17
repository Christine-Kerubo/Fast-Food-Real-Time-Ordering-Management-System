// ============================================================
// routes/menu.js — Food items (public GET, protected POST/PUT/DELETE)
// ============================================================
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const auth    = require('../middleware/auth');

// ── GET /api/menu — public, all items ───────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, search, available } = req.query;
    let query  = 'SELECT * FROM food_items WHERE 1=1';
    const vals = [];
    let   i    = 1;

    if (category)              { query += ` AND category = $${i++}`;    vals.push(category); }
    if (available !== undefined){ query += ` AND available = $${i++}`;  vals.push(available === 'true'); }
    if (search) {
      query += ` AND (name ILIKE $${i} OR description ILIKE $${i+1})`;
      vals.push(`%${search}%`, `%${search}%`);
      i += 2;
    }

    query += ' ORDER BY category, name';
    const result = await pool.query(query, vals);
    res.json({ status: 'success', data: result.rows });
  } catch (err) {
    console.error('GET /menu error:', err.message);
    res.status(500).json({ status: 'error', message: 'Failed to fetch menu.' });
  }
});

// ── POST /api/menu — add item (admin only) ───────────────────
router.post('/', auth, async (req, res) => {
  const { name, category, price, image, description, available } = req.body;
  const validCats = ['Breakfast','Lunch','Dinner','Snacks','Drinks'];

  if (!name || !category || !price) {
    return res.status(400).json({ status: 'error', message: 'name, category and price are required.' });
  }
  if (!validCats.includes(category)) {
    return res.status(400).json({ status: 'error', message: 'Invalid category.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO food_items (name, category, price, image, description, available)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, category, price, image || '', description || '', available !== false]
    );
    res.status(201).json({ status: 'success', message: 'Item added.', data: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', message: 'Failed to add item.' });
  }
});

// ── PUT /api/menu/:id — update item (admin only) ─────────────
router.put('/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { name, category, price, image, description, available } = req.body;
  const validCats = ['Breakfast','Lunch','Dinner','Snacks','Drinks'];

  if (!name || !category || !price || !validCats.includes(category)) {
    return res.status(400).json({ status: 'error', message: 'Invalid input.' });
  }

  try {
    const result = await pool.query(
      `UPDATE food_items SET name=$1, category=$2, price=$3, image=$4, description=$5, available=$6
       WHERE id=$7 RETURNING *`,
      [name, category, price, image || '', description || '', available !== false, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Item not found.' });
    }
    res.json({ status: 'success', message: 'Item updated.', data: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ status: 'error', message: 'Failed to update item.' });
  }
});

// ── PATCH /api/menu/:id/toggle — toggle availability ─────────
router.patch('/:id/toggle', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'UPDATE food_items SET available = NOT available WHERE id=$1 RETURNING id, name, available',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Item not found.' });
    }
    res.json({ status: 'success', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to toggle availability.' });
  }
});

// ── DELETE /api/menu/:id — delete item (admin only) ──────────
router.delete('/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM food_items WHERE id=$1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Item not found.' });
    }
    res.json({ status: 'success', message: 'Item deleted.' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Failed to delete item.' });
  }
});

module.exports = router;
