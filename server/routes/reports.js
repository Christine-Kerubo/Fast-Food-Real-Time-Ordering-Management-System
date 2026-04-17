// ============================================================
// routes/reports.js — Management Reporting Module
// GET /api/reports  (admin only)
// ============================================================
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const auth    = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const orders = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    const rows   = orders.rows;

    // ── 1. KPI SUMMARY ──────────────────────────────────────
    const total     = rows.length;
    const completed = rows.filter(o => o.status === 'Completed');
    const pending   = rows.filter(o => o.status === 'Pending');
    const preparing = rows.filter(o => o.status === 'Preparing');
    const revenue   = completed.reduce((s, o) => s + parseFloat(o.total), 0);
    const avgOrder  = completed.length ? revenue / completed.length : 0;

    // ── 2. PAYMENT BREAKDOWN ────────────────────────────────
    const payCount = { Cash: 0, 'M-Pesa': 0, Card: 0 };
    rows.forEach(o => { if (payCount[o.payment] !== undefined) payCount[o.payment]++; });

    // ── 3. ORDER TYPE SPLIT ─────────────────────────────────
    const typeCount = { 'Eat-in': 0, Takeaway: 0 };
    rows.forEach(o => { if (typeCount[o.order_type] !== undefined) typeCount[o.order_type]++; });

    // ── 4. TOP SELLING ITEMS ────────────────────────────────
    const itemMap = {};
    rows.forEach(o => {
      let items = o.items;
      if (typeof items === 'string') { try { items = JSON.parse(items); } catch(e) { items = []; } }
      if (!Array.isArray(items)) return;
      items.forEach(i => {
        const key = i.name;
        if (!itemMap[key]) itemMap[key] = { name: key, qty: 0, revenue: 0 };
        const qty = parseInt(i.qty || i.quantity || 1);
        itemMap[key].qty     += qty;
        itemMap[key].revenue += qty * parseFloat(i.price || 0);
      });
    });
    const topItems = Object.values(itemMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    // ── 5. HOURLY ORDER DISTRIBUTION ────────────────────────
    const hourly = Array(24).fill(0);
    rows.forEach(o => {
      const h = new Date(o.created_at).getHours();
      hourly[h]++;
    });

    // ── 6. DAILY REVENUE (last 14 days) ─────────────────────
    const dailyMap = {};
    const now = new Date();
    for (let d = 13; d >= 0; d--) {
      const day = new Date(now);
      day.setDate(now.getDate() - d);
      const key = day.toISOString().slice(0, 10);
      dailyMap[key] = { date: key, orders: 0, revenue: 0 };
    }
    rows.forEach(o => {
      const key = new Date(o.created_at).toISOString().slice(0, 10);
      if (dailyMap[key]) {
        dailyMap[key].orders++;
        if (o.status === 'Completed') dailyMap[key].revenue += parseFloat(o.total);
      }
    });
    const daily = Object.values(dailyMap);

    // ── 7. PROCESSING TIME (Pending → Completed) ────────────
    const processingTimes = [];
    completed.forEach(o => {
      let hist = o.status_history;
      if (typeof hist === 'string') { try { hist = JSON.parse(hist); } catch(e) { hist = []; } }
      if (!Array.isArray(hist)) return;
      const pendingEntry   = hist.find(h => h.status === 'Pending');
      const completedEntry = hist.find(h => h.status === 'Completed');
      if (pendingEntry && completedEntry) {
        const mins = (new Date(completedEntry.time) - new Date(pendingEntry.time)) / 60000;
        if (mins > 0 && mins < 300) processingTimes.push(Math.round(mins));
      }
    });
    const avgProcessing = processingTimes.length
      ? Math.round(processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length)
      : null;
    const minProcessing = processingTimes.length ? Math.min(...processingTimes) : null;
    const maxProcessing = processingTimes.length ? Math.max(...processingTimes) : null;

    // ── 8. CATEGORY REVENUE ─────────────────────────────────
    const catMap = {};
    rows.forEach(o => {
      if (o.status !== 'Completed') return;
      let items = o.items;
      if (typeof items === 'string') { try { items = JSON.parse(items); } catch(e) { items = []; } }
      if (!Array.isArray(items)) return;
      // We don't store category in order items, so skip category breakdown
    });

    res.json({
      status: 'success',
      data: {
        summary: {
          total_orders:    total,
          completed:       completed.length,
          pending:         pending.length,
          preparing:       preparing.length,
          total_revenue:   parseFloat(revenue.toFixed(2)),
          avg_order_value: parseFloat(avgOrder.toFixed(2)),
          completion_rate: total ? Math.round((completed.length / total) * 100) : 0
        },
        payment_breakdown: payCount,
        order_type_split:  typeCount,
        top_items:         topItems,
        hourly_distribution: hourly,
        daily_last14:      daily,
        processing_time: {
          avg_minutes: avgProcessing,
          min_minutes: minProcessing,
          max_minutes: maxProcessing,
          sample_size: processingTimes.length
        },
        recent_completed: completed.slice(0, 10).map(o => ({
          order_ref:     o.order_ref,
          customer_name: o.customer_name,
          total:         o.total,
          payment:       o.payment,
          order_type:    o.order_type,
          created_at:    o.created_at
        }))
      }
    });
  } catch (err) {
    console.error('Reports error:', err.message);
    res.status(500).json({ status: 'error', message: 'Failed to generate report.' });
  }
});

module.exports = router;
