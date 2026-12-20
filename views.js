'use strict';

const money = (cents) => (Number(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let txnsCache = [];
const setTxns = (t) => { txnsCache = t; };
const ltr = (s) => `<span dir="ltr" class="ltr">${s}</span>`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' · ' +
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function layout({ title, user, build, body, active }) {
  const navUser = user
    ? `<div class="chip"><span class="avatar">${user.name.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2)}</span>
         <span class="who"><b>${user.name}</b><small>${ltr(user.email)}</small></span>
         <a class="ghost" href="/logout">خروج</a></div>`
    : `<div class="nav-actions"><a class="ghost" href="/login">تسجيل الدخول</a><a class="btn small" href="/signup">افتح حساب</a></div>`;
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
<meta name="googlebot" content="noindex, nofollow">
<title>${title} · فلوسي</title>
<link rel="stylesheet" href="/fonts/cairo.css">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<div class="glow glow-a"></div><div class="glow glow-b"></div>
<header class="nav">
  <a class="brand" href="/"><span class="mark"><i></i></span> فلوسي</a>
  ${user ? `<nav class="links">
    <a href="/" class="${active === 'home' ? 'on' : ''}">الرئيسية</a>
    <a href="/services" class="${active === 'services' ? 'on' : ''}">الخدمات</a>
    <a href="/transfer" class="${active === 'transfer' ? 'on' : ''}">تحويل</a>
    <a href="/history" class="${active === 'history' ? 'on' : ''}">السجل</a>
  </nav>` : ''}
  ${navUser}
</header>
<div class="labwarn" role="alert">
  ⚠️ <b>نسخة تعليمية فيها ثغرات مقصودة.</b> البيانات كلها وهمية — <b>متكتبش أي بيانات حقيقية</b>.
  الموقع ده معمول لعرض مادة الأمن السيبراني بس، ومينفعش يتستخدم كمحفظة حقيقية بأي شكل.
</div>
<main>${body}</main>
<footer class="foot">
  <span>فلوسي · محفظة إلكترونية · مشروع مادة الأمن السيبراني</span>
  <span>نسخة تعليمية بثغرات مقصودة · بيانات وهمية · متستخدمهاش كمحفظة حقيقية</span>
  <span class="build ${build}">build: ${build}</span>
</footer>
<script src="/vendor/gsap.min.js"></script>
<script src="/app.js"></script>
</body>
</html>`;
}

function landingPage({ user, build }) {
  return layout({
    title: 'فلوسك في مكان واحد', user, build,
    body: `
    <section class="hero">
      <div class="hero-copy">
        <div class="eyebrow reveal">محفظة إلكترونية · مصر</div>
        <h1 class="reveal">فلوسك<br><span class="grad">في مكان واحد</span></h1>
        <p class="lead reveal">افتح حساب في دقيقة، حوّل لأي حساب فلوسي في ثانية، وشوف كل حركة في سجل واضح.</p>
        <div class="hero-cta reveal"><a class="btn" href="/signup">افتح حساب</a><a class="ghost" href="/login">تسجيل الدخول</a></div>
        <div class="hero-stats reveal">
          <div><b>0 جنيه</b><span>رسوم شهرية</span></div>
          <div><b>فوري</b><span>التحويلات</span></div>
          <div><b>آمن</b><span>كل عملية مسجلة</span></div>
        </div>
      </div>
      <div class="hero-visual">
        <div class="card-3d" id="card3d">
          <div class="card-face">
            <div class="card-top"><span class="card-brand">فلوسي</span><span class="chip-icon"></span></div>
            <div class="card-label">الرصيد المتاح</div>
            <div class="card-balance"><span data-count="18400">0.00</span> <small>جنيه</small></div>
            <div class="card-number">${ltr('EG-1003 · 5221')}</div>
            <div class="card-bottom"><span>نور حسن</span><span>${ltr('09/28')}</span></div>
          </div>
          <div class="card-shine"></div>
        </div>
        <div class="coin coin-1">£</div>
        <div class="coin coin-2">£</div>
        <div class="coin coin-3">£</div>
      </div>
    </section>
    <section class="features">
      <article class="feature reveal"><div class="f-icon">⚡</div><h3>تحويل في ثانية</h3><p>ابعت فلوس لأي حساب فلوسي برقم الحساب، من غير رسوم.</p></article>
      <article class="feature reveal"><div class="f-icon">🔒</div><h3>كل عملية مسجلة</h3><p>سجل كامل لكل حركة داخلة أو خارجة، بالتاريخ والملاحظة.</p></article>
      <article class="feature reveal"><div class="f-icon">📊</div><h3>رصيدك قدامك</h3><p>تعرف رصيدك وآخر عملياتك أول ما تفتح، في مكان واحد.</p></article>
    </section>`,
  });
}

function loginPage({ error, email, user, build }) {
  return layout({
    title: 'تسجيل الدخول', user, build,
    body: `
    <section class="auth">
      <div class="auth-card reveal">
        <h1>تسجيل الدخول</h1>
        <p class="muted">أهلاً بيك تاني في فلوسي.</p>
        <div class="labwarn" role="alert">⚠️ دي <b>نسخة العرض التعليمية</b> وفيها ثغرتين مقصودتين (SQL Injection و IDOR). كل الحسابات والأرصدة وهمية — <b>متسجّلش دخول ببيانات حقيقية ومتستخدمهاش كأنها محفظة فعلية</b>.</div>
        ${error ? `<div class="error">${error}</div>` : ''}
        <form method="post" action="/login" class="form">
          <label>البريد الإلكتروني<input type="text" name="email" value="${email || ''}" autocomplete="off" autofocus dir="ltr"></label>
          <label>كلمة السر<input type="password" name="password" autocomplete="off" dir="ltr"></label>
          <button class="btn full" type="submit">دخول</button>
        </form>
        <p class="hint">حساب تجريبي: ${ltr('omar@payslip.test / Omar@2026')}</p>
        <p class="hint">معندكش حساب؟ <a href="/signup">افتح واحد</a>.</p>
      </div>
    </section>`,
  });
}

function signupPage({ error, values, user, build }) {
  return layout({
    title: 'افتح حساب', user, build,
    body: `
    <section class="auth">
      <div class="auth-card reveal">
        <h1>افتح حساب</h1>
        <p class="muted">دقيقة واحدة، وبتبدأ بـ 1,000 جنيه تجربة.</p>
        ${error ? `<div class="error">${error}</div>` : ''}
        <form method="post" action="/signup" class="form">
          <label>الاسم بالكامل<input type="text" name="name" value="${values.name || ''}"></label>
          <label>البريد الإلكتروني<input type="text" name="email" value="${values.email || ''}" dir="ltr"></label>
          <label>كلمة السر<input type="password" name="password" dir="ltr"></label>
          <button class="btn full" type="submit">إنشاء الحساب</button>
        </form>
      </div>
    </section>`,
  });
}

function txRows(txns) {
  if (!txns.length) return `<p class="muted empty">مفيش حركات لسه.</p>`;
  return txns.map((t) => {
    const out = t.direction === 'out';
    return `<div class="tx">
      <span class="tx-icon ${out ? 'out' : 'in'}">${out ? '↑' : '↓'}</span>
      <span class="tx-main"><b>${out ? 'إلى' : 'من'} ${ltr(t.counterparty)}</b><small><span class="tx-note">${t.note || 'تحويل'}</span><span class="tx-date" dir="ltr">${fmtDate(t.created_at)}</span></small></span>
      <span class="tx-amount ${out ? 'neg' : 'pos'}">${out ? '−' : '+'}${money(t.amount)}</span>
    </div>`;
  }).join('');
}

function dashboardPage({ user, account, txns, stats, build, flash }) {
  return layout({
    title: 'الرئيسية', user, build, active: 'home',
    body: `${flash ? `<div class="flash">${flash}</div>` : ''}
    <section class="dash">
      <div class="balance-card reveal">
        <div class="mini-label">الرصيد المتاح</div>
        <div class="balance"><span data-count="${account.balance / 100}">0.00</span> <span class="unit">جنيه</span></div>
        <div class="mini-acct">${ltr(account.number)} · ${user.name}</div>
        <div class="balance-actions">
          <a class="btn" href="/transfer">تحويل فلوس</a>
          <a class="ghost" href="/history">السجل</a>
        </div>
      </div>
      <div class="panel reveal">
        <div class="panel-head"><h2>آخر العمليات</h2><a class="ghost tiny" href="/history">شوف الكل</a></div>
        ${txRows(txns)}
      </div>
    </section>
    <section class="strip reveal">
      <a class="strip-item" href="/transfer"><span>⇄</span>تحويل</a>
      <a class="strip-item" href="/topup"><span>☎</span>شحن</a>
      <a class="strip-item" href="/bills"><span>▤</span>فواتير</a>
      <a class="strip-item" href="/donate"><span>♥</span>تبرع</a>
      <a class="strip-item" href="/services"><span>⋯</span>كل الخدمات</a>
    </section>
    <section class="stats-row">
      <div class="stat reveal"><span>عدد العمليات</span><b>${stats.count}</b></div>
      <div class="stat reveal"><span>داخل</span><b class="pos">+${money(stats.incoming)}</b></div>
      <div class="stat reveal"><span>خارج</span><b class="neg">−${money(stats.outgoing)}</b></div>
    </section>`,
  });
}

function transferPage({ user, account, ownerName, txns, build, error, values }) {
  return layout({
    title: 'تحويل فلوس', user, build, active: 'transfer',
    body: `
    <h1 class="page-title reveal">تحويل فلوس</h1>
    <section class="grid2">
      <form method="post" action="/transfer" class="panel reveal">
        ${error ? `<div class="error">${error}</div>` : ''}
        <input type="hidden" name="from" value="${account.id}">
        <label class="field">من حساب
          <input type="text" value="${account.number} · ${ownerName}" disabled dir="ltr">
        </label>
        <label class="field">رقم الحساب المستلم
          <input type="text" name="to" placeholder="EG-1003" value="${values.to || ''}" dir="ltr">
        </label>
        <label class="field">المبلغ (جنيه)
          <input type="text" name="amount" placeholder="0.00" value="${values.amount || ''}" dir="ltr">
        </label>
        <label class="field">ملاحظة (اختياري)
          <input type="text" name="note" placeholder="إيجار الشقة" value="${values.note || ''}">
        </label>
        <button class="btn full" type="submit">تحويل</button>
        <p class="hint">تحويل فوري بين حسابات فلوسي، من غير رسوم.</p>
      </form>
      <aside class="panel reveal">
        <div class="mini-label">الرصيد المتاح</div>
        <div class="side-balance"><span data-count="${account.balance / 100}">0.00</span> <span class="unit">جنيه</span></div>
        <div class="mini-acct">${ltr(account.number)} · ${ownerName}</div>
        <h3 class="side-head">آخر العمليات</h3>
        ${txRows(txns)}
      </aside>
    </section>`,
  });
}

function historyPage({ user, account, txns, build }) {
  return layout({
    title: 'السجل', user, build, active: 'history',
    body: `<h1 class="page-title reveal">سجل العمليات</h1>
    <section class="panel reveal">
      <div class="panel-head"><h2>${ltr(account.number)}</h2><span class="muted">الرصيد ${money(account.balance)} جنيه</span></div>
      ${txRows(txns)}
    </section>`,
  });
}

function resultPage({ user, account, transfer, toNumber, build }) {
  return layout({
    title: 'تم التحويل', user, build, active: 'home',
    body: `
    <section class="auth">
      <div class="auth-card center reveal">
        <div class="tick">✓</div>
        <h1>تم التحويل</h1>
        <p class="big-amount"><span data-count="${transfer.amount / 100}">0.00</span> جنيه</p>
        <p class="muted">إلى ${ltr(toNumber)}${transfer.note ? ' <span class="dot-sep">·</span> ' + transfer.note : ''}</p>
        <div class="receipt">
          <div><span>من حساب</span><b>${ltr(account.number)}</b></div>
          <div><span>الرصيد الجديد</span><b>${money(account.balance)} جنيه</b></div>
          <div><span>رقم العملية</span><b class="mono">${ltr('PS-' + String(transfer.id).padStart(6, '0'))}</b></div>
        </div>
        <div class="hero-cta center"><a class="btn" href="/">رجوع للرئيسية</a><a class="ghost" href="/history">السجل</a></div>
      </div>
    </section>`,
  });
}

function errorPage({ user, build, message, status }) {
  return layout({
    title: message || 'خطأ', user, build,
    body: `<section class="auth"><div class="auth-card center reveal">
      <h1>${message || 'حصل خطأ'}</h1>
      <p class="muted">${status === 403 ? 'التحويل بيتنفّذ من حسابك المسجل بس.' : 'الصفحة مش موجودة.'}</p>
      <p><a class="btn small" href="/">رجوع للرئيسية</a></p></div></section>`,
  });
}


const TILE = (href, icon, title, sub) => `
  <a class="tile reveal" href="${href}">
    <span class="tile-icon">${icon}</span>
    <b>${title}</b>
    <small>${sub}</small>
  </a>`;

function servicesPage({ user, account, build }) {
  return layout({
    title: 'الخدمات', user, build, active: 'services',
    body: `
    <div class="page-head reveal">
      <div><h1 class="page-title">الخدمات</h1><p class="muted">كل حاجة من حسابك: تحويل، شحن، فواتير، وتبرع.</p></div>
      <div class="balance-pill"><span>الرصيد المتاح</span><b><span data-count="${account.balance / 100}">0.00</span> جنيه</b></div>
    </div>
    <section class="tiles">
      ${TILE('/transfer', '⇄', 'تحويل فلوس', 'لأي حساب فلوسي في ثانية')}
      ${TILE('/topup', '☎', 'شحن موبايل', 'فودافون · اتصالات · أورنج · وي')}
      ${TILE('/bills', '▤', 'فواتير', 'كهرباء · مياه · إنترنت')}
      ${TILE('/donate', '♥', 'تبرع', 'جمعيات ومستشفيات')}
      ${TILE('/history', '▦', 'كشف الحساب', 'كل الحركات في مكان واحد')}
    </section>`,
  });
}

function topupPage({ user, account, build, error, values }) {
  const op = (key, label, color) => `
    <label class="cat">
      <input type="radio" name="operator" value="${key}" ${values.operator === key ? 'checked' : ''}>
      <span class="cat-body"><b>${label}</b><small>شحن فوري</small></span>
      <span class="op-dot" style="background:${color}"></span>
    </label>`;
  const amt = (v) => `<label class="chip-amt"><input type="radio" name="amount" value="${v}" ${String(values.amount) === String(v) ? 'checked' : ''}><span>${v} جنيه</span></label>`;
  return layout({
    title: 'شحن موبايل', user, build, active: 'services',
    body: `
    <h1 class="page-title reveal">شحن موبايل</h1>
    <section class="grid2">
      <form method="post" action="/topup" class="panel reveal">
        ${error ? `<div class="error">${error}</div>` : ''}
        <div class="mini-label">اختار الشبكة</div>
        <div class="ops">
          ${op('vodafone', 'فودافون', '#e60000')}
          ${op('etisalat', 'اتصالات', '#7ab800')}
          ${op('orange', 'أورنج', '#ff7900')}
          ${op('we', 'وي', '#8e2de2')}
        </div>
        <label class="field">رقم الموبايل
          <input type="text" name="phone" placeholder="01012345678" value="${values.phone || ''}" dir="ltr">
        </label>
        <div class="mini-label">المبلغ</div>
        <div class="chips">${amt(50)}${amt(100)}${amt(200)}${amt(500)}</div>
        <label class="field" style="margin-top:14px">مبلغ تاني (اختياري)
          <input type="text" name="custom" placeholder="0.00" value="${values.custom || ''}" dir="ltr">
        </label>
        <button class="btn full" type="submit">اشحن</button>
      </form>
      <aside class="panel reveal">
        <div class="mini-label">الرصيد المتاح</div>
        <div class="side-balance"><span data-count="${account.balance / 100}">0.00</span> <span class="unit">جنيه</span></div>
        <div class="mini-acct">${ltr(account.number)} · ${user.name}</div>
        <h3 class="side-head">آخر العمليات</h3>
        ${txRows(txnsCache)}
      </aside>
    </section>`,
  });
}

function billsPage({ user, account, bills, paid, build, error }) {
  const row = (b) => `
    <div class="bill">
      <span class="bill-icon">${b.provider === 'كهرباء' ? '⚡' : b.provider === 'مياه' ? '≈' : '◎'}</span>
      <span class="bill-main"><b>${b.provider}</b><small>${ltr(b.customer_ref)} · تستحق ${new Date(b.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</small></span>
      <span class="bill-amount">${money(b.amount)} جنيه</span>
      <form method="post" action="/bills/${b.id}/pay"><button class="btn tiny" type="submit">ادفع</button></form>
    </div>`;
  return layout({
    title: 'الفواتير', user, build, active: 'services',
    body: `
    <h1 class="page-title reveal">الفواتير</h1>
    ${error ? `<div class="error">${error}</div>` : ''}
    <section class="grid2">
      <div class="panel reveal">
        <div class="panel-head"><h2>فواتير مستحقة</h2><span class="muted">${bills.length} فاتورة</span></div>
        ${bills.length ? bills.map(row).join('') : `<p class="muted empty">مفيش فواتير مستحقة.</p>`}
        ${paid.length ? `<h3 class="side-head">مدفوعة</h3>${paid.map((b) => `
          <div class="bill paid"><span class="bill-icon">✓</span><span class="bill-main"><b>${b.provider}</b><small>${ltr(b.customer_ref)}</small></span>
          <span class="bill-amount">${money(b.amount)} جنيه</span><span class="pill ok">مدفوعة</span></div>`).join('')}` : ''}
      </div>
      <aside class="panel reveal">
        <div class="mini-label">الرصيد المتاح</div>
        <div class="side-balance"><span data-count="${account.balance / 100}">0.00</span> <span class="unit">جنيه</span></div>
        <div class="mini-acct">${ltr(account.number)} · ${user.name}</div>
        <h3 class="side-head">آخر العمليات</h3>
        ${txRows(txnsCache)}
      </aside>
    </section>`,
  });
}

function donatePage({ user, account, build, error, values }) {
  const cause = (key, label, sub, emoji) => `
    <label class="cat cause">
      <input type="radio" name="cause" value="${key}" ${values.cause === key ? 'checked' : ''}>
      <span class="cat-emoji">${emoji}</span>
      <span class="cat-body"><b>${label}</b><small>${sub}</small></span>
    </label>`;
  const amt = (v) => `<label class="chip-amt"><input type="radio" name="amount" value="${v}" ${String(values.amount) === String(v) ? 'checked' : ''}><span>${v} جنيه</span></label>`;
  return layout({
    title: 'تبرع', user, build, active: 'services',
    body: `
    <h1 class="page-title reveal">تبرع</h1>
    <section class="grid2">
      <form method="post" action="/donate" class="panel reveal">
        ${error ? `<div class="error">${error}</div>` : ''}
        <div class="mini-label">اختار الجهة</div>
        ${cause('resala', 'رسالة', 'تكافل ومساعدة الأسر', '♥')}
        ${cause('hospital57357', 'مستشفى 57357', 'علاج سرطان الأطفال', '✚')}
        ${cause('foodbank', 'بنك الطعام المصري', 'توصيل أكل للأسر', '◎')}
        ${cause('misr', 'مصر الخير', 'قوافل طبية وتنمية', '✿')}
        <div class="mini-label" style="margin-top:16px">المبلغ</div>
        <div class="chips">${amt(50)}${amt(100)}${amt(250)}${amt(500)}</div>
        <button class="btn full" type="submit" style="margin-top:18px">تبرع</button>
        <p class="hint">التبرع بيتخصم من رصيدك فوراً، وبيظهر في سجل العمليات.</p>
      </form>
      <aside class="panel reveal">
        <div class="mini-label">الرصيد المتاح</div>
        <div class="side-balance"><span data-count="${account.balance / 100}">0.00</span> <span class="unit">جنيه</span></div>
        <div class="mini-acct">${ltr(account.number)} · ${user.name}</div>
        <h3 class="side-head">آخر العمليات</h3>
        ${txRows(txnsCache)}
      </aside>
    </section>`,
  });
}

function receiptPage({ user, account, build, title, amount, label, detail }) {
  return layout({
    title, user, build, active: 'services',
    body: `
    <section class="auth">
      <div class="auth-card center reveal">
        <div class="tick">✓</div>
        <h1>${title}</h1>
        <p class="big-amount"><span data-count="${amount / 100}">0.00</span> جنيه</p>
        <p class="muted">${label}${detail ? ' · ' + detail : ''}</p>
        <div class="receipt">
          <div><span>من حساب</span><b>${ltr(account.number)}</b></div>
          <div><span>الرصيد الجديد</span><b>${money(account.balance)} جنيه</b></div>
        </div>
        <div class="hero-cta center"><a class="btn" href="/services">الخدمات</a><a class="ghost" href="/history">السجل</a></div>
      </div>
    </section>`,
  });
}

module.exports = { setTxns, layout, servicesPage, topupPage, billsPage, donatePage, receiptPage, landingPage, loginPage, signupPage, dashboardPage, transferPage, historyPage, resultPage, errorPage, money };
