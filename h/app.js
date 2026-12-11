'use strict';
/* بيتي: family app (roles a = Khalifa, b = wife). Data encrypted on device before it is saved. */
const ROLE = window.ROLE;
const $ = s => document.querySelector(s);
const AM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/>',
  food: '<path d="M5 8h14l-1.4 11.2a1 1 0 0 1-1 .8H7.4a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  house: '<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9 20v-5h6v5"/><path d="M2.5 20h19"/>',
  claude: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  log: '<path d="M12 8v4l2.5 2.5"/><circle cx="12" cy="12" r="8.5"/>',
  back: '<path d="M9 6l6 6-6 6"/>', next: '<path d="M15 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  send: '<path d="M20 4L9 15"/><path d="M20 4l-6.5 16-3-7-7-3z"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>', cart: '<path d="M3 4h2l2.2 10.5a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', tool: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5"/><path d="M14.5 6.5L17 4"/>',
};
const ic = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const fm = (n, d = 3) => (n == null || n === '' || isNaN(n)) ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d === 3 && Number(n) % 1 === 0 ? 0 : 0, maximumFractionDigits: d });
const money = n => `<span class="num">${fm(n)}</span> د.ب`;
const UA = { kg: 'كيلو', pcs: 'حبة', tray: 'طبقة', pack: 'باكيت', bunch: 'ربطة', bag: 'كيس', box: 'كرتون', roll: 'رول' };
const ua = u => UA[u] || u || '';
const today = () => new Date().toISOString().slice(0, 10);
const ymOf = d => d.toISOString().slice(0, 7);
function addMonths(ym, k) { let [y, m] = ym.split('-').map(Number); m += k; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; }
// a period 'YYYY-MM' is named by the month before it; it starts on payday (26) of that month, or earlier if salaries came early
function startOf(per) { const st = S.s.data.settings; return (st.starts && st.starts[per]) || `${addMonths(per, -1)}-${String(st.payday || 26).padStart(2, '0')}`; }
function perOf(dateStr) { const ym = dateStr.slice(0, 7), nx = addMonths(ym, 1); if (dateStr >= startOf(nx)) return nx; if (dateStr >= startOf(ym)) return ym; return addMonths(ym, -1); }
const dayBefore = ds => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); };
const dmy = ds => `${+ds.slice(8)} ${AM[+ds.slice(5, 7) - 1]}`;
const perName = ym => { const [y, m] = addMonths(ym, -1).split('-'); return `${AM[+m - 1]} ${y}`; };
const ymName = perName;
const daysTo = d => Math.round((new Date(d + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5);
const dName = d => { if (!d) return '—'; const [y, m, dd] = d.split('-'); return `${+dd} ${AM[+m - 1]} ${y}`; };

let CFG, KEYS, ME, store, S = {}, V = { tab: 'home', sub: null, seg: {} }, PER, imgCache = {};

// ---------- seeds
function migShared2(d) {
  if (d.v2) return; d.issues = d.issues || []; d.warr = d.warr || [];
  if (!d.obligations.some(o => o.kind === 'allow')) d.obligations.push(
    { id: 'allowA', kind: 'allow', owner: 'a', name: 'مصروف خليفة الشخصي', amount: 0, freq: 'monthly', day: 26, paid: {} },
    { id: 'allowB', kind: 'allow', owner: 'b', name: 'مصروف منى الشخصي', amount: 0, freq: 'monthly', day: 26, paid: {} });
  d.v2 = 1;
}
function seedShared() {
  return {
    v: 1, settings: { payday: 26, foodBudget: 0, occasionsBudget: 0, savingsBalance: 0, savingsDate: '' },
    incomes: [
      { id: uid(), name: 'راتب خليفة', expected: 0, day: 26, rec: {} },
      { id: uid(), name: 'راتب زوجتي', expected: 0, day: 26, rec: {} },
      { id: uid(), name: 'إيراد الغالي (صافي)', expected: 0, day: 1, rec: {} },
    ],
    obligations: [], goals: [
      { id: uid(), name: 'صندوق الطوارئ', kind: 'emergency', target: 0, due: '', saved: 0 },
    ],
    staff: [
      { id: uid(), name: 'الخدامة (1)', role: 'خدامة', salary: 0, loans: [], paid: {}, docs: [] },
      { id: uid(), name: 'الخدامة (2)', role: 'خدامة', salary: 0, loans: [], paid: {}, docs: [] },
      { id: uid(), name: 'الدريول', role: 'سايق', salary: 0, loans: [], paid: {}, docs: [] },
    ],
    maint: [
      { id: uid(), name: 'صيانة المكيفات', every: 6, last: '', notes: '', hist: [] },
      { id: uid(), name: 'تنظيف تانكي الماي', every: 6, last: '', notes: '', hist: [] },
      { id: uid(), name: 'رش الحشرات', every: 3, last: '', notes: '', hist: [] },
      { id: uid(), name: 'فلاتر الماي', every: 6, last: '', notes: '', hist: [] },
    ],
    food: { prices: {}, dont: {}, extra: [], purchases: [] },
    plan: {}, chat: [], log: [],
  };
}
// one-time data set up by Claude, shipped encrypted with the shared key
async function applySeed() {
  let j; try { const r = await fetch('../seed.json', { cache: 'no-store' }); if (!r.ok) return; j = await r.json(); } catch (e) { return; }
  if ((S.s.data.seeds || []).includes(j.id)) return;
  const sd = await CRYPTO.decJSON(S.keys.s, j.ct);
  await S.s.update(d => {
    d.seeds = d.seeds || []; if (d.seeds.includes(sd.id)) return d;
    const pick = (arr, x) => arr.find(y => (x.sk && y.sk === x.sk) || (x.match || []).includes(y.name) || (x.id && y.id === x.id));
    for (const x of sd.staff || []) { let st = pick(d.staff, x); if (!st) { st = { id: uid(), loans: [], paid: {}, docs: [] }; d.staff.push(st); } Object.assign(st, x.set, { sk: x.sk }); for (const l of x.loans || []) if (!st.loans.some(y => y.sk === l.sk)) st.loans.push({ id: uid(), gifts: [], pay: {}, ...l }); }
    for (const x of sd.incomes || []) { let it = pick(d.incomes, x); if (!it) { it = { id: uid(), rec: {} }; d.incomes.push(it); } Object.assign(it, x.set, { sk: x.sk }); }
    for (const x of sd.obligations || []) { let o = pick(d.obligations, x); if (!o) { o = { id: uid(), paid: {} }; d.obligations.push(o); } Object.assign(o, x.set, { sk: x.sk }); }
    for (const sk of sd.removeObl || []) d.obligations = d.obligations.filter(o => o.sk !== sk);
    Object.assign(d.settings, sd.settings || {});
    if (sd.ewa) { const o = d.obligations.find(y => y.sk === sd.ewa.oblSk); d.ewa = Object.assign(d.ewa || { bills: [] }, sd.ewa.set, o ? { oblId: o.id } : {}); }
    d.log = d.log || []; d.log.unshift({ t: Date.now(), by: 'Claude', msg: sd.msg || 'جهّز بيانات' });
    d.seeds.push(sd.id); return d;
  });
}
const privSeed = () => ({ allowance: 0, exp: [], obl: [] });

// ---------- boot
async function boot() {
  CFG = await (await fetch('../config.json', { cache: 'no-store' })).json();
  KEYS = await (await fetch('../keys.json', { cache: 'no-store' })).json();
  const saved = sessionStorage.getItem('hm-pw') || localStorage.getItem('hm-pw-' + ROLE);
  if (saved) { try { await login(saved, true); return; } catch (e) { localStorage.removeItem('hm-pw-' + ROLE); } }
  showLogin();
}
function showLogin(err) {
  document.body.innerHTML = `<div class="login">
  <div class="logo">${ic('home', 38)}</div><h1 style="text-align:center">بيتي</h1>
  <div class="fld"><label for="pw">كلمة السر</label><input id="pw" type="password" autocomplete="current-password"></div>
  <label class="row" style="border:0;padding:0"><input type="checkbox" id="rem" checked><span class="mut">تذكرني على هالتلفون</span></label>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}
  <button class="btn w" id="go">دخول</button></div>`;
  const go = async () => { $('#go').disabled = true; try { await login($('#pw').value, $('#rem').checked); } catch (e) { showLogin(e && e.badpw ? 'كلمة السر غلط' : 'ما قدرت أفتح: ' + esc((e && (e.message || e.status)) || 'ما في اتصال') + '. حاول مرة ثانية'); } };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#pw').focus();
}
async function login(pw, remember) {
  ME = await unlock(CFG, KEYS, ROLE, pw);
  if (remember) localStorage.setItem('hm-pw-' + ROLE, pw); else sessionStorage.setItem('hm-pw', pw);
  store = makeStore(CFG, ME.token);
  const [ks, kk, kp] = await Promise.all([CRYPTO.rawKey(ME.shared), CRYPTO.rawKey(ME.kitchen), CRYPTO.rawKey(ME.priv)]);
  S.keys = { s: ks, k: kk, p: kp };
  S.s = new Doc(store, 'shared.json', ks, seedShared);
  S.k = new Doc(store, 'kitchen.json', kk, kitchenSeed);
  S.p = new Doc(store, 'private-' + ROLE + '.json', kp, privSeed);
  document.body.innerHTML = '<div class="wrap" id="app"><div class="empty">لحظة…</div></div><nav class="tabs" id="tabs"></nav>';
  await Promise.all([S.s.load(), S.k.load(), S.p.load()]);
  try { if (needMig4(S.k.data)) await S.k.update(migrateAll4); if (!S.s.data.food.v_lulu) await S.s.update(migrateShared); if (!S.s.data.v2) await S.s.update(migShared2); await applySeed(); if (!S.s.data.v3) await S.s.update(d => { for (const x of d.issues || []) if (!x.fixed) d.maint.push({ id: uid(), name: x.name, hist: [], broken: { note: x.note, date: x.date } }); d.issues = []; d.v3 = 1; }); } catch (e) { }
  PER = perOf(today());
  [S.s, S.k, S.p].forEach(d => d.on(() => { if (!document.querySelector('.ov')) render(); }));
  render();
  setInterval(() => { if (document.visibilityState === 'visible' && !document.querySelector('.ov')) refresh(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
}
async function refresh() { try { await Promise.all([S.s.load(), S.k.load(), S.p.load()]); } catch (e) { } }

// ---------- actions
async function act(doc, fn, msg) {
  try {
    await doc.update(d => { fn(d); if (msg && doc === S.s) { d.log.unshift({ t: Date.now(), by: ME.name, msg }); d.log.length = Math.min(d.log.length, 400); } });
  } catch (e) { toast('ما انحفظ. تأكد من الإنترنت وحاول مرة ثانية'); throw e; }
}
async function logOnly(msg) { await act(S.s, () => { }, msg); }
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2600); }

// ---------- generic form sheet
function form({ title, fields, onSave, onDelete, saveLabel, note }) {
  const ov = document.createElement('div'); ov.className = 'ov';
  const f = fields.map((x, i) => {
    const id = 'f' + i, v = x.value == null ? '' : x.value;
    let inp;
    if (x.type === 'select') inp = `<select id="${id}">${x.opts.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    else if (x.type === 'textarea') inp = `<textarea id="${id}">${esc(v)}</textarea>`;
    else if (x.type === 'check') return `<label class="row" style="border:0;padding:4px 0"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span>${esc(x.label)}</span></label>`;
    else if (x.type === 'list') inp = `<input id="${id}" value="${esc(v)}" placeholder="${esc(x.ph || '')}"><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${(x.opts || []).map(o => `<button type="button" class="chip" data-a="fill" data-fill="${id}" data-v="${esc(o)}" style="border:0;cursor:pointer">${esc(o)}</button>`).join('')}</div>`;
    else if (x.type === 'photos') return `<div class="fld"><label>${esc(x.label)}</label><input id="${id}" type="file" accept="image/*" multiple></div>`;
    else inp = `<input id="${id}" type="${x.type === 'num' ? 'text' : (x.type || 'text')}" ${x.type === 'num' ? 'inputmode="decimal"' : ''} value="${esc(v)}" placeholder="${esc(x.ph || '')}">`;
    return `<div class="fld"><label for="${id}">${esc(x.label)}</label>${inp}${x.hint ? `<span class="mut small">${esc(x.hint)}</span>` : ''}</div>`;
  }).join('');
  ov.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h2>${esc(title)}</h2>${note ? `<div class="mut">${note}</div>` : ''}${f}
  <div class="btns"><button class="btn" data-a="save">${esc(saveLabel || 'حفظ')}</button><button class="btn ghost" data-a="x">إلغاء</button></div>
  ${onDelete ? '<button class="btn red w" data-a="del">حذف</button>' : ''}</div>`;
  document.body.appendChild(ov);
  const close = () => { ov.remove(); render(); };
  ov.addEventListener('click', async e => {
    if (e.target === ov) return close();
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'x') return close();
    if (a.dataset.a === 'fill') { $('#' + a.dataset.fill).value = a.dataset.v; return; }
    if (a.dataset.a === 'del') { if (confirmDel(a)) { await onDelete(); close(); } return; }
    if (a.dataset.a === 'save') {
      const vals = {};
      fields.forEach((x, i) => { const el = $('#f' + i); if (!x.k) return; vals[x.k] = x.type === 'check' ? el.checked : x.type === 'num' ? (el.value.trim() === '' ? 0 : parseFloat(el.value.replace(/[^\d.\-]/g, '')) || 0) : x.type === 'photos' ? el.files : el.value.trim(); });
      a.disabled = true; a.textContent = 'لحظة…';
      try { await onSave(vals); close(); } catch (err) { a.disabled = false; a.textContent = saveLabel || 'حفظ'; }
    }
  });
  const first = ov.querySelector('input:not([type=checkbox]):not([type=file]),textarea'); if (first && !first.value) setTimeout(() => first.focus(), 50);
}
function confirmDel(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = 1; btn.textContent = 'متأكد؟ اضغط مرة ثانية'; return false; }

// ---------- computed
function loanDedFor(l, per) {
  // walk month by month from the start so future months show the right deduction (and the loan ends when paid off)
  let left = l.amount, m = l.start, n = 0;
  while (m <= per && n < 600) {
    let take = 0;
    if (l.pay && l.pay[m] != null) take = l.pay[m];
    else if (!(l.gifts || []).includes(m) && !(l.paused && m >= PER)) take = Math.min(l.monthly, Math.max(0, left));
    if (m === per) return Math.max(0, take);
    left -= take; m = addMonths(m, 1); n++;
  }
  return 0;
}
function staffDed(st, per) { return (st.loans || []).reduce((a, l) => a + (per < l.start ? 0 : loanDedFor(l, per)), 0); }
const loanRem = l => l.amount - Object.values(l.pay || {}).reduce((a, b) => a + b, 0);
function periodLines(per) {
  const d = S.s.data, lines = [];
  for (const o of d.obligations) if ((o.freq === 'monthly' && (!o.from || per >= o.from) && (!o.to || per <= o.to)) || (o.freq === 'once' && o.per === per)) lines.push({ kind: 'o', id: o.id, name: o.name, allow: o.kind === 'allow', amount: o.paid && o.paid[per] ? o.paid[per].amount : o.amount, variable: o.variable, day: o.day, paid: o.paid && o.paid[per], cat: o.cat });
  for (const st of d.staff) lines.push({ kind: 'st', id: st.id, name: 'معاش ' + st.name, amount: (st.salary || 0) - staffDed(st, per), day: 15, paid: st.paid && st.paid[per] });
  for (const g of d.goals) if (g.kind === 'yearly' && g.due) { const m = goalMonthly(g, per); if (m > 0) lines.push({ kind: 'g', id: g.id, name: 'ادخار: ' + g.name, amount: m, day: 27, paid: g.put && g.put[per] }); }
  return lines.sort((a, b) => (a.day || 0) - (b.day || 0));
}
function goalMonthly(g, per) {
  if (!g.target) return 0; const left = Math.max(0, g.target - (g.saved || 0)); if (!g.due) return 0;
  let n = 0, x = per; while (x < g.due && n < 240) { x = addMonths(x, 1); n++; } return left / Math.max(1, n);
}
function fbBase(per) { const d = S.s.data; return d.fbp && d.fbp[per] != null ? d.fbp[per] : (d.settings.foodBudget || 0); }
const contribs = per => (S.s.data.contrib || []).filter(c => c.per === per);
function fbOf(per) { return fbBase(per) + contribs(per).filter(c => c.to === 'food').reduce((a, c) => a + c.amount, 0); }
function incTotal(per) { const d = S.s.data; return d.incomes.reduce((a, x) => a + (x.rec[per] ? x.rec[per].amount : (+x.expected || 0)), 0) + ((d.carry || {})[per] || 0); }
function foodSpent(per) { return S.s.data.food.purchases.filter(p => p.per === per).reduce((a, p) => a + p.total, 0); }
function reqList(sec) {
  const k = S.k.data, out = [], secs = sec ? [sec] : SECTIONS.map(x => x[0]);
  for (const L of secs) for (const [id, r] of Object.entries(k.lists[L].req || {})) {
    const c = k.catalog.find(x => x.id === id), isX = !c;
    const ar = isX ? (r.ar || trEN(r.name) || r.name) : (c.ar || c.en);
    out.push({ key: L + ':' + id, sec: L, id, ar, en: isX ? r.name : '', unit: r.unit || (c && c.unit) || '', qty: r.qty, note: r.note, photo: r.photo });
  }
  return out;
}
const secOpen = L => { const x = S.k.data.lists[L]; return x.state === 'sent' ? Object.keys(x.req).length : 0; };
function histHTML(sec) {
  const P = {}; for (const p of S.s.data.food.purchases) P[p.id] = p;
  const Pn = Object.entries(S.k.data.lists[sec].req || {}).map(([id, r]) => { const c = S.k.data.catalog.find(x => x.id === id); return { t: r.at || S.k.data.lists[sec].at, en: c ? c.en : r.name, ar: c ? c.ar : (r.ar || trEN(r.name) || r.name), qty: r.qty, unit: r.unit || (c && c.unit) || '', st: 'pending' }; });
  const H = Pn.concat((S.k.data.hist || []).filter(e => e.sec === sec));
  return H.map(e => { const p = e.pid && P[e.pid], it = p && p.items.find(i => i.id === e.id), pr = it ? it.price : 0;
    return `<div class="row" data-hrow data-s="${esc((e.ar + ' ' + e.en).toLowerCase())}" data-st="${e.st}" data-q="${+e.qty || 0}" data-p="${pr}" data-u="${esc(e.unit)}" style="background:${e.st === 'bought' ? '#EEF6F2' : e.st === 'pending' ? '#FDF4E7' : '#FBEDEC'}"><div class="f"><b>${esc(e.ar)}</b><div class="mut small">${new Date(e.t).toLocaleString('ar-BH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}${p ? ' · ' + esc(p.shop) : ''}</div></div>${e.st === 'bought' ? `<span class="mut small">${e.qty ? fm(e.qty) + ' ' + esc(ua(e.unit)) : ''}</span><b class="num">${pr ? fm(pr) : ''}</b>` : e.st === 'pending' ? `<span class="mut small">${e.qty ? fm(e.qty) + ' ' + esc(ua(e.unit)) : ''}</span><span class="chip acc">ينتظر</span>` : '<span class="chip red">ما انشرى</span>'}</div>`; }).join('') || '<div class="empty">ما في سجل للحين</div>';
}
const histSearch = () => `<input class="inp" id="hs" type="search" placeholder="دوّر، مثلاً طماط" aria-label="دوّر في السجل"><div id="hsum" style="padding:4px 2px;font-weight:600"></div>`;
function alerts() {
  const d = S.s.data, k = S.k.data, a = [];
  for (const [L, LA] of SECTIONS) { const n = secOpen(L); if (n) a.push(['red', 'cart', 'طلبات ' + LA, `${n} أغراض تنتظر`, 'fsec:' + L]); }
  const dd = new Date().getDate();
  const unpaid = d.staff.filter(st => !(st.paid && st.paid[PER]));
  if (unpaid.length && dd >= 10 && dd <= 25) a.push([dd >= 15 ? 'red' : 'acc', 'user', `معاشات 15 ${AM[+PER.slice(5) - 1]}`, `${unpaid.length} ما استلموا`, 'house']);
  for (const m of d.maint) { if (m.broken) { a.push(['red', 'alert', 'عطل: ' + m.name, [m.broken.note, m.broken.where].filter(Boolean).join(' · '), 'house:mnt']); continue; } if (!m.next) continue; const dt = daysTo(m.next); if (dt <= (+m.remind || 30)) a.push(['acc', 'tool', m.name, dt < 0 ? 'موعدها فات' : `بعد ${dt} يوم`, 'house:mnt']); }
  for (const o of d.obligations) if (o.end) { const dt = daysTo(o.end); if (dt <= 30) a.push([dt < 0 ? 'red' : 'acc', 'alert', 'تجديد: ' + o.name, dt < 0 ? 'خلص العقد' : `يخلص بعد ${dt} يوم`, 'house:con']); }
  for (const w of d.warr || []) if (w.until) { const dt = daysTo(w.until); if (dt >= 0 && dt <= 30) a.push(['acc', 'alert', 'الضمان: ' + w.name, `يخلص بعد ${dt} يوم`, 'house:con']); }
  for (const st of d.staff) for (const [f, lab] of [['visa', 'الفيزا'], ['passport', 'الجواز'], ['cpr', 'البطاقة السكانية'], ['medical', 'الفحص الطبي']]) { if (!st[f]) continue; const dt = daysTo(st[f]); if (dt <= 60) a.push([dt < 0 ? 'red' : 'acc', 'alert', `${lab}: ${st.name}`, dt < 0 ? 'منتهي' : `يخلص بعد ${dt} يوم`, 'staff:' + st.id]); }
  const nc = d.chat.filter(m => m.from === 'claude' && m.t > (+localStorage.getItem('hm-seen-' + ROLE) || 0)).length;
  if (nc) a.push(['pri', 'claude', 'رد جديد من Claude', `${nc} رسالة`, 'claude']);
  return a;
}

// ---------- render
function render() {
  const app = $('#app'); if (!app) return;
  const sy = window.scrollY, hsv = (document.getElementById('hs') || {}).value || '';
  let h;
  if (V.sub === 'private') h = vPrivate();
  else if (V.sub === 'log') h = vLog();
  else if (V.sub && V.sub.startsWith('staff:')) h = vStaff(V.sub.slice(6));
  else if (V.sub && V.sub.startsWith('fsec:')) h = vFSec(V.sub.slice(5));
  else if (V.sub === 'fhist') h = vFHist();
  else h = ({ home: vHome, money: vMoney, food: vFood, house: vHouse, claude: vClaude, me: vPrivate })[V.tab]();
  app.innerHTML = h;
  const kn = SECTIONS.reduce((a, [L]) => a + secOpen(L), 0);
  $('#tabs').innerHTML = [['home', 'الرئيسية'], ['money', 'الميزانية'], ['food', 'الماجلة'], ['house', 'البيت'], ['me', ME.name]].map(([t, l]) => `<button data-tab="${t}" class="${V.tab === t && !V.sub ? 'on' : ''}" style="position:relative">${ic(t === 'me' ? 'user' : t, 23)}${esc(l)}${t === 'food' && kn ? `<span class="badge" aria-label="${kn} طلبات">${kn}</span>` : ''}</button>`).join('');
  try { if (navigator.setAppBadge) kn ? navigator.setAppBadge(kn) : navigator.clearAppBadge(); } catch (e) { }
  const comp = document.getElementById('composer'); if (comp && V.tab !== 'claude') comp.remove();
  if (V.tab === 'claude' && !V.sub) mountComposer();
  window.scrollTo(0, V.keepScroll ? sy : 0); V.keepScroll = false;
  loadImgs();
  const hs = document.getElementById('hs'); if (hs) wireSearch(hs, document.getElementById('hsum'), (n, q, p, us) => `انشرى ${n} مرات · الكمية ${fm(q)} ${esc(us.map(ua).join(' / '))} · المبلغ ${fm(p)} د.ب`);
  if (hs && hsv) { hs.value = hsv; hs.dispatchEvent(new Event('input')); }
}
const hdr = (t, sub, back, extra = '') => `<div class="hdr">${back ? `<button class="iconbtn" data-go="${back}" aria-label="رجوع">${ic('back', 20)}</button>` : ''}<div class="t"><h1>${t}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${extra}</div>`;
const segH = (name, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-seg="${name}:${v}" class="${(V.seg[name] || opts[0][0]) === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const segV = (name, def) => V.seg[name] || def;
const perNav = () => `<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px"><button class="iconbtn" data-per="-1" aria-label="الشهر اللي قبل">${ic('back', 18)}</button><div style="text-align:center"><b>${perName(PER)}</b><div class="mut small">من ${dmy(startOf(PER))} لين ${dmy(dayBefore(startOf(addMonths(PER, 1))))}</div></div><button class="iconbtn" data-per="1" aria-label="الشهر اللي بعد">${ic('next', 18)}</button></div>`;

function vHome() {
  const d = S.s.data, lines = periodLines(PER);
  const inc = d.incomes.reduce((a, x) => a + (x.rec[PER] ? x.rec[PER].amount : 0), 0), incE = d.incomes.reduce((a, x) => a + (+x.expected || 0), 0);
  const tot = lines.reduce((a, x) => a + (+x.amount || 0), 0), paid = lines.filter(x => x.paid).reduce((a, x) => a + (+x.amount || 0), 0);
  const fs = foodSpent(PER), fb = fbOf(PER);
  const al = alerts().map(([c, i, t, s, go]) => `<a class="alert ${c}" data-go="${go}">${ic(i)}<div style="flex:1"><b>${esc(t)}</b><div class="mut">${esc(s)}</div></div>${ic('next', 18)}</a>`).join('');
  const up = lines.filter(x => !x.paid).slice(0, 5).map(x => `<div class="row"><div class="f">${esc(x.name)}<div class="mut small">يوم ${x.day || '—'}</div></div><b>${x.variable && !x.paid ? 'متغير' : money(x.amount)}</b></div>`).join('');
  return hdr('بيتي', `${perName(PER)} · أهلين ${esc(ME.name)}`, null, `<button class="iconbtn" data-go="log" aria-label="السجل">${ic('log')}</button><button class="iconbtn" data-go="claude" aria-label="Claude" style="position:relative">${ic('claude')}</button>`) + al + `
  <div class="card" style="display:flex;flex-direction:column;gap:10px">
   <div class="kpis"><div><div class="mut">المدخول المستلم</div><div class="big">${money(inc)}</div><div class="mut small">من ${money(incE)}</div></div>
   <div><div class="mut">الالتزامات المدفوعة</div><div class="big">${money(paid)}</div><div class="mut small">من ${money(tot)}</div></div></div>
   <div class="bar"><i style="width:${tot ? Math.min(100, paid / tot * 100) : 0}%"></i></div>
   <div style="display:flex;justify-content:space-between;font-size:14px"><span>الباقي علينا</span><b style="color:var(--acc)">${money(tot - paid)}</b></div></div>
  <div class="kpis"><a class="card" data-go="food:buys" style="cursor:pointer"><div class="mut">الماجلة هالشهر</div><div style="font-size:21px;font-weight:700">${money(fs)}</div><div class="mut small">${fb ? 'من ' + fm(fb) + ' د.ب' : 'حط ميزانية'}</div></a>
  <a class="card" data-go="claude" style="cursor:pointer"><div class="mut">Claude</div><div style="font-size:21px;font-weight:700">${ic('claude')}</div><div class="mut small">اسأل وارفق صور</div></a></div>
  <button class="btn ghost w sm" data-do="early">الراتب نزل بدري؟ غيّر بداية الشهر</button>
  <div class="sec"><span>الجاي هالشهر</span><a data-go="money" style="color:var(--pri);cursor:pointer">الكل</a></div>
  <div class="card">${up || '<div class="empty">ما في التزامات باقية. ضيفها من البيت</div>'}</div>`;
}

function vMoney() {
  const sg = segV('money', 'inc');
  let h = hdr('الميزانية', 'ميزانية البيت كله') + segH('money', [['inc', 'المدخول'], ['dist', 'التوزيع'], ['save', 'الادخار']]);
  const d = S.s.data;
  if (sg === 'inc') {
    h += perNav();
    const tot = incTotal(PER), carry = (d.carry || {})[PER] || 0;
    h += `<div class="card" style="display:flex;justify-content:space-between;align-items:center"><span>مجموع المدخول</span><b class="big">${money(tot)}</b></div>`;
    h += `<div class="sec"><span>المداخيل</span><button class="btn sm ghost" data-do="incAdd">${ic('plus', 16)} مدخول</button></div><div class="card">` + (d.incomes.slice().sort((a, b) => (a.day || 0) - (b.day || 0)).map(x => { const r = x.rec[PER]; return `<div class="row"><div class="f tap" data-do="incEdit:${x.id}">${esc(x.name)}<div class="mut small">${r ? 'استلمت ' + dName(r.date) + (r.by ? ' · ' + esc(r.by) : '') : 'المتوقع ' + fm(x.expected) + ' · يوم ' + (x.day || '—')}</div></div>${r ? `<span class="chip">${ic('check', 14)}</span><b class="tap" data-do="incRec:${x.id}">${money(r.amount)}</b>` : `<button class="btn sm" data-do="incRec:${x.id}">استلمت</button>`}</div>`; }).join('') || '<div class="empty">ما في مدخول</div>') + (carry ? `<div class="row"><div class="f">باقي من ${perName(addMonths(PER, -1))}</div><b>${money(carry)}</b></div>` : '') + '</div>';
    h += '<div class="mut small" style="padding:0 6px">اللي ما استلمته ينحسب بالمبلغ المتوقع. غيّر المبلغ قبل "استلمت" إذا تغير.</div>';
  } else if (sg === 'dist') {
    h += perNav();
    const lines = periodLines(PER), obl = lines.filter(x => !(x.kind === 'o' && x.allow)), alw = lines.filter(x => x.kind === 'o' && x.allow);
    const p = d.plan[PER] || { lines: [] }, inc = incTotal(PER);
    const sOb = obl.reduce((a, x) => a + (+x.amount || 0), 0), sAl = alw.reduce((a, x) => a + (+x.amount || 0), 0);
    const fb = fbBase(PER), cHouse = contribs(PER).filter(c => c.to === 'food' && c.from === 'house').reduce((a, c) => a + c.amount, 0);
    const sv = (d.savp || {})[PER] != null ? d.savp[PER] : (d.settings.savingsMonthly || 0), svDone = (d.savDone || {})[PER];
    const sMan = p.lines.reduce((a, x) => a + (+x.amount || 0), 0);
    const used = sOb + sAl + fb + cHouse + sv + sMan, left = inc - used, settled = (d.settle || {})[PER];
    h += `<div class="card" style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between"><span class="mut">المدخول</span><b>${money(inc)}</b></div><div style="display:flex;justify-content:space-between"><span class="mut">الموزع</span><b>${money(used)}</b></div><div class="bar"><i style="width:${inc ? Math.min(100, used / inc * 100) : 0}%;background:${left < 0 ? 'var(--red)' : 'var(--pri)'}"></i></div><div style="display:flex;justify-content:space-between"><span>الباقي بدون توزيع</span><b style="color:${left < 0 ? 'var(--red)' : 'var(--pri)'}">${money(left)}</b></div>${settled ? `<div class="mut small">الباقي ${settled.to === 'save' ? 'راح للادخار' : 'انتقل للشهر الجاي'}: ${fm(settled.amount)}</div>` : left > 0.0005 && PER < perOf(today()) ? `<div class="btns"><button class="btn sm" data-do="settle:save">الباقي للادخار</button><button class="btn sm ghost" data-do="settle:next">ينتقل للشهر الجاي</button></div>` : ''}</div>`;
    const row = x => `<div class="row"><input type="checkbox" aria-label="مدفوع" data-do="pay:${x.kind}:${x.id}" ${x.paid ? 'checked' : ''}><div class="f ${x.kind === 'o' ? 'tap' : ''}" ${x.kind === 'o' ? `data-do="oblEdit:${x.id}"` : x.kind === 'st' ? `data-go="staff:${x.id}"` : ''}><span class="${x.paid ? 'strike' : ''}">${esc(x.name)}</span><div class="mut small">يوم ${x.day || '—'}${x.kind === 'st' ? ' · العاملين' : x.kind === 'g' ? ' · يروح للادخار' : ''}${x.note ? ' · ' + esc(x.note) : ''}</div></div><b>${x.variable && !x.paid ? 'متغير' : money(x.amount)}</b></div>`;
    h += `<div class="sec"><span>١. الالتزامات (${fm(sOb)})</span><button class="btn sm ghost" data-do="oblAdd">${ic('plus', 16)} التزام</button></div><div class="card">` + (obl.map(row).join('') || '<div class="empty">ضيف العقود والفواتير من هني أو من البيت</div>') + '</div>';
    h += `<div class="sec">٢. المصروف الشخصي (${fm(sAl)})</div><div class="card">${alw.map(row).join('')}</div>`;
    const fsp = foodSpent(PER), fAll = fbOf(PER);
    h += `<div class="sec"><span>٣. الماجلة</span><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div><div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="row tap" data-do="fbSet" style="border:0;padding:0"><div class="f">ميزانية الشهر</div><b>${money(fb)}</b></div>${contribs(PER).map(c => `<div class="row" style="padding:4px 0"><div class="f small">+ ${c.to === 'food' ? 'زيادة للماجلة' : esc(c.for || 'للبيت')} من ${c.from === 'house' ? 'ميزانية البيت' : c.from === 'a' ? 'مصروف خليفة' : 'مصروف منى'}${c.note ? ' · ' + esc(c.note) : ''}</div><b class="num">${fm(c.amount)}</b></div>`).join('')}<div class="bar"><i style="width:${fAll ? Math.min(100, fsp / fAll * 100) : 0}%;background:${fsp > fAll ? 'var(--red)' : 'var(--pri)'}"></i></div><div class="mut small">صرفنا ${fm(fsp)} من ${fm(fAll)} · باقي ${fm(fAll - fsp)}</div></div>`;
    h += `<div class="sec">٤. الادخار</div><div class="card"><div class="row"><input type="checkbox" aria-label="حطيته" data-do="savDo" ${svDone ? 'checked' : ''}><div class="f tap" data-do="savSet">ادخار هالشهر<div class="mut small">${svDone ? 'انحط في حساب الادخار' : 'علّم عليه لما تحطه'}</div></div><b>${money(sv)}</b></div></div>`;
    h += `<div class="sec"><span>٥. بنود ثانية (${fm(sMan)})</span><button class="btn sm ghost" data-do="planLine">${ic('plus', 16)} بند</button></div><div class="card">` + (p.lines.map((x, i) => `<div class="row tap" data-do="planEdit:${i}"><div class="f">${esc(x.name)}${x.note ? `<div class="mut small">${esc(x.note)}</div>` : ''}</div><b>${money(x.amount)}</b></div>`).join('') || '<div class="empty">المناسبات، السفر، أي شي ثاني</div>') + '</div>';
    if (PER > perOf(today())) h += '<div class="mut small" style="padding:0 6px">هذا شهر جاي: الأرقام متوقعة (العقود، المعاشات، أقساط القروض اللي باقية).</div>';
  } else {
    const sum = d.goals.reduce((a, g) => a + (+g.saved || 0), 0);
    h += `<div class="card tap" data-do="savBal" style="display:flex;flex-direction:column;gap:4px"><div class="mut">رصيد حساب الادخار${d.settings.savingsDate ? ' · ' + dName(d.settings.savingsDate) : ''}</div><div class="big">${money(d.settings.savingsBalance)}</div><div class="mut small">موزع على الأهداف ${fm(sum)} · غير مخصص ${fm((d.settings.savingsBalance || 0) - sum)}</div></div>`;
    const K = { yearly: 'التزامات سنوية', emergency: 'طوارئ', goal: 'أهداف', kids: 'العيال (المستقبل)', debt: 'ديون' };
    for (const kind of Object.keys(K)) {
      const gs = d.goals.filter(g => g.kind === kind); if (!gs.length) continue;
      h += `<div class="sec">${K[kind]}</div><div class="card">` + gs.map(g => { const pct = g.target ? Math.min(100, (g.saved || 0) / g.target * 100) : 0, m = goalMonthly(g, PER); return `<div class="row" style="flex-direction:column;align-items:stretch;gap:6px"><div class="tap" data-do="goalEdit:${g.id}" style="display:flex;justify-content:space-between"><b>${esc(g.name)}</b><span class="num">${fm(g.saved)} / ${fm(g.target)}</span></div><div class="mut small">${g.due ? 'الموعد ' + perName(g.due) : 'بدون تاريخ'}${m ? ' · حط ' + fm(m) + ' كل شهر' : ''}</div><div class="bar"><i style="width:${pct}%;background:${kind === 'debt' ? 'var(--acc)' : kind === 'goal' || kind === 'kids' ? 'var(--blue)' : 'var(--pri)'}"></i></div><div class="btns"><button class="btn sm ghost" data-do="goalPut:${g.id}">${kind === 'debt' ? 'سددت' : 'حطيت'}</button>${kind === 'yearly' ? `<button class="btn sm ghost" data-do="goalUse:${g.id}">دفعته</button>` : ''}</div></div>`; }).join('') + '</div>';
    }
    h += `<button class="btn w" data-do="goalAdd">${ic('plus', 18)} هدف أو التزام سنوي</button>`;
  }
  return h;
}

function shopOpts(L) {
  const base = L === 'monthly' ? [] : L === 'veg' ? ['السوق المركزي - المحرق', 'الخضار'] : ['السوق المركزي - المحرق'];
  const recent = S.s.data.food.purchases.filter(p => (p.sec || L) === L).sort((a, b) => b.t - a.t).map(p => p.shop);
  return [...new Set(base.concat(recent))].slice(0, 8);
}
function vFHist() {
  const L = V.hsec;
  let h = hdr('السجل', 'اختار القسم', 'food') + `<div class="seg">${SECTIONS.map(([k, ar]) => `<button data-do="hsec:${k}" class="${L === k ? 'on' : ''}">${ar}</button>`).join('')}</div>`;
  if (!L) return h + '<div class="card empty">اختار خضرة وفواكه، أو لحم ودياي وسمك، أو الشهري</div>';
  return h + histSearch() + `<div class="card">${histHTML(L)}</div>`;
}
function vFSec(L) {
  const d = S.s.data, x = S.k.data.lists[L], LA = SECTIONS.find(s => s[0] === L)[1], sel = V.cartSel || (V.cartSel = {});
  const items = reqList(L), open = items;
  let h = hdr(LA, x.state === 'done' ? 'خلص' : open.length ? `${open.length} تنتظر (Pending)` : 'ما في طلبات', 'food');
  if (x.comment) h += `<div class="alert acc"><div style="flex:1">ملاحظتهم: "${esc(x.comment)}"</div></div>`;
  if (open.length) h += '<div class="mut small" style="padding:0 4px">حط السعر وعدّل الكمية إذا تغيرت، وعلّم على اللي حطيته في الكارت، وبعدين اضغط Done</div>';
  h += `<div class="card">` + (open.map(i => { const s = sel[i.key], pr = d.food.prices[i.id], dn = d.food.dont[i.id]; return `<div class="row" style="flex-wrap:wrap"><input type="checkbox" aria-label="في الكارت: ${esc(i.ar)}" data-do="sel:${i.key}" ${s ? 'checked' : ''}>${i.photo ? `<img data-fid="${i.photo}" data-fk="k" data-view="${i.photo}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover;cursor:pointer">` : ''}<div class="f"><span>${esc(i.ar)}</span> <span class="mut small">${i.qty ? fm(i.qty) + ' ' + esc(ua(i.unit)) : ''}</span>${i.en && i.en !== i.ar ? ` <span class="mut small" dir="ltr">(${esc(i.en)})</span>` : ''}${pr ? `<div class="mut small">آخر مرة: ${fm(pr.price)} د.ب${pr.qty ? ' حق ' + fm(pr.qty) + ' ' + esc(ua(pr.unit)) : ''}${pr.shop ? ' · ' + esc(pr.shop) : ''}</div>` : ''}${dn ? `<div class="chip red" style="margin-top:4px">لا تشتريه: ${esc(dn.note || '')}</div>` : ''}</div>${s ? '' : `<button class="btn sm ghost" data-do="noBuy:${i.key}" style="color:var(--red)">ما بشتريه</button>`}${s ? `<div style="display:flex;gap:6px;width:100%;padding-inline-start:36px;align-items:center"><input class="inp sm" inputmode="decimal" placeholder="الكمية" value="${esc(s.qty)}" data-in="q:${i.key}" aria-label="الكمية" style="width:80px"><span class="mut small">${esc(ua(i.unit))}</span><input class="inp sm" inputmode="decimal" placeholder="السعر" value="${esc(s.price)}" data-in="p:${i.key}" aria-label="السعر" style="width:90px"><span class="mut small">د.ب</span></div>` : ''}</div>`; }).join('') || `<div class="empty">${x.state === 'done' ? 'خلص هالقسم' : 'ما في شي ينتظر'}</div>`) + '</div>';
  h += `<div class="btns"><button class="btn ghost" data-do="extraAdd:${L}">${ic('plus', 16)} غرض</button>${items.length ? `<button class="btn ghost" data-do="secDone:${L}">خلصت هالقسم</button>` : ''}</div>`;

  const n = Object.keys(sel).filter(k => k.startsWith(L + ':')).length, tot = Object.entries(sel).filter(([k]) => k.startsWith(L + ':')).reduce((a, [, s]) => a + (parseFloat(s.price) || 0), 0);
  if (n) h += `<div class="card dark" style="position:sticky;bottom:84px;display:flex;align-items:center;gap:10px"><div style="flex:1"><b>${n} في الكارت</b><div class="mut">المجموع ${fm(tot)} د.ب</div></div><button class="btn" style="background:#fff;color:var(--ink)" data-do="shopDone:${L}">Done</button></div>`;
  return h;
}
function vFood() {
  const sg = segV('food', 'list'), d = S.s.data, k = S.k.data;
  let h = hdr('الماجلة', 'القوائم والمشتريات') + segH('food', [['list', 'القائمة'], ['buys', 'المشتريات']]);
  if (sg === 'list') {
    for (const [L, LA] of SECTIONS) {
      const x = k.lists[L], its = Object.values(x.req), n = secOpen(L), got = (k.hist || []).some(e => e.sec === L && e.st === 'bought' && e.t > (x.at || 0));
      const chip = x.state === 'done' ? `<span class="chip">${ic('check', 14)} خلص</span>` : n ? (got ? `<span class="chip acc">تحت الشراء · باقي ${n}</span>` : `<span class="chip red">طلبوا ${n}</span>`) : '<span class="chip gray">ما في طلبات</span>';
      h += `<a class="card tap" data-go="fsec:${L}" style="display:flex;align-items:center;gap:12px;cursor:pointer;${n ? 'border:1.5px solid var(--red)' : ''}"><div style="position:relative">${ic('cart', 26)}${n ? `<span class="badge" style="top:-8px;inset-inline-start:14px">${n}</span>` : ''}</div><div style="flex:1"><b style="font-size:17px">${LA}</b><div class="mut small">${x.at && x.state !== 'open' ? 'وصلت ' + dName(new Date(x.at).toISOString().slice(0, 10)) : 'ما في طلبات'}${x.comment ? ' · "' + esc(x.comment) + '"' : ''}</div></div>${chip}${ic('next', 18)}</a>`;
    }
    h += `<a class="card tap" data-go="fhist" style="display:flex;align-items:center;gap:12px;cursor:pointer">${ic('log', 24)}<div style="flex:1"><b>السجل</b><div class="mut small">كل اللي انشرى وما انشرى، مع البحث</div></div>${ic('next', 18)}</a>`;
  } else if (sg === 'items') {
    h += `<button class="btn w" data-do="itemAdd">${ic('plus', 18)} غرض جديد</button>`;
    for (const [L, LA] of SECTIONS) {
      const its = k.catalog.filter(c => secOf(c) === L).sort((a, b) => (a.group || '').localeCompare(b.group || ''));
      h += `<div class="sec">${LA}</div><div class="card">` + its.map(c => { const dn = d.food.dont[c.id], pr = d.food.prices[c.id]; return `<div class="row tap" data-do="itemEdit:${c.id}"><div class="f"><span class="${dn ? 'strike' : ''}">${esc(c.ar)}</span> <span class="mut small">${esc(c.en)} · ${esc(ua(c.unit))}</span>${dn ? `<div class="mut small" style="color:var(--red)">لا تشتريه: ${esc(dn.note || '')}</div>` : ''}${pr ? `<div class="mut small">آخر سعر ${fm(pr.price)} · ${esc(pr.shop || '')}</div>` : ''}</div>${c.where ? `<span class="chip ${c.where === 'السعودية' ? 'acc' : ''}">${esc(c.where)}</span>` : ''}</div>`; }).join('') + '</div>';
    }
  } else {
    const ps = d.food.purchases.filter(p => p.per === PER).sort((a, b) => b.t - a.t), fs = foodSpent(PER), fb = fbOf(PER) || 0;
    h += perNav() + `<div class="card tap" data-do="foodBudget" style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between"><span>ميزانية الماجلة</span><b>${money(fs)} <span class="mut">من ${fm(fb)}</span></b></div><div class="bar"><i style="width:${fb ? Math.min(100, fs / fb * 100) : 0}%;background:${fb && fs > fb ? 'var(--red)' : 'var(--pri)'}"></i></div><div class="mut small">${fb ? 'باقي ' + fm(fb - fs) + ' د.ب' : 'اضغط هني عشان تحط ميزانية الشهر'}</div></div>`;
    const byShop = {}; ps.forEach(p => byShop[p.shop] = (byShop[p.shop] || 0) + p.total);
    if (ps.length) h += `<div class="sec">حسب المحل</div><div class="card">${Object.entries(byShop).map(([s, t]) => `<div class="row"><div class="f">${esc(s)}</div><b>${money(t)}</b></div>`).join('')}</div>`;
    h += `<div class="sec">كل المشتريات</div><div class="card">` + (ps.map(p => `<div class="row tap" data-do="buyOpen:${p.id}" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><b>${esc(p.shop)}</b><b>${money(p.total)}</b></div><div class="mut small">${dName(p.date)} · ${esc(p.by)} · ${p.items.length} أغراض${p.inv && p.inv.length ? ' · فيها فاتورة' : ''}</div>${V.openBuy === p.id && p.inv ? `<div class="thumbs">${p.inv.map(f => `<img data-fid="${f}" data-view="${f}" alt="الفاتورة" style="cursor:pointer">`).join('')}</div>` : ''}${V.openBuy === p.id ? p.items.map(i => `<div style="display:flex;justify-content:space-between;font-size:14px"><span>${esc(i.name)} ${i.qty ? fm(i.qty) + ' ' + esc(ua(i.unit)) : ''}</span><span class="num">${fm(i.price)}</span></div>`).join('') : ''}</div>`).join('') || '<div class="empty">ما في مشتريات هالشهر</div>') + '</div>';
  }
  return h;
}

function vHouse() {
  const sg = segV('house', 'staff'), d = S.s.data;
  let h = hdr('البيت', 'العاملين والعقود والصيانة') + segH('house', [['staff', 'العاملين'], ['con', 'العقود والضمانات'], ['mnt', 'الصيانة والأعطال']]);
  if (sg === 'staff') {
    h += `<div class="sec">الملفات</div>` + d.staff.map(st => { const rem = (st.loans || []).reduce((a, l) => a + Math.max(0, loanRem(l)), 0); return `<a class="card tap" data-go="staff:${st.id}" style="display:flex;align-items:center;gap:12px"><div class="iconbtn" style="border-radius:50%;background:var(--pri2);border:0;color:var(--pri)">${ic('user')}</div><div style="flex:1"><b>${esc(st.name)}</b><div class="mut small">${esc(st.role || '')}${rem ? ' · قرض باقي ' + fm(rem) : ''}</div></div><b>${money(st.salary)}</b></a>`; }).join('') + `<button class="btn ghost w" data-do="staffAdd">${ic('plus', 18)} إضافة</button>`;
  } else if (sg === 'con') {
    const obl = d.obligations.filter(o => o.kind !== 'allow');
    h += ewaCard(d);
    h += `<div class="sec"><span>العقود والفواتير</span><button class="btn sm ghost" data-do="oblAdd">${ic('plus', 16)} عقد أو فاتورة</button></div><div class="card">` + (obl.map(o => { const dt = o.end ? daysTo(o.end) : null; return `<div class="row tap" data-do="oblEdit:${o.id}"><div class="f">${esc(o.name)}<div class="mut small">${o.freq === 'once' ? 'مرة وحدة · ' + perName(o.per) : 'كل شهر' + (o.from ? ' من ' + perName(o.from) : '') + (o.to ? ' لين ' + perName(o.to) : '')}${o.day ? ' · يوم ' + o.day : ''}${o.end ? ' · العقد لين ' + dName(o.end) : ''}</div></div>${dt != null && dt <= 30 ? `<span class="chip ${dt < 0 ? 'red' : 'acc'}">${dt < 0 ? 'خلص' : 'تجديد قريب'}</span>` : ''}<b>${o.variable ? 'متغير' : money(o.amount)}</b></div>`; }).join('') || '<div class="empty">الإنترنت، التلفون، الكهرباء، الزراعي…</div>') + '</div>';
    const W = (d.warr || []).slice().sort((a, b) => (a.until || '9').localeCompare(b.until || '9'));
    h += `<div class="sec"><span>الضمانات</span><button class="btn sm ghost" data-do="wAdd">${ic('plus', 16)} ضمان</button></div><div class="card">` + (W.map(w => { const dt = w.until ? daysTo(w.until) : null; return `<div class="row tap" data-do="wEdit:${w.id}"><div class="f">${esc(w.name)}<div class="mut small">${w.shop ? esc(w.shop) + ' · ' : ''}${w.bought ? 'انشرى ' + dName(w.bought) : ''}</div></div><span class="chip ${dt == null || dt < 0 ? 'gray' : dt <= 30 ? 'acc' : ''}">${dt == null ? 'بدون تاريخ' : dt < 0 ? 'خلص الضمان' : 'لين ' + dName(w.until)}</span></div>`; }).join('') || '<div class="empty">المكيفات، الثلاجة، الغسالة… تاريخ الشراء ونهاية الضمان وصورة الفاتورة</div>') + '</div>';
  } else {
    const M = d.maint.slice().sort((a, b) => (b.broken ? 1 : 0) - (a.broken ? 1 : 0));
    h += `<button class="btn w" data-do="mAdd">${ic('plus', 18)} غرض للصيانة</button><div class="card">` + M.map(m => { const lh = (m.hist || []).slice(-1)[0], dt = m.next ? daysTo(m.next) : null, near = dt != null && dt <= (+m.remind || 30);
      return `<div class="row" style="${m.broken ? 'background:#FBEDEC' : ''}"><div class="f tap" data-do="mEdit:${m.id}"><span style="${m.broken ? 'color:var(--red);font-weight:700' : ''}">${esc(m.name)}</span>${m.where ? ` <span class="mut small">· ${esc(m.where)}</span>` : ''}<div class="mut small">${m.broken ? `<b style="color:var(--red)">عطل: ${esc(m.broken.note || '')}${m.broken.where ? ' · ' + esc(m.broken.where) : ''}</b> · ` : ''}${lh ? (lh.type || 'صيانة') + ' ' + dName(lh.date) + (lh.cost ? ' · ' + fm(lh.cost) + ' د.ب' : '') : 'ما له صيانة مسجلة'}${m.contract ? ' · عقد: ' + esc(m.contract) : ''}</div></div>${m.broken ? '<span class="chip red">خربان</span>' : m.next ? `<span class="chip ${near ? 'acc' : 'gray'}">${dName(m.next)}</span>` : ''}<button class="btn sm ghost" data-do="mMenu:${m.id}">${m.broken ? 'تصلح' : 'سجّل'}</button></div>`; }).join('') + '</div>';
  }
  return h;
}

function vStaff(id) {
  const st = S.s.data.staff.find(s => s.id === id); if (!st) { V.sub = null; return vHouse(); }
  const kv = (k, v, f, warn) => `<div class="row tap" data-do="stF:${id}:${f}"><span class="f mut">${k}</span><b style="${warn ? 'color:var(--red)' : ''}">${v || '—'}</b></div>`;
  const ex = f => st[f] ? dName(st[f]) + (daysTo(st[f]) <= 60 ? ' ⚠' : '') : '';
  let h = hdr(esc(st.name), esc(st.role || ''), 'house', `<button class="iconbtn" data-do="stEdit:${id}" aria-label="تعديل">${ic('tool')}</button>`);
  h += `<div class="sec">المعاش</div><div class="card">${kv('المعاش الشهري', money(st.salary), 'salary')}${(st.salHist || []).length ? `<div class="row"><span class="f mut small">سجل المعاش: ${st.salHist.map(x => `${dName(x.date)}: ${x.from != null ? fm(x.from) + ' ← ' : ''}${fm(x.to)}${x.note ? ' (' + esc(x.note) + ')' : ''}`).join(' · ')}</span></div>` : ''}<div class="row"><input type="checkbox" aria-label="استلم" data-do="pay:st:${id}" ${st.paid && st.paid[PER] ? 'checked' : ''}><span class="f">معاش ${perName(PER)} (يوم 15)<div class="mut small">${staffDed(st, PER) ? 'ينقص قسط القرض ' + fm(staffDed(st, PER)) : 'بدون قص'}</div></span><b>${st.paid && st.paid[PER] ? 'استلم ' + money(st.paid[PER].amount) : money((st.salary || 0) - staffDed(st, PER))}</b></div></div>`;
  h += `<div class="sec"><span>القروض</span><button class="btn sm ghost" data-do="loanAdd:${id}">${ic('plus', 16)} قرض</button></div>`;
  for (const l of st.loans || []) {
    const rem = loanRem(l), pct = l.amount ? (l.amount - rem) / l.amount * 100 : 0, gift = (l.gifts || []).includes(PER);
    h += `<div class="card" style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between"><b>قرض ${money(l.amount)}</b><span>${fm(l.monthly)} كل شهر</span></div><div class="mut small">من ${perName(l.start)}${l.note ? ' · ' + esc(l.note) : ''}</div><div class="bar"><i style="width:${pct}%;background:var(--acc)"></i></div><div style="display:flex;justify-content:space-between;font-size:14px"><span>انسدد ${fm(l.amount - rem)}</span><b style="color:var(--acc)">${rem > 0 ? 'باقي ' + fm(rem) + ' · ' + Math.ceil(rem / (l.monthly || 1)) + ' شهور' : 'خلص'}</b></div>${l.paused ? '<span class="chip red">القص موقف</span>' : ''}${gift ? '<span class="chip blue">هالشهر هدية</span>' : ''}${rem > 0 ? `<div class="btns"><button class="btn sm ghost" data-do="loanGift:${id}:${l.id}">${gift ? 'شيل الهدية' : 'هالشهر هدية'}</button><button class="btn sm ghost" data-do="loanPause:${id}:${l.id}">${l.paused ? 'رجّع القص' : 'ألغِ القص'}</button></div>` : ''}<button class="btn sm red" data-do="loanDel:${id}:${l.id}">حذف القرض</button></div>`;
  }
  if (!(st.loans || []).length) h += '<div class="card empty">ما عليه قروض</div>';
  h += `<div class="sec">الأوراق والسفر</div><div class="card">${kv('البطاقة السكانية تخلص', ex('cpr'), 'cpr')}${kv('الفيزا تخلص', ex('visa'), 'visa')}${kv('الجواز يخلص', ex('passport'), 'passport')}${kv('الفحص الطبي', ex('medical'), 'medical')}${kv('آخر سفرة', st.lastTrip ? dName(st.lastTrip) : '', 'lastTrip')}${kv('السفرة الجاية', st.nextTrip ? dName(st.nextTrip) : '', 'nextTrip')}${kv('سعر التذكرة', st.ticket ? money(st.ticket) : '', 'ticket')}${kv('مدخر للسفر', st.tripSaved ? money(st.tripSaved) : '', 'tripSaved')}</div>`;
  h += `<div class="sec"><span>صور الأوراق</span><button class="btn sm ghost" data-do="stDoc:${id}">${ic('cam', 16)} صورة</button></div><div class="card thumbs">${(st.docs || []).map(dc => `<div style="display:flex;flex-direction:column;gap:3px;align-items:center"><img data-fid="${dc.f}" alt="${esc(dc.label)}" data-view="${dc.f}" style="cursor:pointer"><span class="mut small">${esc(dc.label)}</span></div>`).join('') || '<div class="mut">صور البطاقة والجواز والفيزا والعقد</div>'}</div>`;
  return h;
}

function vClaude() {
  const d = S.s.data;
  localStorage.setItem('hm-seen-' + ROLE, Date.now());
  let h = hdr('Claude', 'يشوف الأشياء المشتركة بس. يرد هني لما يشيك', 'home');
  h += '<div class="msgs" style="padding-bottom:110px">' + (d.chat.map(m => `<div class="msg ${m.from === 'claude' ? 'cl' : m.by === ME.name ? 'me' : 'other'}">${esc(m.text)}${(m.files || []).map(f => `<img data-fid="${f}" data-view="${f}" alt="صورة">`).join('')}<div class="who">${m.from === 'claude' ? 'Claude' : esc(m.by)} · ${new Date(m.t).toLocaleString('ar-BH', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div></div>`).join('') || '<div class="card empty">اكتب سؤالك أو ارفق صور، مثل: قارن بين هالفاتورتين، أو كم صرفنا على الماجلة هالشهر</div>') + '</div>';
  return h;
}
function mountComposer() {
  if (document.getElementById('composer')) return;
  const c = document.createElement('div'); c.id = 'composer'; c.className = 'composer';
  c.innerHTML = `<div class="in"><label class="iconbtn" aria-label="صورة">${ic('cam')}<input type="file" accept="image/*" multiple hidden id="cfile"></label><textarea id="ctext" placeholder="اكتب لـ Claude…" rows="1"></textarea><button class="iconbtn" style="background:var(--pri);color:#fff;border:0" id="csend" aria-label="أرسل">${ic('send')}</button></div><div id="cinfo" class="mut small" style="max-width:640px;margin:4px auto 0"></div>`;
  document.body.appendChild(c);
  $('#cfile').onchange = () => { $('#cinfo').textContent = $('#cfile').files.length ? $('#cfile').files.length + ' صور مرفقة' : ''; };
  $('#csend').onclick = async () => {
    const t = $('#ctext').value.trim(), fs = [...$('#cfile').files]; if (!t && !fs.length) return;
    $('#csend').disabled = true; $('#cinfo').textContent = 'يرسل…';
    try {
      const ids = []; for (const f of fs) ids.push(await putFile(store, S.keys.s, f));
      await act(S.s, d => d.chat.push({ id: uid(), t: Date.now(), by: ME.name, from: 'user', text: t, files: ids }));
      $('#ctext').value = ''; $('#cfile').value = ''; $('#cinfo').textContent = ''; window.scrollTo(0, 1e9);
    } catch (e) { $('#cinfo').textContent = 'ما انرسل'; }
    $('#csend').disabled = false;
  };
}

function vPrivate() {
  const p = S.p.data, owns = S.s.data.obligations.filter(o => o.kind === 'allow' && o.owner === ROLE), own = owns[0], got = owns.reduce((a, o) => a + (o.paid && o.paid[PER] ? +o.paid[PER].amount || 0 : 0), 0);
  const obl = p.obl || [], ex = p.exp.filter(e => e.per === PER).sort((a, b) => b.date.localeCompare(a.date)), sp = ex.reduce((a, e) => a + e.amount, 0);
  const op = obl.filter(o => o.paid && o.paid[PER]).reduce((a, o) => a + o.paid[PER].amount, 0), oAll = obl.reduce((a, o) => a + (+o.amount || 0), 0);
  const myC = (S.s.data.contrib || []).filter(c => c.per === PER && c.from === ROLE), cSum = myC.reduce((a, c) => a + c.amount, 0);
  let h = `<div class="card dark" style="margin-top:14px;display:flex;align-items:center;gap:12px"><div style="flex:1"><h1 style="display:flex;gap:8px;align-items:center">${esc(ME.name)} ${ic('lock', 20)}</h1><div class="mut">خاص فيك. محد غيرك يشوفه، ولا Claude من داخل التطبيق</div></div></div>`;
  h += perNav() + `<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="kpis"><div><div class="mut">مصروفي هالشهر</div><div class="big">${money(got)}</div><div class="mut small">${own ? (got ? 'وصل من ميزانية البيت' : 'ينتظر "مدفوع" في الميزانية · ' + fm(owns.reduce((a, o) => a + (+o.amount || 0), 0))) : ''}</div></div><div><div class="mut">التزاماتي + صرفت</div><div class="big" style="color:var(--acc)">${money(op + sp + cSum)}</div></div></div><div class="bar"><i style="width:${got ? Math.min(100, (op + sp + cSum) / got * 100) : 0}%;background:var(--acc)"></i></div><div style="display:flex;justify-content:space-between"><span>الباقي</span><b style="color:${got - op - sp - cSum < 0 ? 'var(--red)' : 'var(--pri)'}">${money(got - op - sp - cSum)}</b></div></div>`;
  h += `<div class="sec"><span>التزاماتي (${fm(op)} من ${fm(oAll)})</span><button class="btn sm ghost" data-do="poAdd">${ic('plus', 16)} التزام</button></div><div class="card">` + (obl.map(o => `<div class="row"><input type="checkbox" aria-label="مدفوع" data-do="poPay:${o.id}" ${o.paid && o.paid[PER] ? 'checked' : ''}><div class="f tap" data-do="poEdit:${o.id}"><span class="${o.paid && o.paid[PER] ? 'strike' : ''}">${esc(o.name)}</span><div class="mut small">${o.day ? 'يوم ' + o.day : ''}</div></div><b>${money(o.paid && o.paid[PER] ? o.paid[PER].amount : o.amount)}</b></div>`).join('') || '<div class="empty">التزاماتك الشخصية: اشتراكات، قسط، تلفونك…</div>') + '</div>';
  h += `<div class="sec"><span>مصاريفي (${fm(sp + cSum)})</span><button class="btn sm ghost" data-do="pexp">${ic('plus', 16)} صرفت</button></div><div class="card">` + myC.map(c => `<div class="row"><div class="f">${c.to === 'food' ? 'زيادة للماجلة' : esc(c.for || 'للبيت')}<div class="mut small">من مصروفي للبيت</div></div><b>${money(c.amount)}</b></div>`).join('') + (ex.map(e => `<div class="row tap" data-do="pexpEdit:${e.id}"><div class="f">${esc(e.desc)}<div class="mut small">${dName(e.date)}${e.cat ? ' · ' + esc(e.cat) : ''}</div></div><b>${money(e.amount)}</b></div>`).join('') || '<div class="empty">ما في مصاريف هالشهر</div>') + '</div>';
  const sv = p.sav || [], svT = sv.reduce((a, x) => a + (+x.amount || 0), 0);
  h += `<div class="sec"><span>مدخراتي (${fm(svT)})</span><button class="btn sm ghost" data-do="psAdd">${ic('plus', 16)} ادخار</button></div><div class="card">` + (sv.map(x => `<div class="row tap" data-do="psEdit:${x.id}"><div class="f">${esc(x.name)}<div class="mut small">${x.note ? esc(x.note) : ''}${x.date ? ' · ' + dName(x.date) : ''}</div></div><b>${money(x.amount)}</b></div>`).join('') || '<div class="empty">مدخراتك الشخصية، غير ادخار البيت: ذهب، ودائع، حساب…</div>') + '</div>';
  return h;
}
function vLog() {
  const L = S.s.data.log;
  return hdr('السجل', 'منو سوى شنو ومتى', 'home') + '<div class="card">' + (L.map(x => `<div class="row"><div class="f"><b>${esc(x.by)}</b> ${esc(x.msg)}<div class="mut small">${new Date(x.t).toLocaleString('ar-BH', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div></div></div>`).join('') || '<div class="empty">ما في شي للحين</div>') + '</div>';
}

// ---------- images
async function loadImgs() {
  for (const el of document.querySelectorAll('img[data-fid]')) {
    const f = el.dataset.fid; if (el.src) continue;
    if (!imgCache[f]) imgCache[f] = getFileURL(store, el.dataset.fk === 'k' ? S.keys.k : S.keys.s, f).catch(() => null);
    imgCache[f].then(u => { if (u) el.src = u; });
  }
}

// ---------- events
document.addEventListener('click', async e => {
  if (document.querySelector('.ov')) return;
  const t = e.target.closest('[data-tab],[data-go],[data-seg],[data-per],[data-do],[data-view]'); if (!t) return;
  if (t.dataset.tab) { V.tab = t.dataset.tab; V.sub = null; return render(); }
  if (t.dataset.view) { const u = await imgCache[t.dataset.view]; if (u) window.open(u); return; }
  if (t.dataset.go) { const g = t.dataset.go; if (['private', 'log'].includes(g) || g.startsWith('staff:') || g.startsWith('fsec:') || g === 'fhist') { V.sub = g; if (g.startsWith('fsec:') || g === 'fhist') V.tab = 'food'; } else { const [tb, sg] = g.split(':'); V.tab = tb; V.sub = null; if (sg) V.seg[tb] = sg; } return render(); }
  if (t.dataset.seg) { const [n, v] = t.dataset.seg.split(':'); V.seg[n] = v; return render(); }
  if (t.dataset.per) { PER = addMonths(PER, +t.dataset.per); V.keepScroll = true; return render(); }
  if (t.dataset.do) { const [a, ...r] = t.dataset.do.split(':'); if (t.tagName === 'INPUT' && t.type === 'checkbox') e.preventDefault(); await DO[a](...r, t); }
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset.in) return; const [w, ...k] = t.dataset.in.split(':'); const key = k.join(':');
  const s = V.cartSel[key]; if (!s) return; if (w === 'q') s.qty = t.value; else s.price = t.value;
  const bar = document.querySelector('.card.dark .mut'); if (bar) bar.textContent = 'المجموع ' + fm(Object.values(V.cartSel).reduce((a, s) => a + (parseFloat(s.price) || 0), 0)) + ' د.ب';
});
document.addEventListener('change', async e => {
  const t = e.target; if (t.dataset.blur === 'planNote') await act(S.s, d => { d.plan[PER].note = t.value; });
});

const OPT_W = [['', '—'], ['البحرين', 'البحرين'], ['السعودية', 'السعودية']];
const DO = {
  incAdd: () => form({ title: 'مدخول جديد', fields: [{ k: 'name', label: 'الاسم' }, { k: 'expected', label: 'المبلغ المتوقع', type: 'num' }, { k: 'day', label: 'يوم الاستلام', type: 'num', value: 26 }], onSave: v => act(S.s, d => d.incomes.push({ id: uid(), ...v, rec: {} }), 'زاد مدخول: ' + v.name) }),
  incEdit: id => { const x = S.s.data.incomes.find(i => i.id === id); form({ title: 'تعديل المدخول', fields: [{ k: 'name', label: 'الاسم', value: x.name }, { k: 'expected', label: 'المبلغ المتوقع', type: 'num', value: x.expected }, { k: 'day', label: 'يوم الاستلام', type: 'num', value: x.day }], onSave: v => act(S.s, d => Object.assign(d.incomes.find(i => i.id === id), v), 'عدّل مدخول: ' + v.name), onDelete: () => act(S.s, d => d.incomes = d.incomes.filter(i => i.id !== id), 'حذف مدخول: ' + x.name) }); },
  incRec: id => { const x = S.s.data.incomes.find(i => i.id === id), r = x.rec[PER]; form({ title: 'استلمت: ' + x.name, note: 'اكتب المبلغ اللي وصلك بالضبط', fields: [{ k: 'amount', label: 'المبلغ', type: 'num', value: r ? r.amount : (x.expected || '') }, { k: 'date', label: 'التاريخ', type: 'date', value: r ? r.date : today() }], onSave: v => act(S.s, d => { d.incomes.find(i => i.id === id).rec[PER] = { ...v, by: ME.name }; }, `استلم ${x.name}: ${fm(v.amount)}`), onDelete: r ? () => act(S.s, d => { delete d.incomes.find(i => i.id === id).rec[PER]; }, 'شال استلام ' + x.name) : null }); },
  oblAdd: () => oblForm(),
  ewaSet: () => { const d = S.s.data, e = d.ewa || {}; const opts = [['', '— اختر —']].concat(d.obligations.filter(o => o.kind !== 'allow').map(o => [o.id, o.name + (o.amount ? ' (' + fm(o.amount) + ')' : '')])); form({ title: 'حساب الكهرباء', note: 'الرصيد: اكتب بالموجب إذا لك عندهم، وبالسالب (مثلاً -20) إذا عليك. الاشتراك الشهري يضيف هنا كل ما تعلّم عليه مدفوع.', fields: [{ k: 'ref', label: 'الحساب / العنوان', value: e.ref || 'البيت 515' }, { k: 'open', label: 'الرصيد الحين', type: 'num', value: e.open }, { k: 'openDate', label: 'بتاريخ', type: 'date', value: e.openDate || today() }, { k: 'oblId', label: 'الاشتراك الثابت (من العقود)', type: 'select', opts, value: e.oblId || '' }], onSave: v => act(S.s, d => { d.ewa = Object.assign(d.ewa || { bills: [] }, v); }, 'حساب الكهرباء') }); },
  ewaBill: id => { const d = S.s.data, b = id && (d.ewa.bills || []).find(x => x.id === id); form({ title: b ? 'فاتورة' : 'فاتورة كهرباء', fields: [{ k: 'amount', label: 'المبلغ', type: 'num', value: b && b.amount }, { k: 'date', label: 'تاريخ الفاتورة', type: 'date', value: (b && b.date) || today() }, { k: 'note', label: 'عن شهر / ملاحظة', value: b && b.note }], onSave: v => act(S.s, d => { d.ewa.bills = d.ewa.bills || []; if (b) Object.assign(d.ewa.bills.find(x => x.id === id), v); else d.ewa.bills.push({ id: uid(), ...v }); }, 'فاتورة كهرباء ' + fm(v.amount)), onDelete: b ? () => act(S.s, d => d.ewa.bills = d.ewa.bills.filter(x => x.id !== id), 'حذف فاتورة كهرباء') : null }); },
  oblEdit: id => oblForm(S.s.data.obligations.find(x => x.id === id)),
  pay: async (kind, id) => {
    const P = PER;
    if (kind === 'o') { const o = S.s.data.obligations.find(x => x.id === id), on = !(o.paid && o.paid[P]);
      if (on && o.variable) return form({ title: 'دفعت ' + o.name, note: 'هالفاتورة تتغير، اكتب المبلغ اللي دفعته', fields: [{ k: 'amount', label: 'المبلغ', type: 'num', value: o.amount || '' }], onSave: v => act(S.s, d => { const x = d.obligations.find(y => y.id === id); x.paid = x.paid || {}; x.paid[P] = { amount: v.amount, date: today(), by: ME.name }; }, `دفع ${o.name}: ${fm(v.amount)}`) }); await act(S.s, d => { const x = d.obligations.find(y => y.id === id); x.paid = x.paid || {}; if (on) x.paid[P] = { amount: x.amount, date: today(), by: ME.name }; else delete x.paid[P]; }, (on ? 'دفع ' : 'شال دفع ') + o.name); }
    else if (kind === 'st') { const st = S.s.data.staff.find(x => x.id === id), on = !(st.paid && st.paid[P]); await act(S.s, d => { const x = d.staff.find(y => y.id === id); x.paid = x.paid || {}; if (on) { const ded = staffDed(x, P); x.paid[P] = { amount: (x.salary || 0) - ded, ded, date: today() }; let left = ded; for (const l of x.loans || []) { if (left <= 0) break; const rem = loanRem(l); if (rem <= 0 || l.paused || (l.gifts || []).includes(P) || P < l.start) continue; const take = Math.min(l.monthly, rem, left); l.pay = l.pay || {}; l.pay[P] = take; left -= take; } } else { delete x.paid[P]; for (const l of x.loans || []) if (l.pay) delete l.pay[P]; } }, (on ? 'دفع معاش ' : 'شال دفع معاش ') + st.name); }
    else if (kind === 'g') { const g = S.s.data.goals.find(x => x.id === id), on = !(g.put && g.put[P]), m = goalMonthly(g, P); await act(S.s, d => { const x = d.goals.find(y => y.id === id); x.put = x.put || {}; if (on) { x.put[P] = m; x.saved = (x.saved || 0) + m; } else { x.saved = (x.saved || 0) - (x.put[P] || 0); delete x.put[P]; } }, (on ? 'حط في الادخار: ' : 'شال من الادخار: ') + g.name); }
  },
  planNew: () => act(S.s, d => { d.plan[PER] = { lines: ['الالتزامات الأساسية (خدم، مدارس، أقساط)', 'الالتزامات السنوية (ادخار شهري)', 'الماجلة', 'المناسبات', 'الادخار (طوارئ وأهداف)', 'سداد الديون', 'مصروف خليفة الشخصي', 'مصروف منى الشخصي'].map(n => ({ name: n, amount: 0 })), note: '' }; }, 'بدأ توزيع ' + perName(PER)),
  planCopy: () => { const prev = S.s.data.plan[addMonths(PER, -1)]; if (!prev) return toast('ما في توزيع للشهر اللي طاف'); return act(S.s, d => { d.plan[PER] = { lines: prev.lines.map(x => ({ ...x })), note: '' }; }, 'نسخ توزيع ' + perName(PER)); },
  planLine: () => form({ title: 'بند جديد', fields: [{ k: 'name', label: 'البند' }, { k: 'amount', label: 'المبلغ', type: 'num' }, { k: 'note', label: 'ملاحظة' }], onSave: v => act(S.s, d => { d.plan[PER] = d.plan[PER] || { lines: [], note: '' }; d.plan[PER].lines.push(v); }, 'زاد بند في التوزيع: ' + v.name) }),
  planEdit: i => { const x = S.s.data.plan[PER].lines[i]; form({ title: x.name, fields: [{ k: 'name', label: 'البند', value: x.name }, { k: 'amount', label: 'المبلغ', type: 'num', value: x.amount }, { k: 'note', label: 'ملاحظة', value: x.note }, { k: 'pos', label: 'الترتيب', type: 'num', value: +i + 1 }], onSave: v => act(S.s, d => { const L = d.plan[PER].lines; L.splice(i, 1); L.splice(Math.max(0, Math.min(L.length, v.pos - 1)), 0, { name: v.name, amount: v.amount, note: v.note }); }, `عدّل التوزيع: ${v.name} ${fm(v.amount)}`), onDelete: () => act(S.s, d => d.plan[PER].lines.splice(i, 1), 'شال بند: ' + x.name) }); },
  savBal: () => { const s = S.s.data.settings; form({ title: 'رصيد حساب الادخار', fields: [{ k: 'savingsBalance', label: 'الرصيد', type: 'num', value: s.savingsBalance }, { k: 'savingsDate', label: 'بتاريخ', type: 'date', value: s.savingsDate || today() }], onSave: v => act(S.s, d => Object.assign(d.settings, v), 'حدّث رصيد الادخار: ' + fm(v.savingsBalance)) }); },
  goalAdd: () => form({ title: 'هدف جديد', fields: [{ k: 'name', label: 'الاسم', ph: 'مثلاً تأمين سيارة زوجتي' }, { k: 'kind', label: 'النوع', type: 'select', opts: [['yearly', 'التزام سنوي (ندخر له كل شهر)'], ['emergency', 'طوارئ'], ['goal', 'هدف (سفر، غرض…)'], ['kids', 'العيال (المستقبل)'], ['debt', 'دين نسدده']], value: 'yearly' }, { k: 'target', label: 'المبلغ المطلوب', type: 'num' }, { k: 'due', label: 'الموعد', type: 'month' }, { k: 'saved', label: 'المدخر للحين', type: 'num' }], onSave: v => act(S.s, d => d.goals.push({ id: uid(), ...v }), 'زاد هدف: ' + v.name) }),
  goalEdit: id => { const g = S.s.data.goals.find(x => x.id === id); form({ title: g.name, fields: [{ k: 'name', label: 'الاسم', value: g.name }, { k: 'kind', label: 'النوع', type: 'select', opts: [['yearly', 'التزام سنوي'], ['emergency', 'طوارئ'], ['goal', 'هدف'], ['kids', 'العيال'], ['debt', 'دين']], value: g.kind }, { k: 'target', label: 'المبلغ المطلوب', type: 'num', value: g.target }, { k: 'due', label: 'الموعد', type: 'month', value: g.due }, { k: 'saved', label: 'المدخر', type: 'num', value: g.saved }], onSave: v => act(S.s, d => Object.assign(d.goals.find(x => x.id === id), v), 'عدّل هدف: ' + v.name), onDelete: () => act(S.s, d => d.goals = d.goals.filter(x => x.id !== id), 'حذف هدف: ' + g.name) }); },
  goalPut: id => { const g = S.s.data.goals.find(x => x.id === id); form({ title: g.name, fields: [{ k: 'a', label: g.kind === 'debt' ? 'كم سددت؟' : 'كم حطيت؟', type: 'num', value: Math.round(goalMonthly(g, PER) * 1000) / 1000 || '' }], onSave: v => act(S.s, d => { const x = d.goals.find(y => y.id === id); x.saved = (x.saved || 0) + v.a; }, `${g.kind === 'debt' ? 'سدد' : 'حط'} ${fm(v.a)} في ${g.name}`) }); },
  goalUse: id => { const g = S.s.data.goals.find(x => x.id === id); form({ title: 'دفعت ' + g.name, note: 'المدخر ينصفر والموعد يروح للسنة الجاية', fields: [{ k: 'a', label: 'المبلغ اللي دفعته', type: 'num', value: g.target }], onSave: v => act(S.s, d => { const x = d.goals.find(y => y.id === id); x.saved = Math.max(0, (x.saved || 0) - v.a); x.target = v.a; if (x.due) x.due = addMonths(x.due, 12); x.put = {}; }, `دفع ${g.name}: ${fm(v.a)}`) }); },
  sel: (L, id) => { const key = L + ':' + id; if (V.cartSel[key]) delete V.cartSel[key]; else { const it = reqList(L).find(x => x.key === key); V.cartSel[key] = { qty: it && it.qty ? it.qty : '', price: '' }; } V.keepScroll = true; render(); },
  extraAdd: L => form({ title: 'زيد غرض', fields: [{ k: 'name', label: 'الغرض' }, { k: 'qty', label: 'الكمية', type: 'num' }, { k: 'unit', label: 'بالعدد أو بالكيلو؟', type: 'select', opts: [['pcs', 'بالعدد'], ['kg', 'بالكيلو']], value: 'pcs' }], onSave: v => act(S.k, k => { const x = k.lists[L]; x.req['x' + uid()] = { name: v.name, ar: v.name, qty: v.qty, unit: v.unit, sec: L }; if (x.state !== 'sent') { x.state = 'sent'; x.at = Date.now(); } }) }),
  shopDone: L => {
    const sel = V.cartSel, keys = Object.keys(sel).filter(k => k.startsWith(L + ':')), its = reqList(L).filter(x => keys.includes(x.key));
    const tot = keys.reduce((a, k) => a + (parseFloat(sel[k].price) || 0), 0);
    form({ title: 'المجموع ' + fm(tot) + ' د.ب', note: its.map(x => `${esc(x.ar)}: ${fm(sel[x.key].price)}`).join(' · '), saveLabel: 'دفعت، سجّل', fields: [{ k: 'total', label: 'المبلغ اللي دفعته', type: 'num', value: Math.round(tot * 1000) / 1000, hint: 'إذا الفاتورة فيها أكثر، الفرق ينحسب "أغراض ثانية"' }, { k: 'shop', label: 'المحل', type: 'list', opts: shopOpts(L), ph: 'اختار أو اكتب' }, { k: 'date', label: 'التاريخ', type: 'date', value: today() }, { k: 'files', label: 'صورة الفاتورة (اختياري)', type: 'photos' }],
      onSave: async v => {
        const inv = []; if (v.files) for (const f of v.files) inv.push(await putFile(store, S.keys.s, f));
        const paidT = v.total || tot, shop = v.shop || 'محل';
        const p = { id: uid(), t: Date.now(), date: v.date, per: perOf(v.date), shop, sec: L, by: ME.name, total: paidT, inv, items: its.map(x => ({ id: x.id, name: x.ar, qty: parseFloat(sel[x.key].qty) || 0, unit: x.unit, price: parseFloat(sel[x.key].price) || 0 })) };
        if (Math.abs(paidT - tot) > 0.0005) p.items.push({ id: 'diff', name: paidT > tot ? 'أغراض ثانية في الفاتورة' : 'خصم', qty: 0, unit: '', price: Math.round((paidT - tot) * 1000) / 1000 });
        await act(S.s, d => { d.food.purchases.push(p); for (const i of p.items) if (i.id !== 'diff') d.food.prices[i.id] = { price: i.price, qty: i.qty, unit: i.unit, shop, date: v.date }; }, `اشترى من ${shop}: ${fm(paidT)} د.ب`);
        await act(S.k, k => { const x = k.lists[L]; for (const i of p.items) { const r = x.req[i.id]; if (!r) continue; histNote(k, L, i.id, r, 'bought', i.qty || r.qty, p.id); delete x.req[i.id]; } if (!Object.keys(x.req).length) { x.state = 'done'; x.doneAt = Date.now(); } });
        for (const k of keys) delete V.cartSel[k];
      } });
  },
  noBuy: (L, id) => act(S.k, k => { const x = k.lists[L], r = x.req[id]; if (!r) return; histNote(k, L, id, r, 'no', r.qty); delete x.req[id]; if (!Object.keys(x.req).length) { x.state = 'done'; x.doneAt = Date.now(); } }).then(() => { V.keepScroll = true; render(); }),
  secDone: L => form({ title: 'خلصت ' + SECTIONS.find(s => s[0] === L)[1] + '؟', note: 'اللي ما انشرى يتعلّم "ما انشرى"، والخدم يشوفون إنه خلص، ويقدرون يبدون قائمة جديدة', saveLabel: 'إيه خلصت', fields: [], onSave: async () => { await act(S.k, k => { const x = k.lists[L]; for (const [id, r] of Object.entries(x.req)) histNote(k, L, id, r, 'no', r.qty); x.req = {}; x.state = 'done'; x.doneAt = Date.now(); }); await logOnly('سكّر ' + SECTIONS.find(s => s[0] === L)[1]); for (const k of Object.keys(V.cartSel)) if (k.startsWith(L + ':')) delete V.cartSel[k]; } }),
  itemAdd: () => itemForm(),
  itemEdit: id => itemForm(S.k.data.catalog.find(c => c.id === id)),
  foodBudget: () => form({ title: 'ميزانية الماجلة الشهرية', fields: [{ k: 'foodBudget', label: 'المبلغ', type: 'num', value: S.s.data.settings.foodBudget }], onSave: v => act(S.s, d => d.settings.foodBudget = v.foodBudget, 'حط ميزانية الماجلة: ' + fm(v.foodBudget)) }),
  buyOpen: id => { V.openBuy = V.openBuy === id ? null : id; V.keepScroll = true; render(); },
  staffAdd: () => form({ title: 'إضافة', fields: [{ k: 'name', label: 'الاسم' }, { k: 'role', label: 'الشغل', ph: 'خدامة، سايق' }, { k: 'salary', label: 'المعاش', type: 'num' }], onSave: v => act(S.s, d => d.staff.push({ id: uid(), ...v, loans: [], paid: {}, docs: [] }), 'زاد: ' + v.name) }),
  stEdit: id => { const st = S.s.data.staff.find(x => x.id === id); form({ title: 'تعديل ' + st.name, fields: [{ k: 'name', label: 'الاسم', value: st.name }, { k: 'role', label: 'الشغل', value: st.role }, { k: 'salary', label: 'المعاش', type: 'num', value: st.salary }, { k: 'since', label: 'من متى عندنا', type: 'date', value: st.since }, { k: 'notes', label: 'ملاحظات', type: 'textarea', value: st.notes }], onSave: v => act(S.s, d => { const x = d.staff.find(y => y.id === id); if (+v.salary !== +(x.salary || 0)) (x.salHist = x.salHist || []).push({ date: today(), from: x.salary || 0, to: v.salary }); Object.assign(x, v); }, 'عدّل ملف ' + v.name), onDelete: () => { V.sub = null; return act(S.s, d => d.staff = d.staff.filter(x => x.id !== id), 'حذف ' + st.name); } }); },
  stF: (id, f) => { const st = S.s.data.staff.find(x => x.id === id); const isNum = ['salary', 'ticket', 'tripSaved'].includes(f); const lab = { salary: 'المعاش', cpr: 'البطاقة السكانية تخلص', visa: 'الفيزا تخلص', passport: 'الجواز يخلص', medical: 'موعد الفحص الطبي', lastTrip: 'آخر سفرة', nextTrip: 'السفرة الجاية', ticket: 'سعر التذكرة', tripSaved: 'مدخر للسفر' }[f]; form({ title: lab, fields: [{ k: 'v', label: lab, type: isNum ? 'num' : 'date', value: st[f] }], onSave: v => act(S.s, d => { const x = d.staff.find(y => y.id === id); if (f === 'salary' && +v.v !== +(x.salary || 0)) (x.salHist = x.salHist || []).push({ date: today(), from: x.salary || 0, to: v.v }); x[f] = v.v; }, `${st.name}: ${lab}`) }); },
  stDoc: id => form({ title: 'صورة ورقة', fields: [{ k: 'label', label: 'شنو الورقة', type: 'select', opts: [['البطاقة السكانية', 'البطاقة السكانية'], ['الجواز', 'الجواز'], ['الفيزا', 'الفيزا'], ['الفحص الطبي', 'الفحص الطبي'], ['العقد', 'العقد'], ['ثاني', 'ثاني']] }, { k: 'files', label: 'الصورة', type: 'photos' }], onSave: async v => { const ids = []; for (const f of v.files) ids.push(await putFile(store, S.keys.s, f)); await act(S.s, d => { const st = d.staff.find(x => x.id === id); st.docs = (st.docs || []).concat(ids.map(f => ({ f, label: v.label }))); }, 'رفع ' + v.label); } }),
  loanAdd: id => { const st = S.s.data.staff.find(x => x.id === id); form({ title: 'قرض جديد', note: 'اكتب القسط الشهري، أو نسبة القص من المعاش، أو عدد الشهور', fields: [{ k: 'amount', label: 'مبلغ القرض', type: 'num' }, { k: 'monthly', label: 'القسط الشهري', type: 'num' }, { k: 'pct', label: 'أو نسبة القص من المعاش ٪', type: 'num' }, { k: 'months', label: 'أو عدد الشهور', type: 'num' }, { k: 'start', label: 'يبدأ القص من', type: 'month', value: PER }, { k: 'note', label: 'ملاحظة' }], onSave: v => { const m = v.monthly || (v.pct ? (st.salary || 0) * v.pct / 100 : 0) || (v.months ? v.amount / v.months : 0); if (!v.amount || !m) { toast('اكتب المبلغ والقسط'); throw 0; } return act(S.s, d => d.staff.find(x => x.id === id).loans.push({ id: uid(), amount: v.amount, monthly: Math.round(m * 1000) / 1000, start: v.start || PER, note: v.note, pay: {}, gifts: [] }), `أعطى ${st.name} قرض ${fm(v.amount)}`); } }); },
  loanGift: (id, lid) => act(S.s, d => { const l = d.staff.find(x => x.id === id).loans.find(y => y.id === lid); l.gifts = l.gifts || []; if (l.gifts.includes(PER)) l.gifts = l.gifts.filter(g => g !== PER); else l.gifts.push(PER); }, 'هدية شهر ' + perName(PER)),
  loanPause: (id, lid) => act(S.s, d => { const l = d.staff.find(x => x.id === id).loans.find(y => y.id === lid); l.paused = !l.paused; }, 'غيّر قص القرض'),
  loanDel: (id, lid, btn) => { if (!confirmDel(btn)) return; return act(S.s, d => { const st = d.staff.find(x => x.id === id); st.loans = st.loans.filter(y => y.id !== lid); }, 'حذف قرض'); },
  mAdd: () => mForm(),
  mEdit: id => mForm(S.s.data.maint.find(x => x.id === id)),
  mDone: id => DO.mMenu(id),
  mMenu: id => { const m = S.s.data.maint.find(x => x.id === id);
    if (m.broken) return form({ title: 'تصلح: ' + m.name, note: 'العطل: ' + esc(m.broken.note || ''), fields: [{ k: 'date', label: 'التاريخ', type: 'date', value: today() }, { k: 'cost', label: 'التكلفة', type: 'num' }, { k: 'note', label: 'منو صلحه / ملاحظة' }], onSave: v => act(S.s, d => { const x = d.maint.find(y => y.id === id); x.hist = (x.hist || []).concat([{ type: 'تصليح', ...v, fault: x.broken.note }]); x.last = v.date; delete x.broken; }, `تصلح ${m.name}${v.cost ? ': ' + fm(v.cost) : ''}`) });
    form({ title: m.name, note: (m.hist || []).slice(-4).reverse().map(x => `${dName(x.date)}: ${esc(x.type || '')}${x.cost ? ' ' + fm(x.cost) : ''}`).join(' · '), fields: [{ k: 'type', label: 'شنو صار', type: 'list', opts: ['سيرفيس', 'تنظيف', 'تصليح', 'تغيير قطعة', 'عطل'], value: 'سيرفيس', hint: 'اختار "عطل" إذا خرب، ويصير أحمر لين يتصلح' }, { k: 'note', label: 'التفاصيل (شنو العطل، الشركة…)' }, { k: 'where', label: 'وين (للعطل)', value: m.where }, { k: 'date', label: 'التاريخ', type: 'date', value: today() }, { k: 'cost', label: 'التكلفة', type: 'num' }],
      onSave: v => act(S.s, d => { const x = d.maint.find(y => y.id === id); if (v.type === 'عطل') { x.broken = { note: v.note, where: v.where, date: v.date }; return; } delete v.where; x.last = v.date; x.hist = (x.hist || []).concat([v]); if (+x.every) x.next = addMonths(v.date.slice(0, 7), +x.every) + v.date.slice(7); }, v.type === 'عطل' ? `عطل: ${m.name}` : `${v.type} ${m.name}${v.cost ? ': ' + fm(v.cost) : ''}`) }); },
  iAdd: () => form({ title: 'عطل جديد', fields: [{ k: 'name', label: 'شنو الخربان', ph: 'مثلاً مكيف الصالة' }, { k: 'note', label: 'ملاحظة', type: 'textarea', ph: 'مثلاً الفني بيجي باكر' }, { k: 'date', label: 'من متى', type: 'date', value: today() }], onSave: v => act(S.s, d => { d.issues = d.issues || []; d.issues.push({ id: uid(), ...v }); }, 'عطل: ' + v.name) }),
  iEdit: id => { const x = S.s.data.issues.find(y => y.id === id); form({ title: x.name, fields: [{ k: 'name', label: 'شنو الخربان', value: x.name }, { k: 'note', label: 'ملاحظة', type: 'textarea', value: x.note }, { k: 'date', label: 'من متى', type: 'date', value: x.date }, { k: 'fixed', label: 'تصلح', type: 'check', value: x.fixed }], onSave: v => act(S.s, d => { const y = d.issues.find(z => z.id === id); if (v.fixed && !y.fixed) v.fixedOn = today(); Object.assign(y, v); }, (v.fixed ? 'تصلح: ' : 'عدّل عطل: ') + v.name), onDelete: () => act(S.s, d => d.issues = d.issues.filter(z => z.id !== id), 'شال عطل: ' + x.name) }); },
  wAdd: () => wForm(),
  wEdit: id => wForm(S.s.data.warr.find(x => x.id === id)),
  early: () => { const cur = startOf(addMonths(PER, 1)), base = cur.slice(0, 8); form({ title: 'بداية الشهر الجاي', note: 'الأصل يوم 26. إذا الراتب نزل قبل (جمعة أو سبت)، اختار اليوم اللي نزل فيه', fields: [{ k: 'day', label: 'اليوم', type: 'select', opts: [['24', '24'], ['25', '25'], ['26', '26 (الأصل)']], value: String(+cur.slice(8)) }], onSave: v => act(S.s, d => { d.settings.starts = d.settings.starts || {}; const key = addMonths(PER, 1); if (v.day === '26') delete d.settings.starts[key]; else d.settings.starts[key] = base + v.day.padStart(2, '0'); }, `بداية ${perName(addMonths(PER, 1))}: يوم ${v.day}`).then(() => { PER = perOf(today()); }) }); },
  fbSet: () => form({ title: 'ميزانية الماجلة', fields: [{ k: 'amount', label: 'ميزانية ' + perName(PER), type: 'num', value: fbBase(PER) }, { k: 'all', label: 'خلها نفس المبلغ كل شهر', type: 'check', value: true }], onSave: v => act(S.s, d => { if (v.all) { d.settings.foodBudget = v.amount; if (d.fbp) delete d.fbp[PER]; } else { d.fbp = d.fbp || {}; d.fbp[PER] = v.amount; } }, 'ميزانية الماجلة: ' + fm(v.amount)) }),
  topup: () => form({ title: 'زيادة على الميزانية', note: 'الزيادة تطلع للكل. إذا من مصروفك، تنخصم من الباقي عندك', fields: [{ k: 'amount', label: 'المبلغ', type: 'num' }, { k: 'to', label: 'حق', type: 'select', opts: [['food', 'الماجلة'], ['house', 'شي للبيت']], value: 'food' }, { k: 'for', label: 'شنو (إذا للبيت)', ph: 'مثلاً ماكينة الماي' }, { k: 'from', label: 'من وين', type: 'select', opts: [['house', 'من ميزانية البيت'], [ROLE, 'من مصروفي'], [ROLE === 'a' ? 'b' : 'a', ROLE === 'a' ? 'من مصروف منى' : 'من مصروف خليفة']], value: 'house' }, { k: 'note', label: 'ملاحظة' }], onSave: v => act(S.s, d => { d.contrib = d.contrib || []; d.contrib.push({ id: uid(), per: PER, t: Date.now(), by: ME.name, ...v }); }, `زيادة ${fm(v.amount)} ${v.to === 'food' ? 'للماجلة' : 'حق ' + (v.for || 'البيت')}`) }),
  savSet: () => form({ title: 'ادخار الشهر', fields: [{ k: 'amount', label: 'المبلغ', type: 'num', value: (S.s.data.savp || {})[PER] != null ? S.s.data.savp[PER] : (S.s.data.settings.savingsMonthly || 0) }, { k: 'all', label: 'نفس المبلغ كل شهر', type: 'check', value: true }], onSave: v => act(S.s, d => { if (v.all) { d.settings.savingsMonthly = v.amount; if (d.savp) delete d.savp[PER]; } else { d.savp = d.savp || {}; d.savp[PER] = v.amount; } }, 'ادخار الشهر: ' + fm(v.amount)) }),
  savDo: () => act(S.s, d => { d.savDone = d.savDone || {}; const amt = (d.savp || {})[PER] != null ? d.savp[PER] : (d.settings.savingsMonthly || 0); if (d.savDone[PER]) { d.settings.savingsBalance = (d.settings.savingsBalance || 0) - d.savDone[PER]; delete d.savDone[PER]; } else { d.savDone[PER] = amt; d.settings.savingsBalance = (d.settings.savingsBalance || 0) + amt; } }, 'ادخار ' + perName(PER)),
  settle: to => { const d0 = S.s.data, lines = periodLines(PER); const p = d0.plan[PER] || { lines: [] }; const used = lines.reduce((a, x) => a + (+x.amount || 0), 0) + fbBase(PER) + contribs(PER).filter(c => c.from === 'house').reduce((a, c) => a + c.amount, 0) + ((d0.savp || {})[PER] != null ? d0.savp[PER] : (d0.settings.savingsMonthly || 0)) + p.lines.reduce((a, x) => a + (+x.amount || 0), 0); const left = incTotal(PER) - used; if (left <= 0) return; return act(S.s, d => { d.settle = d.settle || {}; d.settle[PER] = { to, amount: left }; if (to === 'save') d.settings.savingsBalance = (d.settings.savingsBalance || 0) + left; else { d.carry = d.carry || {}; d.carry[addMonths(PER, 1)] = left; } }, `باقي ${perName(PER)} ${fm(left)} ${to === 'save' ? 'للادخار' : 'للشهر الجاي'}`); },
  hsec: L => { V.hsec = L; render(); },
  psAdd: () => psForm(),
  psEdit: id => psForm(S.p.data.sav.find(x => x.id === id)),
  poAdd: () => poForm(),
  poEdit: id => poForm(S.p.data.obl.find(x => x.id === id)),
  poPay: id => { const o = S.p.data.obl.find(x => x.id === id), on = !(o.paid && o.paid[PER]); if (!on) return act(S.p, p => { delete p.obl.find(x => x.id === id).paid[PER]; }); form({ title: 'دفعت ' + o.name, fields: [{ k: 'amount', label: 'المبلغ', type: 'num', value: o.amount }], onSave: v => act(S.p, p => { const x = p.obl.find(y => y.id === id); x.paid = x.paid || {}; x.paid[PER] = { amount: v.amount, date: today() }; }) }); },
  allow: () => form({ title: 'معاشي الشهري', fields: [{ k: 'allowance', label: 'المبلغ', type: 'num', value: S.p.data.allowance }], onSave: v => act(S.p, p => p.allowance = v.allowance) }),
  pexp: () => form({ title: 'مصروف', fields: [{ k: 'desc', label: 'على شنو' }, { k: 'amount', label: 'المبلغ', type: 'num' }, { k: 'cat', label: 'النوع', type: 'select', opts: [['', '—'], ['أكل برا', 'أكل برا'], ['بنزين', 'بنزين'], ['ملابس', 'ملابس'], ['اشتراكات', 'اشتراكات'], ['هدايا', 'هدايا'], ['ثاني', 'ثاني']] }, { k: 'date', label: 'التاريخ', type: 'date', value: today() }], onSave: v => act(S.p, p => p.exp.push({ id: uid(), ...v, per: perOf(v.date) })) }),
  pexpEdit: id => { const e = S.p.data.exp.find(x => x.id === id); form({ title: 'مصروف', fields: [{ k: 'desc', label: 'على شنو', value: e.desc }, { k: 'amount', label: 'المبلغ', type: 'num', value: e.amount }, { k: 'cat', label: 'النوع', value: e.cat }, { k: 'date', label: 'التاريخ', type: 'date', value: e.date }], onSave: v => act(S.p, p => Object.assign(p.exp.find(x => x.id === id), v, { per: perOf(v.date) })), onDelete: () => act(S.p, p => p.exp = p.exp.filter(x => x.id !== id)) }); },
};
// ---------- electricity account (+ subscription payments, − bills)
function ewaLedger(d) {
  const e = d.ewa; if (!e) return [];
  const L = [{ date: e.openDate || '', amount: +e.open || 0, t: 'الرصيد لما بدينا' }];
  const o = e.oblId && d.obligations.find(x => x.id === e.oblId);
  if (o) for (const [per, p] of Object.entries(o.paid || {})) if (p && (!e.openDate || (p.date || '') >= e.openDate)) L.push({ date: p.date || '', amount: +p.amount || 0, t: 'اشتراك ' + perName(per) });
  for (const b of e.bills || []) L.push({ id: b.id, date: b.date || '', amount: -(+b.amount || 0), t: 'فاتورة' + (b.note ? ' ' + b.note : ''), bill: 1 });
  return L.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}
const ewaBal = d => Math.round(ewaLedger(d).reduce((a, x) => a + x.amount, 0) * 1000) / 1000;
function ewaCard(d) {
  const e = d.ewa;
  if (!e) return `<div class="sec">حساب الكهرباء</div><div class="card"><div class="empty">الاشتراك الثابت يزيد الرصيد، والفواتير تنقص منه.</div><button class="btn w" data-do="ewaSet">جهّز الحساب</button></div>`;
  if (e.open == null || e.open === '') return `<div class="sec">حساب الكهرباء${e.ref ? ' · ' + esc(e.ref) : ''}</div><div class="card"><div class="empty">باقي تكتب الرصيد الحين عشان يبدأ الحساب.</div><button class="btn w" data-do="ewaSet">اكتب الرصيد</button></div>`;
  const b = ewaBal(d), L = ewaLedger(d).slice(-8).reverse();
  return `<div class="sec"><span>حساب الكهرباء${e.ref ? ' · ' + esc(e.ref) : ''}</span><button class="btn sm ghost" data-do="ewaSet">تعديل</button></div><div class="card"><div class="row"><div class="f"><b>الرصيد</b><div class="mut small">${b >= 0 ? 'لنا عندهم' : 'علينا لهم'}</div></div><b dir="ltr" style="font-size:22px;color:${b >= 0 ? 'var(--ok, #2E8B57)' : 'var(--red)'}">${b >= 0 ? '+' : '−'}${fm(Math.abs(b))}</b></div>` +
    L.map(x => `<div class="row ${x.bill ? 'tap' : ''}" ${x.bill ? `data-do="ewaBill:${x.id}"` : ''}><div class="f">${esc(x.t)}<div class="mut small">${x.date ? dName(x.date) : ''}</div></div><b dir="ltr" style="color:${x.amount >= 0 ? 'var(--ok, #2E8B57)' : 'var(--red)'}">${x.amount >= 0 ? '+' : '−'}${fm(Math.abs(x.amount))}</b></div>`).join('') +
    `<button class="btn ghost w" data-do="ewaBill">${ic('plus', 18)} فاتورة</button></div>`;
}
function oblForm(o) {
  form({ title: o ? o.name : 'عقد أو فاتورة', note: o && o.kind === 'allow' ? 'هذا المصروف الشخصي. المبلغ يشوفه الكل، والصرف منه خاص' : 'يطلع في الميزانية كل شهر وتعلّم عليه مدفوع', fields: [{ k: 'name', label: 'الاسم', value: o && o.name, ph: 'مثلاً الإنترنت، الزراعي، الكهرباء' }, { k: 'amount', label: 'المبلغ', type: 'num', value: o && o.amount }, { k: 'variable', label: 'المبلغ يتغير كل شهر (مثل الكهرباء)', type: 'check', value: o && o.variable }, { k: 'freq', label: 'يتكرر؟', type: 'select', opts: [['monthly', 'كل شهر'], ['once', 'مرة وحدة']], value: (o && o.freq) || 'monthly' }, { k: 'day', label: 'يوم الدفع', type: 'num', value: o && o.day }, { k: 'end', label: 'العقد يخلص (للتجديد، اختياري)', type: 'date', value: o && o.end }, { k: 'per', label: 'الشهر (للمرة الوحدة)', type: 'month', value: (o && o.per) || PER }, { k: 'from', label: 'يبدأ من شهر (اختياري)', type: 'month', value: o && o.from }, { k: 'to', label: 'لين شهر (اختياري)', type: 'month', value: o && o.to }],
    onSave: v => act(S.s, d => { if (o) Object.assign(d.obligations.find(x => x.id === o.id), v); else d.obligations.push({ id: uid(), ...v, paid: {} }); }, (o ? 'عدّل: ' : 'زاد: ') + v.name),
    onDelete: o && o.kind !== 'allow' ? () => act(S.s, d => d.obligations = d.obligations.filter(x => x.id !== o.id), 'حذف: ' + o.name) : null });
}
function mForm(m) {
  form({ title: m ? m.name : 'غرض للصيانة', note: m && m.hist && m.hist.length ? 'السجل: ' + m.hist.slice().reverse().map(x => `${dName(x.date)} ${esc(x.type || '')}${x.cost ? ' ' + fm(x.cost) : ''}`).join(' · ') : '', fields: [{ k: 'name', label: 'الاسم', value: m && m.name, ph: 'مثلاً مكيف غرفة النوم' }, { k: 'where', label: 'وين', value: m && m.where, ph: 'مثلاً الدور الثاني' }, { k: 'next', label: 'الموعد الجاي (اختياري)', type: 'date', value: m && m.next }, { k: 'remind', label: 'ذكرني قبل كم يوم', type: 'num', value: (m && m.remind) || 30 }, { k: 'every', label: 'كل كم شهر (اختياري)', type: 'num', value: m && m.every }, { k: 'contract', label: 'عقد صيانة مع (اختياري)', value: m && m.contract }, { k: 'contractEnd', label: 'العقد لين', type: 'date', value: m && m.contractEnd }, { k: 'notes', label: 'ملاحظات', value: m && m.notes }],
    onSave: v => act(S.s, d => { if (m) Object.assign(d.maint.find(x => x.id === m.id), v); else d.maint.push({ id: uid(), ...v, hist: [] }); }, (m ? 'عدّل صيانة: ' : 'زاد صيانة: ') + v.name),
    onDelete: m ? () => act(S.s, d => d.maint = d.maint.filter(x => x.id !== m.id), 'حذف صيانة: ' + m.name) : null });
}
function wForm(w) {
  form({ title: w ? w.name : 'ضمان جديد', note: w && w.photos && w.photos.length ? `<div class="thumbs">${w.photos.map(f => `<img data-fid="${f}" data-view="${f}" alt="الفاتورة" style="cursor:pointer">`).join('')}</div>` : '', fields: [{ k: 'name', label: 'الغرض', value: w && w.name, ph: 'مثلاً ثلاجة سامسونج' }, { k: 'shop', label: 'من وين', value: w && w.shop }, { k: 'bought', label: 'تاريخ الشراء', type: 'date', value: w && w.bought }, { k: 'until', label: 'الضمان لين', type: 'date', value: w && w.until }, { k: 'note', label: 'ملاحظة (رقم الوكيل…)', value: w && w.note }, { k: 'files', label: 'صورة الفاتورة أو الضمان', type: 'photos' }],
    onSave: async v => { const ids = []; if (v.files) for (const f of v.files) ids.push(await putFile(store, S.keys.s, f)); delete v.files; await act(S.s, d => { d.warr = d.warr || []; if (w) { const x = d.warr.find(y => y.id === w.id); Object.assign(x, v); x.photos = (x.photos || []).concat(ids); } else d.warr.push({ id: uid(), ...v, photos: ids }); }, (w ? 'عدّل ضمان: ' : 'زاد ضمان: ') + v.name); },
    onDelete: w ? () => act(S.s, d => d.warr = d.warr.filter(x => x.id !== w.id), 'حذف ضمان: ' + w.name) : null });
  loadImgs();
}
function psForm(x) {
  form({ title: x ? x.name : 'ادخار شخصي', fields: [{ k: 'name', label: 'الاسم', value: x && x.name, ph: 'مثلاً ذهب، وديعة' }, { k: 'amount', label: 'المبلغ الحين', type: 'num', value: x && x.amount }, { k: 'note', label: 'ملاحظة', value: x && x.note }, { k: 'date', label: 'آخر تحديث', type: 'date', value: today() }],
    onSave: v => act(S.p, p => { p.sav = p.sav || []; if (x) Object.assign(p.sav.find(y => y.id === x.id), v); else p.sav.push({ id: uid(), ...v }); }),
    onDelete: x ? () => act(S.p, p => p.sav = p.sav.filter(y => y.id !== x.id)) : null });
}
function poForm(o) {
  form({ title: o ? o.name : 'التزام شخصي', fields: [{ k: 'name', label: 'الاسم', value: o && o.name }, { k: 'amount', label: 'المبلغ الشهري', type: 'num', value: o && o.amount }, { k: 'day', label: 'يوم الدفع', type: 'num', value: o && o.day }],
    onSave: v => act(S.p, p => { p.obl = p.obl || []; if (o) Object.assign(p.obl.find(x => x.id === o.id), v); else p.obl.push({ id: uid(), ...v, paid: {} }); }),
    onDelete: o ? () => act(S.p, p => p.obl = p.obl.filter(x => x.id !== o.id)) : null });
}
function itemForm(c) {
  const dn = c && S.s.data.food.dont[c.id];
  form({ title: c ? c.ar : 'غرض جديد', fields: [
    { k: 'ar', label: 'الاسم بالعربي', value: c && c.ar }, { k: 'en', label: 'الاسم بالإنجليزي (حق الخدم)', value: c && c.en },
    { k: 'list', label: 'القائمة', type: 'select', opts: [['weekly', 'أسبوعي (الخميس)'], ['monthly', 'شهري']], value: c ? c.list : 'weekly' },
    { k: 'group', label: 'المجموعة', type: 'select', opts: GROUPS.map(g => [g[0], g[1]]), value: c ? c.group : 'veg' },
    { k: 'unit', label: 'الوحدة', value: c ? c.unit : 'kg', hint: 'kg، pcs، tray، pack…' },
    { k: 'where', label: 'نشتريه من', type: 'select', opts: OPT_W, value: c ? c.where : '' },
    { k: 'dont', label: 'لا تشتريه مرة ثانية', type: 'check', value: !!dn }, { k: 'dontNote', label: 'ليش؟', value: dn ? dn.note : '' }],
    onSave: async v => {
      const id = c ? c.id : uid();
      await act(S.k, k => { const x = k.catalog.find(y => y.id === id); const rec = { id, ar: v.ar, en: v.en || v.ar, list: v.list, group: v.group, unit: v.unit, where: v.where, hide: v.dont }; if (x) Object.assign(x, rec); else k.catalog.push(rec); });
      await act(S.s, d => { if (v.dont) d.food.dont[id] = { note: v.dontNote, by: ME.name, at: today() }; else delete d.food.dont[id]; }, (c ? 'عدّل غرض: ' : 'زاد غرض: ') + v.ar + (v.dont ? ' (لا تشتريه)' : ''));
    },
    onDelete: c ? () => act(S.k, k => k.catalog = k.catalog.filter(y => y.id !== c.id)) : null });
}
boot();
