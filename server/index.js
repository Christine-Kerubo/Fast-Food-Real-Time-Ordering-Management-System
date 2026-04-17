// ============================================================
// index.js — GambiiBite Express API server
// ============================================================
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();

// ── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── API Routes (BEFORE static files) ────────────────────────
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/menu',    require('./routes/menu'));
app.use('/api/orders',  require('./routes/orders'));
app.use('/api/reports', require('./routes/reports'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'GambiiBite API is running' });
});

// ── Root → always serve landing page ────────────────────────
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'landing.html'));
});

// ── Named HTML routes — explicit so no ambiguity ─────────────
app.get('/landing.html', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'landing.html'));
});
app.get('/index.html', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});
app.get('/admin.html', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'admin.html'));
});
app.get('/auth.html', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'auth.html'));
});

// ── Serve all other static files (css, js, images, html) ────
app.use(express.static(path.join(__dirname, '..')));

// ── Start server ─────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🍔 GambiiBite API running at http://localhost:${PORT}`);
  console.log(`   Landing : http://localhost:${PORT}/`);
  console.log(`   Customer: http://localhost:${PORT}/index.html`);
  console.log(`   Admin   : http://localhost:${PORT}/admin.html`);
  console.log(`   API     : http://localhost:${PORT}/api/health`);
});
