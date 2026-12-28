'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec(`
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  about TEXT NOT NULL,
  location TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '/assets/photo.jpeg',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS experience (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,
  org TEXT NOT NULL,
  period TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS education (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  degree TEXT NOT NULL,
  institute TEXT NOT NULL,
  period TEXT NOT NULL,
  score TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Core',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  level TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stats (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);
`);

// Latest published snapshot in the repo. Used to auto-seed the DB on free hosts
// (Render free / ephemeral filesystem) so restarts never lose published content.
function loadSnapshot() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'portfolio.json'), 'utf8'));
  } catch {
    return null;
  }
}
const SNAP = loadSnapshot();

function seed() {
  const hasProfile = db.prepare('SELECT 1 FROM profile WHERE id = 1').get();
  if (!hasProfile) {
    const p = SNAP?.profile || {};
    db.prepare(`INSERT INTO profile
      (id, name, title, tagline, about, location, phone, email, photo, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`).run(
      p.name || 'Salman Khan',
      p.title || 'Project Associate · IT & Office Administration',
      p.tagline || 'Organized, detail-driven & always ready to learn.',
      p.about || 'BS Computer Science graduate with hands-on experience in office management, record keeping, data entry, document management and customer service.',
      p.location || 'P/O Behlola, Dist. & Tehsil Charsadda, KPK, Pakistan',
      p.phone || '+92 303 91990456',
      p.email || 'sk6319622@gmail.com',
      p.photo || '/assets/photo.jpeg'
    );
  }

  if (!db.prepare('SELECT 1 FROM experience LIMIT 1').get()) {
    const rows = SNAP?.experience?.length ? SNAP.experience.map(r => [r.role, r.org, r.period, r.sort_order ?? 99]) : [
      ['Project Associate', 'DGIPR Department Peshawar', 'Oct 2026 – Present', 1],
      ['Assistant Office Manager', 'Telecommunication Company', 'May 2026 – Oct 2026', 2],
      ['Customer Service Representative', 'Fusion Marketing', 'Sep 2025 – Nov 2025', 3],
      ['Customer Service Representative', 'Estate Founder Group of Companies', 'Aug 2025 – Sep 2025', 4],
    ];
    const ins = db.prepare('INSERT INTO experience (role, org, period, sort_order) VALUES (?, ?, ?, ?)');
    rows.forEach(r => ins.run(...r));
  }

  if (!db.prepare('SELECT 1 FROM education LIMIT 1').get()) {
    const rows = SNAP?.education?.length ? SNAP.education.map(r => [r.degree, r.institute, r.period, r.score ?? '', r.sort_order ?? 99]) : [
      ['BS Computer Science', 'Bacha Khan University, Charsadda', '2020 – 2025', 'CGPA 3.31 / 4.00', 1],
      ['Diploma in Information Technology', 'KPBTE Peshawar', '2021 – 2022', '1091 / 1400', 2],
      ['FSc Computer Science', 'BISE Peshawar', '2020 – 2022', '924 / 1100', 3],
      ['Matric in Science', 'BISE Peshawar', '2018 – 2020', '707 / 1100', 4],
    ];
    const ins = db.prepare('INSERT INTO education (degree, institute, period, score, sort_order) VALUES (?, ?, ?, ?, ?)');
    rows.forEach(r => ins.run(...r));
  }

  if (!db.prepare('SELECT 1 FROM skills LIMIT 1').get()) {
    const rows = SNAP?.skills?.length ? SNAP.skills.map(r => [r.name, r.category ?? 'Core', r.sort_order ?? 99]) : [
      ['Office Management', 'Administration', 1],
      ['Record Keeping', 'Administration', 2],
      ['Data Entry & Document Management', 'Administration', 3],
      ['MS Office & Excel', 'Tools', 4],
      ['Google Sheets', 'Tools', 5],
      ['Web Technologies', 'Technical', 6],
      ['Social Media Platforms', 'Digital', 7],
      ['Effective Communication', 'Soft Skills', 8],
      ['Teamwork', 'Soft Skills', 9],
      ['Time Management', 'Soft Skills', 10],
      ['Problem Solving', 'Soft Skills', 11],
      ['Critical Thinking', 'Soft Skills', 12],
    ];
    const ins = db.prepare('INSERT INTO skills (name, category, sort_order) VALUES (?, ?, ?)');
    rows.forEach(r => ins.run(...r));
  }

  if (!db.prepare('SELECT 1 FROM languages LIMIT 1').get()) {
    const rows = SNAP?.languages?.length ? SNAP.languages.map(r => [r.name, r.level]) : [
      ['Pashto', 'Fluent'], ['Urdu', 'Fluent'], ['English', 'Intermediate'],
    ];
    const ins = db.prepare('INSERT INTO languages (name, level) VALUES (?, ?)');
    rows.forEach(r => ins.run(...r));
  }

  db.prepare("INSERT OR IGNORE INTO stats (key, value) VALUES ('page_views', 0)").run();
  db.prepare("INSERT OR IGNORE INTO stats (key, value) VALUES ('messages_count', 0)").run();
}
seed();

function getPortfolio() {
  return {
    profile: db.prepare('SELECT * FROM profile WHERE id = 1').get(),
    experience: db.prepare('SELECT * FROM experience ORDER BY sort_order, id').all(),
    education: db.prepare('SELECT * FROM education ORDER BY sort_order, id').all(),
    skills: db.prepare('SELECT * FROM skills ORDER BY sort_order, id').all(),
    languages: db.prepare('SELECT * FROM languages ORDER BY id').all(),
    views: db.prepare("SELECT value FROM stats WHERE key = 'page_views'").get().value,
  };
}

function getAdminData() {
  return {
    ...getPortfolio(),
    messages: db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 200').all(),
  };
}

module.exports = { db, getPortfolio, getAdminData, DB_PATH };
