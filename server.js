'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, getPortfolio, getAdminData } = require('./db');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'salman123';
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_MS = 1000 * 60 * 60 * 12;

const sessions = new Map(); // token -> expiresAt
const contactHits = new Map(); // ip -> [timestamps]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function json(res, status, obj, extraHeaders = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function readBody(req, max = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > max) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const clean = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const cleanInt = (v, max = 1e9) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
};

function isAuthed(req) {
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim());
  const fromCookie = cookie.find(s => s.startsWith('sk_admin='))?.slice(9);
  const auth = req.headers.authorization || '';
  const token = fromCookie || (auth.startsWith('Bearer ') ? auth.slice(7) : '');
  if (!token) return false;
  const exp = sessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) { sessions.delete(token); return false; }
  return true;
}

function requireAdmin(req, res) {
  if (isAuthed(req)) return true;
  json(res, 401, { error: 'Unauthorized' });
  return false;
}

function serveStatic(req, res, urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return json(res, 400, { error: 'Bad path' }); }
  const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const full = path.resolve(PUBLIC_DIR, rel);
  if (!full.startsWith(PUBLIC_DIR + path.sep)) return json(res, 403, { error: 'Forbidden' });
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) return json(res, 404, { error: 'Not found' });
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(full).pipe(res);
  });
}

const LIST_TABLES = {
  experience: ['role', 'org', 'period'],
  education: ['degree', 'institute', 'period', 'score'],
  skills: ['name', 'category'],
  languages: ['name', 'level'],
};

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  // --- Public ---
  if (p === '/api/portfolio' && method === 'GET') {
    return json(res, 200, getPortfolio());
  }

  if (p === '/api/views' && method === 'POST') {
    db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'page_views'").run();
    const views = db.prepare("SELECT value FROM stats WHERE key = 'page_views'").get().value;
    return json(res, 200, { views });
  }

  if (p === '/api/contact' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const hits = (contactHits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
    if (hits.length >= 5) return json(res, 429, { error: 'Too many messages. Try again later.' });
    hits.push(now);
    contactHits.set(ip, hits);

    let body;
    try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
    const name = clean(body.name, 100);
    const email = clean(body.email, 150);
    const text = clean(body.body, 2000);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || text.length < 5) {
      return json(res, 400, { error: 'Please enter a valid name, email and message.' });
    }
    db.prepare('INSERT INTO messages (name, email, body) VALUES (?, ?, ?)').run(name, email, text);
    db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'messages_count'").run();
    return json(res, 201, { ok: true, message: 'Thanks! Your message has been saved.' });
  }

  // --- Admin auth ---
  if (p === '/api/admin/login' && method === 'POST') {
    let body;
    try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
    const pass = typeof body.password === 'string' ? body.password : '';
    const a = Buffer.from(pass);
    const b = Buffer.from(ADMIN_PASSWORD);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return json(res, 401, { error: 'Wrong password' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    return json(res, 200, { ok: true }, {
      'Set-Cookie': `sk_admin=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_MS / 1000)}`,
    });
  }

  if (p === '/api/admin/logout' && method === 'POST') {
    const cookie = (req.headers.cookie || '').split(';').map(s => s.trim());
    const token = cookie.find(s => s.startsWith('sk_admin='))?.slice(9);
    if (token) sessions.delete(token);
    return json(res, 200, { ok: true }, { 'Set-Cookie': 'sk_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
  }

  if (!p.startsWith('/api/admin/')) return json(res, 404, { error: 'Not found' });
  if (!requireAdmin(req, res)) return;

  if (p === '/api/admin/data' && method === 'GET') return json(res, 200, getAdminData());

  if (p === '/api/admin/profile' && method === 'PUT') {
    let body;
    try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
    db.prepare(`UPDATE profile SET name=?, title=?, tagline=?, about=?, location=?, phone=?, email=?, updated_at=datetime('now') WHERE id=1`).run(
      clean(body.name, 100), clean(body.title, 150), clean(body.tagline, 200),
      clean(body.about, 3000), clean(body.location, 200), clean(body.phone, 60), clean(body.email, 150)
    );
    return json(res, 200, { ok: true, profile: getPortfolio().profile });
  }

  // List item add / update / delete
  const m = p.match(/^\/api\/admin\/(experience|education|skills|languages)(?:\/(\d+))?$/);
  if (m) {
    const table = m[1];
    const cols = LIST_TABLES[table];
    const id = m[2] ? cleanInt(m[2]) : null;

    if (method === 'POST' && !id) {
      let body;
      try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
      const vals = cols.map(c => clean(body[c], 300));
      if (vals.some(v => !v)) return json(res, 400, { error: 'All fields are required' });
      const order = cleanInt(body.sort_order, 9999) ?? 99;
      db.prepare(`INSERT INTO ${table} (${cols.join(',')}, sort_order) VALUES (${cols.map(() => '?').join(',')}, ?)`).run(...vals, order);
      return json(res, 201, { ok: true });
    }

    if (method === 'PUT' && id) {
      let body;
      try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
      const vals = cols.map(c => clean(body[c], 300));
      if (vals.some(v => !v)) return json(res, 400, { error: 'All fields are required' });
      const order = cleanInt(body.sort_order, 9999) ?? 99;
      db.prepare(`UPDATE ${table} SET ${cols.map(c => c + '=?').join(',')}, sort_order=? WHERE id=?`).run(...vals, order, id);
      return json(res, 200, { ok: true });
    }

    if (method === 'DELETE' && id) {
      db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);
      return json(res, 200, { ok: true });
    }
  }

  const dm = p.match(/^\/api\/admin\/messages\/(\d+)$/);
  if (dm && method === 'DELETE') {
    db.prepare('DELETE FROM messages WHERE id=?').run(cleanInt(dm[1]));
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    serveStatic(req, res, url.pathname);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Salman Khan Portfolio running at http://localhost:${PORT}`);
});
