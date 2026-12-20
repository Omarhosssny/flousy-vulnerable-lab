'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'wallet.db');

// Demo hashing: scrypt with one fixed application salt, so the stored value is
// deterministic and the login query can compare it as text. A real app should
// use a per-user salt (bcrypt / argon2) - that part is out of scope here.
const APP_SALT = 'payslip-demo-app-salt';
function hashPassword(password) {
  return crypto.scryptSync(String(password), APP_SALT, 32).toString('hex');
}

function openDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      number TEXT NOT NULL UNIQUE,
      currency TEXT NOT NULL DEFAULT 'EGP',
      balance INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      customer_ref TEXT NOT NULL,
      amount INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unpaid',
      paid_at TEXT
    );
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      label TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      amount INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_account_id INTEGER NOT NULL,
      to_account_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

const db = openDb();

function seed() {
  const u = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)');
  const a = db.prepare('INSERT INTO accounts (user_id, number, balance) VALUES (?, ?, ?)');
  const now = new Date().toISOString();

  const people = [
    ['Site Admin', 'admin@payslip.test', 'Admin@2026', 'admin', 'EG-1001', 25000000],
    ['Omar Hosny', 'omar@payslip.test', 'Omar@2026', 'customer', 'EG-1002', 325000],
    ['Nour Hassan', 'nour@payslip.test', 'Nour@2026', 'customer', 'EG-1003', 1840000],
    ['Karim Adel', 'karim@payslip.test', 'Karim@2026', 'customer', 'EG-1004', 612000],
  ];
  const ids = {};
  for (const [name, email, pw, role, number, balance] of people) {
    const uid = u.run(name, email, hashPassword(pw), role, now).lastInsertRowid;
    ids[email] = a.run(uid, number, balance).lastInsertRowid;
  }

  const t = db.prepare('INSERT INTO transfers (from_account_id, to_account_id, amount, note, created_at) VALUES (?, ?, ?, ?, ?)');
  const ago = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  t.run(ids['karim@payslip.test'], ids['nour@payslip.test'], 45000, 'Dinner split', ago(6));
  t.run(ids['nour@payslip.test'], ids['omar@payslip.test'], 120000, 'Rent share', ago(30));
  t.run(ids['omar@payslip.test'], ids['karim@payslip.test'], 25000, 'Cinema tickets', ago(52));
  t.run(ids['admin@payslip.test'], ids['omar@payslip.test'], 250000, 'Salary', ago(96));
  t.run(ids['nour@payslip.test'], ids['karim@payslip.test'], 18000, 'Groceries', ago(120));

  // Unpaid household bills for the demo customer, plus one for Nour.
  const b = db.prepare('INSERT INTO bills (user_id, provider, customer_ref, amount, due_date) VALUES (?, ?, ?, ?, ?)');
  const due = (d) => new Date(Date.now() + d * 86400000).toISOString();
  b.run(2, 'كهرباء', '100234567', 32050, due(6));
  b.run(2, 'مياه', '880045112', 14500, due(9));
  b.run(2, 'إنترنت', 'EG-ADSL-4417', 59900, due(3));
  b.run(3, 'كهرباء', '100887213', 21400, due(4));

  console.log('Seeded 4 users, 4 accounts, 5 transfers, 4 bills.');
}

function reset() {
  db.exec('DELETE FROM payments; DELETE FROM bills; DELETE FROM transfers; DELETE FROM accounts; DELETE FROM users; DELETE FROM sqlite_sequence;');
  seed();
}

// First run: an empty database seeds itself, so "npm start" just works.
if (!db.prepare('SELECT count(*) AS n FROM users').get().n) {
  seed();
}

if (require.main === module) {
  reset();
  console.log('Database ready at ' + DB_PATH);
}

module.exports = { db, hashPassword, reset, DB_PATH };
