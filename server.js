'use strict';
const path = require('path');
const express = require('express');
const session = require('express-session');
const { db, hashPassword } = require('./db');
const views = require('./views');

// ---------------------------------------------------------------------------
// MODE picks which version of the two security-sensitive code paths runs:
//   MODE=vulnerable (default) -> the demo version with two planted flaws
//   MODE=fixed                -> the hardened version
// Nothing else in the app changes between the two builds.
// ---------------------------------------------------------------------------
// Hard-pinned: this build is the intentionally vulnerable teaching copy.
const MODE = 'vulnerable';
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

const app = express();
app.use(express.urlencoded({ extended: false }));
// Strip invisible bidi / zero-width characters that ride along with a paste on
// an RTL page; they are never part of a real address or password.
const cleanInput = (s) => String(s == null ? '' : s).replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');

app.use(express.static(path.join(__dirname, 'public')));

// Never indexed, never archived.
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send('User-agent: *\nDisallow: /\n');
});
app.use((req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
});
app.use(session({
  secret: process.env.SESSION_SECRET || 'payslip-demo-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

function currentUser(req) {
  if (!req.session.userId) return null;
  return db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.session.userId) || null;
}

function ownAccount(user) {
  return db.prepare('SELECT * FROM accounts WHERE user_id = ?').get(user.id);
}

// Accepts an account id ("3") or an account number ("EG-1003").
function accountByRef(ref) {
  const raw = String(ref == null ? '' : ref).trim();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return db.prepare('SELECT * FROM accounts WHERE id = ?').get(Number(raw)) || null;
  return db.prepare('SELECT * FROM accounts WHERE number = ?').get(raw.toUpperCase()) || null;
}

function accountOwnerName(accountId) {
  return db.prepare('SELECT u.name FROM users u JOIN accounts a ON a.user_id = u.id WHERE a.id = ?').get(accountId).name;
}

function txnsFor(accountId, limit = 6) {
  const rows = db.prepare(`SELECT t.*, fa.number AS from_no, ta.number AS to_no
    FROM transfers t JOIN accounts fa ON fa.id = t.from_account_id JOIN accounts ta ON ta.id = t.to_account_id
    WHERE t.from_account_id = ? OR t.to_account_id = ?
    ORDER BY t.id DESC LIMIT ?`).all(accountId, accountId, limit);
  const transfers = rows.map((r) => ({
    ...r,
    direction: r.from_account_id === accountId ? 'out' : 'in',
    counterparty: r.from_account_id === accountId ? r.to_no : r.from_no,
  }));
  const pays = db.prepare('SELECT * FROM payments WHERE account_id = ? ORDER BY id DESC LIMIT ?').all(accountId, limit)
    .map((p) => ({ id: 'p' + p.id, direction: 'out', counterparty: p.label, note: p.detail, amount: p.amount, created_at: p.created_at }));
  return [...transfers, ...pays].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, limit);
}

// --- Pages -----------------------------------------------------------------
app.get('/', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.send(views.landingPage({ user, build: MODE }));
  const account = ownAccount(user);
  const stats = db.prepare(`SELECT
      (SELECT count(*) FROM transfers WHERE from_account_id = ? OR to_account_id = ?) AS count,
      (SELECT COALESCE(sum(amount), 0) FROM transfers WHERE to_account_id = ?) AS incoming,
      (SELECT COALESCE(sum(amount), 0) FROM transfers WHERE from_account_id = ?) AS outgoing`).get(account.id, account.id, account.id, account.id);
  res.send(views.dashboardPage({
    user, account, txns: txnsFor(account.id), stats, build: MODE, flash: req.query.flash,
  }));
});

// --- Auth ------------------------------------------------------------------
app.get('/login', (req, res) => res.send(views.loginPage({ user: currentUser(req), build: MODE })));

app.post('/login', (req, res) => {
  const email = cleanInput(req.body.email).trim();
  const password = cleanInput(req.body.password);
  const hash = hashPassword(password);
  let user = null;

  if (MODE === 'vulnerable') {
    // VULNERABLE (planted flaw 1): the email typed by the visitor is pasted
    // straight into the SQL text, so a quote in the email changes the query.
    const sql = `SELECT * FROM users WHERE email = '${email}' AND password_hash = '${hash}'`;
    user = db.prepare(sql).get();
  } else {
    // FIXED: the email and the hash are bound as parameters, never concatenated.
    user = db.prepare('SELECT id, name, email, role FROM users WHERE email = ? AND password_hash = ?').get(email, hash);
  }

  if (!user) {
    return res.status(401).send(views.loginPage({ user: null, build: MODE, email, error: 'البريد الإلكتروني أو كلمة السر مش صح.' }));
  }
  req.session.userId = user.id;
  res.redirect('/?flash=' + encodeURIComponent('أهلاً بيك، <span dir="ltr">' + user.name + '</span>'));
});

app.get('/signup', (req, res) => res.send(views.signupPage({ user: currentUser(req), build: MODE, values: {} })));

app.post('/signup', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = cleanInput(req.body.email).trim().toLowerCase();
  const password = cleanInput(req.body.password);
  const values = { name, email };
  if (!name || !email || password.length < 6) {
    return res.status(400).send(views.signupPage({ user: null, build: MODE, values, error: 'كمّل كل الخانات. كلمة السر 6 حروف على الأقل.' }));
  }
  try {
    const userId = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, hashPassword(password), 'customer', new Date().toISOString()).lastInsertRowid;
    const number = 'EG-' + String(1100 + userId);
    db.prepare('INSERT INTO accounts (user_id, number, balance) VALUES (?, ?, ?)').run(userId, number, 100000);
    req.session.userId = userId;
    res.redirect('/?flash=' + encodeURIComponent('تم فتح الحساب. اتضاف 1,000 جنيه تجربة.'));
  } catch (err) {
    res.status(400).send(views.signupPage({ user: null, build: MODE, values, error: 'الإيميل ده متسجل قبل كده.' }));
  }
});

app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

// --- Transfer --------------------------------------------------------------
app.get('/transfer', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const own = ownAccount(user);
  const other = accountByRef(req.query.from);
  let account = own;

  if (other && other.id !== own.id) {
    if (MODE === 'fixed') {
      // FIXED: the account must belong to the signed-in user.
      return res.status(403).send(views.errorPage({ user, build: MODE, message: 'الحساب ده مش بتاعك', status: 403 }));
    }
    // VULNERABLE (planted flaw 2): the account comes from the URL - id or number.
    account = other;
  }

  res.send(views.transferPage({
    user, account, ownerName: accountOwnerName(account.id), txns: txnsFor(account.id, 5), build: MODE, values: {},
  }));
});

app.post('/transfer', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const own = ownAccount(user);
  const typedFrom = String(req.body.fromAccount || '').trim();
  // VULNERABLE: the source account is taken from the request (typed field, body or URL).
  const urlFrom = accountByRef(req.query.from);
  const bodyFrom = Number(req.body.from) || null;

  if (MODE === 'fixed' && urlFrom && urlFrom.id !== own.id) {
    return res.status(403).send(views.errorPage({ user, build: MODE, message: 'الحساب ده مش بتاعك', status: 403 }));
  }

  // VULNERABLE: the source account is whatever the request says it is.
  let fromId = MODE === 'fixed' ? own.id : ((urlFrom && urlFrom.id) || bodyFrom || own.id);
  if (MODE === 'vulnerable' && typedFrom) {
    const byNumber = db.prepare('SELECT id FROM accounts WHERE number = ?').get(typedFrom.toUpperCase());
    const byId = /^\d+$/.test(typedFrom) ? db.prepare('SELECT id FROM accounts WHERE id = ?').get(Number(typedFrom)) : null;
    const found = byNumber || byId;
    if (!found) {
      return res.status(400).send(views.transferPage({
        user, account: own, ownerName: accountOwnerName(own.id), txns: txnsFor(own.id, 5), build: MODE,
        error: 'رقم الحساب ده مش موجود.',
        values: { fromAccount: typedFrom, to: req.body.to, amount: req.body.amount, note: req.body.note },
      }));
    }
    fromId = found.id;
  }
  const from = db.prepare('SELECT * FROM accounts WHERE id = ?').get(fromId);
  if (!from) return res.status(400).send(views.errorPage({ user, build: MODE, message: 'الحساب مش موجود', status: 400 }));

  const toNumber = String(req.body.to || '').trim().toUpperCase();
  const amount = Math.round(Number(String(req.body.amount || '').replace(/,/g, '')) * 100);
  const note = String(req.body.note || '').slice(0, 80);
  const to = db.prepare('SELECT * FROM accounts WHERE number = ?').get(toNumber);
  const fail = (msg) => res.status(400).send(views.transferPage({
    user, account: from, ownerName: accountOwnerName(from.id), txns: txnsFor(from.id, 5), build: MODE,
    error: msg, values: { fromAccount: req.body.fromAccount || from.number, to: toNumber, amount: req.body.amount, note },
  }));

  if (!to) return fail('رقم الحساب ده مش موجود.');
  if (to.id === from.id) return fail('مش ممكن تحوّل لنفس الحساب.');
  if (!Number.isFinite(amount) || amount <= 0) return fail('اكتب مبلغ أكبر من صفر.');
  if (from.balance < amount) return fail('الرصيد مش كفاية في الحساب ده.');

  const run = db.transaction(() => {
    db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(amount, from.id);
    db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(amount, to.id);
    return db.prepare('INSERT INTO transfers (from_account_id, to_account_id, amount, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(from.id, to.id, amount, note, new Date().toISOString()).lastInsertRowid;
  });
  const transferId = run();

  const after = db.prepare('SELECT * FROM accounts WHERE id = ?').get(from.id);
  const transfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(transferId);
  res.send(views.resultPage({ user, account: after, transfer, toNumber: to.number, build: MODE }));
});

app.get('/history', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  res.send(views.historyPage({ user, account, txns: txnsFor(account.id, 50), build: MODE }));
});


// --- Services: top-up, bills, donations ------------------------------------
const OPERATORS = { vodafone: 'فودافون', etisalat: 'اتصالات', orange: 'أورنج', we: 'وي' };
const CAUSES = { resala: 'رسالة', hospital57357: 'مستشفى 57357', foodbank: 'بنك الطعام المصري', misr: 'مصر الخير' };

function charge(account, amount, kind, label, detail) {
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'اكتب مبلغ صحيح.' };
  if (account.balance < amount) return { error: 'الرصيد مش كفاية.' };
  const run = db.transaction(() => {
    db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(amount, account.id);
    return db.prepare('INSERT INTO payments (account_id, kind, label, detail, amount, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(account.id, kind, label, detail, amount, new Date().toISOString()).lastInsertRowid;
  });
  run();
  return { account: db.prepare('SELECT * FROM accounts WHERE id = ?').get(account.id) };
}

app.get('/services', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  views.setTxns(txnsFor(account.id, 5));
  res.send(views.servicesPage({ user, account, build: MODE }));
});

app.get('/topup', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  views.setTxns(txnsFor(account.id, 5));
  res.send(views.topupPage({ user, account, build: MODE, values: {} }));
});

app.post('/topup', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  const operator = String(req.body.operator || '');
  const phone = String(req.body.phone || '').replace(/\s/g, '');
  const custom = String(req.body.custom || '').trim();
  const amount = Math.round(Number(custom || req.body.amount || 0) * 100);
  const values = { operator, phone, amount: req.body.amount, custom };
  const fail = (msg) => {
    views.setTxns(txnsFor(account.id, 5));
    return res.status(400).send(views.topupPage({ user, account, build: MODE, error: msg, values }));
  };
  if (!OPERATORS[operator]) return fail('اختار الشبكة.');
  if (!/^01[0-9]{9}$/.test(phone)) return fail('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.');
  const out = charge(account, amount, 'topup', 'شحن ' + OPERATORS[operator], phone);
  if (out.error) return fail(out.error);
  res.send(views.receiptPage({ user, account: out.account, build: MODE, title: 'تم الشحن', amount, label: 'شحن ' + OPERATORS[operator], detail: phone }));
});

app.get('/bills', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  const bills = db.prepare("SELECT * FROM bills WHERE user_id = ? AND status = 'unpaid' ORDER BY due_date").all(user.id);
  const paid = db.prepare("SELECT * FROM bills WHERE user_id = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 4").all(user.id);
  views.setTxns(txnsFor(account.id, 5));
  res.send(views.billsPage({ user, account, bills, paid, build: MODE }));
});

app.post('/bills/:id/pay', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  const bill = db.prepare('SELECT * FROM bills WHERE id = ? AND user_id = ?').get(Number(req.params.id), user.id);
  const reload = (error) => {
    const bills = db.prepare("SELECT * FROM bills WHERE user_id = ? AND status = 'unpaid' ORDER BY due_date").all(user.id);
    const paid = db.prepare("SELECT * FROM bills WHERE user_id = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 4").all(user.id);
    const fresh = db.prepare('SELECT * FROM accounts WHERE id = ?').get(account.id);
    views.setTxns(txnsFor(account.id, 5));
    return res.status(error ? 400 : 200).send(views.billsPage({ user, account: fresh, bills, paid, build: MODE, error }));
  };
  if (!bill || bill.status === 'paid') return reload('الفاتورة مش موجودة أو مدفوعة قبل كده.');
  const out = charge(account, bill.amount, 'bill', 'فاتورة ' + bill.provider, bill.customer_ref);
  if (out.error) return reload(out.error);
  db.prepare("UPDATE bills SET status = 'paid', paid_at = ? WHERE id = ?").run(new Date().toISOString(), bill.id);
  res.send(views.receiptPage({ user, account: out.account, build: MODE, title: 'تم دفع الفاتورة', amount: bill.amount, label: 'فاتورة ' + bill.provider, detail: bill.customer_ref }));
});

app.get('/donate', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  views.setTxns(txnsFor(account.id, 5));
  res.send(views.donatePage({ user, account, build: MODE, values: {} }));
});

app.post('/donate', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  const account = ownAccount(user);
  const cause = String(req.body.cause || '');
  const amount = Math.round(Number(req.body.amount || 0) * 100);
  const values = { cause, amount: req.body.amount };
  const fail = (msg) => {
    views.setTxns(txnsFor(account.id, 5));
    return res.status(400).send(views.donatePage({ user, account, build: MODE, error: msg, values }));
  };
  if (!CAUSES[cause]) return fail('اختار الجهة.');
  const out = charge(account, amount, 'donation', 'تبرع ' + CAUSES[cause], '');
  if (out.error) return fail(out.error);
  res.send(views.receiptPage({ user, account: out.account, build: MODE, title: 'تم التبرع', amount, label: 'تبرع ' + CAUSES[cause], detail: '' }));
});

app.listen(PORT, HOST, () => {
  console.log(`Flousy running in ${MODE.toUpperCase()} mode on http://${HOST}:${PORT}`);
});
