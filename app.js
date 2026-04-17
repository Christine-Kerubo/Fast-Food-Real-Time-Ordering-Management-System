// ============================================================
// app.js -- GambiiBite shared API layer
// All data now comes from the Node/PostgreSQL backend
// ============================================================

var API_BASE = 'http://localhost:3000/api';

// ── Auth helpers ─────────────────────────────────────────────
function getToken() { return localStorage.getItem('gb_token'); }
function getAdmin() {
  var a = localStorage.getItem('gb_admin');
  return a ? JSON.parse(a) : null;
}
function clearAuth() {
  localStorage.removeItem('gb_token');
  localStorage.removeItem('gb_admin');
}

// ── Authenticated fetch ───────────────────────────────────────
function authFetch(url, options) {
  options = options || {};
  options.headers = options.headers || {};
  options.headers['Content-Type'] = 'application/json';
  var token = getToken();
  if (token) options.headers['Authorization'] = 'Bearer ' + token;
  return fetch(url, options).then(function(r) { return r.json(); });
}

// ── DB object — mirrors old localStorage DB interface ─────────
var DB = {

  // MENU
  getMenu: function() {
    return fetch(API_BASE + '/menu')
      .then(function(r) { return r.json(); })
      .then(function(d) { return d.data || []; });
  },

  addMenuItem: function(item) {
    return authFetch(API_BASE + '/menu', {
      method: 'POST',
      body: JSON.stringify(item)
    });
  },

  updateMenuItem: function(id, item) {
    return authFetch(API_BASE + '/menu/' + id, {
      method: 'PUT',
      body: JSON.stringify(item)
    });
  },

  deleteMenuItem: function(id) {
    return authFetch(API_BASE + '/menu/' + id, { method: 'DELETE' });
  },

  toggleAvailability: function(id) {
    return authFetch(API_BASE + '/menu/' + id + '/toggle', { method: 'PATCH' });
  },

  // ORDERS
  placeOrder: function(order) {
    return fetch(API_BASE + '/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    }).then(function(r) { return r.json(); });
  },

  getOrders: function(status) {
    var url = API_BASE + '/orders';
    if (status) url += '?status=' + status;
    return authFetch(url).then(function(d) { return d.data || []; });
  },

  getOrderById: function(ref) {
    return fetch(API_BASE + '/orders/' + ref)
      .then(function(r) { return r.json(); })
      .then(function(d) { return d.data || null; });
  },

  updateOrderStatus: function(ref, status) {
    return authFetch(API_BASE + '/orders/' + ref + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: status })
    });
  },

  // REPORTS
  getReports: function() {
    return authFetch(API_BASE + '/reports').then(function(d) { return d.data || null; });
  }
};

// ── Utility functions ─────────────────────────────────────────
function generateOrderId() {
  return 'GB-' + Date.now().toString(36).toUpperCase() + '-' +
         Math.random().toString(36).slice(2,6).toUpperCase();
}

function getTimeSuggestion() {
  var h = new Date().getHours();
  if (h >= 6  && h < 11) return 'Breakfast';
  if (h >= 11 && h < 15) return 'Lunch';
  if (h >= 15 && h < 18) return 'Snacks';
  if (h >= 18 && h < 22) return 'Dinner';
  return 'Drinks';
}

function fmt(n) {
  return 'KSh ' + Number(n).toLocaleString('en-KE', { minimumFractionDigits: 0 });
}

function fmtTime(ts) {
  return new Date(ts).toLocaleString('en-KE');
}
