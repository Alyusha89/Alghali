'use strict';
// ============================================================================
// بيتي V2 — family interface (A / B). Money rules live in ledger.js; this file is screens + actions.
// ============================================================================
const ROLE = window.ROLE;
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
Object.assign(I, {
  swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>', inbox: '<path d="M4 13h4l1.5 3h5L16 13h4"/><path d="M5 6h14l1 7v5H4v-5z"/>',
  out: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/>', exit: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
});
const ic = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const $ = s => document.querySelector(s);
const money = f => `<span style="white-space:nowrap"><span class="num">${fm(f)}</span> د.ب</span>`;
const moneyC = f => `<span style="white-space:nowrap;color:${f < 0 ? 'var(--red)' : 'inherit'}"><span class="num">${fm(f)}</span> د.ب</span>`;
const UA = { kg: 'كيلو', pcs: 'حبة', tray: 'طبقة', pack: 'باكيت', bunch: 'ربطة', bag: 'كيس', box: 'كرتون', roll: 'رول' };
const ua = u => UA[u] || u || '';
const OTHER = ROLE === 'a' ? 'b' : 'a';

let CFG, KEYS, ME, store, kstore, S = {}, PER;
const V = { tab: 'home', sub: null, seg: {}, cart: {} };
const sd = () => S.s.data, kd = () => S.k.data, pd = () => S.p.data;
const NAMES = () => ({ a: (sd().settings.names || {}).a || 'A', b: (sd().settings.names || {}).b || 'B', house: 'البيت' });
const who = r => r === ROLE ? ME.name : (NAMES()[r] || r);
const acctName = a => a === 'house' ? 'محفظة البيت' : a === 'food' ? 'فلوس الماجلة' : a === 'ext' ? 'جهة خارجية' : a === 'gift' ? 'مبلغ من برا' : a && a.startsWith('debt:') ? ((sd().debts || []).find(x => 'debt:' + x.id === a) || { name: 'دين' }).name : a && a.startsWith('sav:') ? ((sd().sav || []).find(x => 'sav:' + x.id === a) || { name: 'ادخار' }).name : a === ROLE ? 'محفظتي' : a === OTHER ? 'محفظة ' + who(OTHER) : a;
try { V.cart = JSON.parse(localStorage.getItem('hm-cart-' + ROLE) || '{}'); } catch (e) { V.cart = {}; }
const saveCart = () => localStorage.setItem('hm-cart-' + ROLE, JSON.stringify(V.cart));

// ---------------- boot & login ----------------
async function boot() {
  CFG = await (await fetch('../config.json', { cache: 'no-store' })).json();
  KEYS = await (await fetch('../keys.json', { cache: 'no-store' })).json();
  localStorage.removeItem('hm-pw-' + ROLE); sessionStorage.removeItem('hm-pw-' + ROLE); // V1 kept the password: never again
  const inf = DEV.info(ROLE);
  if (inf && inf.pin) return showPin();
  try { const p = await DEV.load(ROLE, KEYS.epoch); if (p) return inf ? showSetPin(p) : start(p); } catch (e) { if (e && e.net) return showOffline(); await DEV.forget(ROLE); }
  showLogin();
}
function showOffline() { document.body.innerHTML = `<div class="login"><h1 style="text-align:center">ما في اتصال</h1><button class="btn w" onclick="location.reload()">حاول مرة ثانية</button></div>`; }
const nd = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
const pinOk = v => /^\d{4,6}$/.test(nd(v));
// remembered phone: the app opens only with this phone's PIN (5 wrong tries = back to the password)
function showPin(err) {
  document.body.innerHTML = `<div class="login"><div class="logo">${ic('home', 38)}</div><h1 style="text-align:center">بيتي</h1>
  <div class="fld"><label for="pin">الرقم السري لهالتلفون</label><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" style="text-align:center;letter-spacing:8px;font-size:22px"></div>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}<button class="btn w" id="go">فتح</button>
  <button class="btn ghost w" id="pwl">نسيت الرقم؟ ادخل بكلمة السر</button></div>`;
  const go = async () => {
    $('#go').disabled = true; $('#go').textContent = 'لحظة…';
    try { const p = await DEV.load(ROLE, KEYS.epoch, nd($('#pin').value)); if (!p) return showLogin(); await start(p); }
    catch (e) { if (e && e.badPin) return showPin(`الرقم غلط. باقي ${e.left} محاولات`); if (e && e.pinLocked) return showLogin('خمس محاولات غلط. ادخل بكلمة السر'); if (e && e.net) return showOffline(); showPin('ما قدرت أفتح. حاول مرة ثانية'); }
  };
  $('#go').onclick = go; $('#pin').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#pin').focus();
  $('#pwl').onclick = async () => { await DEV.forget(ROLE); showLogin(); };
}
// a phone remembered before the PIN existed: set one now, once
function showSetPin(p, err) {
  document.body.innerHTML = `<div class="login"><div class="logo">${ic('home', 38)}</div><h1 style="text-align:center">حط رقم سري لهالتلفون</h1>
  <div class="mut small" style="text-align:center">عشان لو أحد مسك تلفونك ما يفتح الميزانية. ٤ إلى ٦ أرقام، وينطلب كل ما تفتح التطبيق أو ترجع له بعد ٥ دقايق.</div>
  <div class="fld"><label for="pin">الرقم السري</label><input id="pin" type="password" inputmode="numeric" maxlength="6" style="text-align:center;letter-spacing:8px;font-size:22px"></div>
  <div class="fld"><label for="pin2">مرة ثانية</label><input id="pin2" type="password" inputmode="numeric" maxlength="6" style="text-align:center;letter-spacing:8px;font-size:22px"></div>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}<button class="btn w" id="go">حفظ</button></div>`;
  $('#go').onclick = async () => { const a = nd($('#pin').value), b = nd($('#pin2').value); if (!pinOk(a)) return showSetPin(p, 'من ٤ إلى ٦ أرقام'); if (a !== b) return showSetPin(p, 'الرقمين مو نفس بعض'); await DEV.save(ROLE, p, KEYS.epoch, a); await start(p); };
}
function showLogin(err) {
  document.body.innerHTML = `<div class="login"><div class="logo">${ic('home', 38)}</div><h1 style="text-align:center">بيتي</h1>
  <div class="fld"><label for="pw">كلمة السر</label><input id="pw" type="password" autocomplete="current-password"></div>
  <label class="row" style="border:0"><input type="checkbox" id="rem" checked><span>تذكرني على هالتلفون (برقم سري)</span></label>
  <div class="fld" id="pinf"><label for="pin">رقم سري لهالتلفون (٤ إلى ٦ أرقام)</label><input id="pin" type="password" inputmode="numeric" maxlength="6" style="text-align:center;letter-spacing:8px;font-size:22px"></div>
  <div class="mut small" style="text-align:center">ما نحفظ كلمة السر. نحفظ مفتاح مقفول خاص بهالجهاز، ما ينفتح إلا بالرقم السري. وتقدر تطلع من التطبيق متى ما تبي.</div>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}<button class="btn w" id="go">دخول</button></div>`;
  const go = async () => {
    $('#go').disabled = true; $('#go').textContent = 'لحظة…';
    const rem = $('#rem').checked, pin = nd($('#pin').value);
    if (rem && !pinOk(pin)) return showLogin('اكتب رقم سري من ٤ إلى ٦ أرقام، أو شيل «تذكرني»');
    try { const p = await unlock(CFG, KEYS, ROLE, $('#pw').value); if (rem) { try { await DEV.save(ROLE, p, KEYS.epoch, pin); } catch (e) { } } await start(p); }
    catch (e) { showLogin(e && e.badpw ? 'كلمة السر غلط' : 'ما قدرت أفتح: ' + esc((e && (e.message || e.status)) || 'ما في اتصال') + '. حاول مرة ثانية'); }
  };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); };
}
async function logout() { await DEV.forget(ROLE); localStorage.removeItem('hm-cart-' + ROLE); for (const k of Object.keys(localStorage)) if (k.startsWith('hmc:')) localStorage.removeItem(k); location.reload(); }
async function start(payload) {
  ME = payload;
  store = makeStore(CFG, ME.token); kstore = makeKitchenStore(CFG, ME.ktoken || ME.token);
  const sk = await CRYPTO.rawKey(ME.shared), kk = await CRYPTO.rawKey(ME.kitchen), pk = await CRYPTO.rawKey(ME.priv);
  S.keys = { s: sk, k: kk, p: pk };
  S.s = new Doc(store, 'shared.json', sk, () => emptyShared());
  S.k = new Doc(kstore, 'kitchen.json', kk, () => ({ v: 2, catalog: kitchenSeed().catalog, lists: { veg: {}, meat: {}, monthly: {}, other: {} }, req: {}, hist: [], applied: {}, reports: [] }));
  S.p = new Doc(store, 'private-' + ROLE + '.json', pk, () => ({ v: 2, open: { amount: 0, date: '' }, ptx: [], obls: [], sav: [], log: [] }));
  document.body.innerHTML = '<div class="wrap" id="app"><div class="empty">لحظة…</div></div><nav class="tabs" id="tabs"></nav>';
  try { await Promise.all([S.s.load(), S.k.load(), S.p.load()]); }
  catch (e) { if (e && e.nocache) { document.body.innerHTML = `<div class="login"><div class="logo">${ic('home', 38)}</div><h1 style="text-align:center">ما في اتصال</h1><div class="mut" style="text-align:center">هالتلفون ما عنده نسخة محفوظة من البيانات، وما أقدر أوريك أرقام فاضية كأنها الحقيقية. تأكد من الإنترنت.</div><button class="btn w" onclick="location.reload()">حاول مرة ثانية</button></div>`; return; } throw e; }
  await migrations();
  PER = workPer(sd());
  [S.s, S.k, S.p].forEach(d => d.on(() => { if (!document.querySelector('.ov')) { V.keepScroll = true; render(); } }));
  wire(); render();
  setInterval(refresh, 60000); document.addEventListener('visibilitychange', () => { if (document.hidden) { V.hiddenAt = Date.now(); return; } if (V.hiddenAt && Date.now() - V.hiddenAt > 5 * 60000) { location.reload(); return; } refresh(); });
  syncK();
}
function emptyShared() { const s = { settings: { payday: 26, starts: {} } }; const p = workPer(s); return { v: 2, settings: { payday: 26, starts: {}, startPer: p, houseOpen: 0, houseOpenDate: startOf(s, p), foodBase: 0, names: {} }, incomes: [], obls: [], staff: [], sav: [{ id: 'main', name: 'حساب الادخار', open: 0, openDate: startOf(s, p) }], funds: [], tx: [], dueX: {}, foodAlloc: {}, foodTop: [], closed: {}, faults: [], maint: [], warr: [], ewa: null, food: { prices: {}, dont: {} }, log: [] }; }
async function migrations() {
  const t = today();
  // V1 → V2. The untouched V1 document stays inside the new one under `legacy`.
  if (!sd().v || sd().v < 2) await S.s.update(d => migrateSharedV2(d, t));
  if (!(sd().settings.names || {})[ROLE] || sd().settings.names[ROLE] !== ME.name) await S.s.update(d => { d.settings.names = d.settings.names || {}; if (d.settings.names[ROLE] === ME.name) return false; d.settings.names[ROLE] = ME.name; });
  if (!pd().v || pd().v < 2) await S.p.update(p => migratePrivateV2(p, sd(), t));
  if (needMig4(kd())) await S.k.update(k => migrateAll4(k));
  if (!kd().v || kd().v < 2) await S.k.update(k => migrateKitchenV2(k));
  if (!sd().food.v_lulu) await S.s.update(d => { migrateShared(d); for (const [id, pr] of Object.entries(d.food.prices)) if (pr.price && pr.price < 100 && !pr.fils) { pr.price = toFils(pr.price); pr.fils = 1; } });
}
async function refresh() { try { await Promise.all([S.s.load(), S.k.load(), S.p.load()]); S.syncErr = null; syncK(); } catch (e) { S.syncErr = e; console.warn('refresh failed', e && (e.status || e.message || e.net)); } const sb = document.getElementById('syncbar'); if (sb) sb.innerHTML = syncBar(); if (!document.querySelector('.ov')) { V.keepScroll = true; render(); } }
// connection state: when the numbers on screen were last confirmed with the server
function syncBar() {
  const ds = [S.s, S.k, S.p].filter(Boolean), off = ds.some(d => !d.online) || !!S.syncErr, at = Math.min(...ds.map(d => d.syncedAt || 0));
  const tm = at ? new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + (new Date(at).toDateString() === new Date().toDateString() ? '' : ' · ' + dmy(new Date(at - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10))) : 'ما في';
  const old = !at || Date.now() - at > 5 * 60000;
  if (off || old) return `<div class="alert red" style="margin-bottom:10px"><div style="flex:1"><b>${off ? 'بدون اتصال' : 'الأرقام مو محدثة'}</b><div class="small">اللي تشوفه من آخر مزامنة (${tm}) وممكن يكون قديم. لا تعتمد على الرصيد لين يتحدث.</div></div><button class="btn sm" data-do="syncNow">حدّث</button></div>`;
  return `<div class="mut small" style="text-align:center;margin:-4px 0 6px">آخر مزامنة ${tm}</div>`;
}
// completes any purchase whose request update did not reach the kitchen document (lost connection, other phone)
async function syncK() {
  try { const c = JSON.parse(JSON.stringify(kd())); if (syncKitchen(c, sd())) await S.k.update(k => syncKitchen(k, sd()) ? undefined : false); } catch (e) { }
}

// ---------------- actions: every change goes through act() ----------------
// fn may throw {msg} to stop; returning false = nothing to save. A failed save keeps the form open with the same
// operation id, so pressing again cannot record the money twice.
async function act(doc, fn, msg) {
  try {
    const r = await doc.update(d => { const out = fn(d); if (out === false) return false; if (msg && doc === S.s) { d.log = d.log || []; d.log.unshift({ t: Date.now(), by: ROLE, msg }); if (d.log.length > 1000) d.log.length = 1000; } if (msg && doc === S.p) { d.log = d.log || []; d.log.unshift({ t: Date.now(), msg }); if (d.log.length > 500) d.log.length = 500; } });
    if (doc === S.s) syncK();
    return r;
  } catch (e) {
    if (e && e.msg) { toast(e.msg); throw e; }
    toast('ما انحفظ. تأكد من الإنترنت واضغط حفظ مرة ثانية'); throw e;
  }
}
const stop = msg => { throw { msg }; };
// only the working month (first open month from the tracking start) can be closed, and only once it has started
// at close the food money of the month is settled: card buys go back to the house (it pays the card), the rest goes to savings, a deficit is covered by the house
function foodSweep(d, per) { const o = { sav: 0, house: 0, cover: 0, savTo: 'house' }; if (!foodEnv(d)) return o; const fb = foodBal(d, per), cash = fb.cash, sv = (d.sav || []).find(x => !x.archived); o.savTo = sv ? 'sav:' + sv.id : 'house'; if (cash < 0) { o.cover = -cash; return o; } o.house = Math.max(0, Math.min(cash, fb.card || 0)); o.sav = cash - o.house; return o; }
const canClose = (d, per) => per === openPer(d) && per <= curPer(d);
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 3200); }
// one ledger row. id = the form's operation id: the same press can never be stored twice
function addTx(d, o) {
  if ((d.tx || []).some(t => t.id === o.id)) return false;
  d.tx = d.tx || [];
  const st0 = (d.settings || {}).houseOpenDate; if (!o.per && o.date && st0 && o.date < st0) stop(`التاريخ ${dmy(o.date)} قبل بداية التسجيل (${dmy(st0)}).`);
  let per = o.per || perOf(d, o.date || today());
  if (!o.per && (d.closed || {})[per] && per < workPer(d)) per = workPer(d); // a closed month stays closed: new spending goes to the open month
  d.tx.push({ status: 'ok', t: Date.now(), by: ROLE, date: today(), ...o, per });
  return true;
}
// correction: the original is kept, marked void, and points to its replacement
function voidTx(d, id, byId, force) { const t = d.tx.find(x => x.id === id); if (!t || t.status === 'void') stop('العملية ملغاة من قبل'); if (!force && (d.closed || {})[t.per]) stop(`شهر ${perName(t.per)} مسكّر. افتحه من تقريره أول عشان تعدل عليه.`);
  if (t.type === 'loan' && t.loanId && !byId) { const st = (d.staff || []).find(s => s.id === t.staffId), l = st && (st.loans || []).find(y => y.id === t.loanId); if (l) { if (loanDedRecorded(d, st, l) > 0) stop('انخصم من هالقرض أقساط. ما ينلغى صرفه، سوّ إعفاء بدال.'); st.loans = st.loans.filter(y => y.id !== l.id); } } t.status = 'void'; t.voidAt = Date.now(); t.voidRole = ROLE; if (byId) t.voidBy = byId; return t; }

// ---------------- forms ----------------
// field: {k,label,type:text|money|qty|date|month|select|seg|check|textarea|photos|chips, req, neg, opts, value, hint, show(v), more}
function form({ title, fields, onSave, onDelete, delLabel, saveLabel, note, extra }) {
  const op = uid(), ov = document.createElement('div'); ov.className = 'ov';
  const fh = (x, i) => {
    const id = 'f' + i, v = x.value == null ? '' : x.value;
    let inp;
    if (x.type === 'month') { const d0 = sd(), lo = [v, firstPer(d0)].filter(Boolean).sort()[0], from = addMonths(lo, -12), to = addMonths(workPer(d0), 24), L = []; for (let p = from; p <= to; p = addMonths(p, 1)) L.push(p);
      inp = `<select id="${id}">${x.req ? '' : `<option value="" ${v ? '' : 'selected'}>—</option>`}${L.map(p => `<option value="${p}" ${p === v ? 'selected' : ''}>${esc(perName(p))} (يبدأ ${esc(dmy(startOf(d0, p)))})</option>`).join('')}</select>`; }
    else if (x.type === 'select') inp = `<select id="${id}">${x.opts.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    else if (x.type === 'seg') inp = `<div class="seg" id="${id}" data-v="${esc(v)}">${x.opts.map(([a, b]) => `<button type="button" data-sv="${esc(a)}" class="${String(a) === String(v) ? 'on' : ''}">${esc(b)}</button>`).join('')}</div>`;
    else if (x.type === 'textarea') inp = `<textarea id="${id}">${esc(v)}</textarea>`;
    else if (x.type === 'check') return `<label class="row" style="border:0;padding:4px 0" data-fw="${i}"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span>${esc(x.label)}</span></label>`;
    else if (x.type === 'photos') return `<div class="fld" data-fw="${i}"><label>${esc(x.label)}</label><input id="${id}" type="file" accept="image/*" ${x.one ? '' : 'multiple'}><span class="mut small">من الكاميرا أو الصور</span></div>`;
    else if (x.type === 'info') return `<div class="mut" data-fw="${i}" id="${id}">${x.html || ''}</div>`;
    else {
      const t = x.type === 'money' || x.type === 'qty' ? 'text' : (x.type || 'text');
      const val = x.type === 'money' ? (typeof v === 'number' ? fmIn(v) : v) : v;
      inp = `<input id="${id}" type="${t}" ${x.type === 'money' || x.type === 'qty' ? 'inputmode="decimal" autocomplete="off"' : ''} value="${esc(val)}" placeholder="${esc(x.ph || '')}">`;
      if (x.chips) inp += `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${x.chips.map(o => `<button type="button" class="chip gray" data-a="fill" data-fill="${id}" data-v="${esc(o)}" style="border:0;cursor:pointer">${esc(o)}</button>`).join('')}</div>`;
    }
    return `<div class="fld" data-fw="${i}"><label for="${id}">${esc(x.label)}${x.req ? ' *' : ''}</label>${inp}${x.hint ? `<span class="mut small">${x.hint}</span>` : ''}<span class="small" style="color:var(--red)" id="e${i}"></span></div>`;
  };
  const main = fields.map((x, i) => x.more ? '' : fh(x, i)).join(''), more = fields.map((x, i) => x.more ? fh(x, i) : '').join('');
  ov.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><h2>${esc(title)}</h2>${note ? `<div class="mut">${note}</div>` : ''}${main}
  ${more ? `<details><summary class="mut" style="cursor:pointer;padding:6px 0">خيارات إضافية</summary><div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">${more}</div></details>` : ''}
  <div id="fwarn"></div>
  <div class="btns"><button class="btn" data-a="save">${esc(saveLabel || 'حفظ')}</button><button class="btn ghost" data-a="x">إلغاء</button></div>
  ${extra || ''}${onDelete ? `<button class="btn red w" data-a="del">${esc(delLabel || 'حذف')}</button>` : ''}</div>`;
  document.body.appendChild(ov);
  const read = () => {
    const v = {};
    fields.forEach((x, i) => {
      if (!x.k) return; const el = $('#f' + i); if (!el) return;
      if (x.type === 'check') v[x.k] = el.checked; else if (x.type === 'photos') v[x.k] = el.files; else if (x.type === 'seg') v[x.k] = el.dataset.v; else v[x.k] = el.value.trim();
    });
    return v;
  };
  const vis = () => { const v = read(); fields.forEach((x, i) => { const w = ov.querySelector(`[data-fw="${i}"]`); if (w && x.show) w.hidden = !x.show(v); }); };
  vis(); ov.addEventListener('input', vis); ov.addEventListener('change', vis);
  const close = () => { ov.remove(); render(); };
  let warned = false;
  ov.addEventListener('click', async e => {
    if (e.target === ov) return close();
    const sv = e.target.closest('[data-sv]'); if (sv) { const g = sv.parentElement; g.dataset.v = sv.dataset.sv; g.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sv)); vis(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'x') return close();
    if (a.dataset.a === 'fill') { $('#' + a.dataset.fill).value = a.dataset.v; vis(); return; }
    if (a.dataset.a === 'del') { if (confirmDel(a)) { try { await onDelete(op); close(); } catch (err) { } } return; }
    if (a.dataset.a !== 'save') return;
    const raw = read(), vals = { ...raw }; let bad = false;
    fields.forEach((x, i) => {
      const er = $('#e' + i); if (er) er.textContent = ''; if (!x.k) return;
      const w = ov.querySelector(`[data-fw="${i}"]`); if (w && w.hidden) { vals[x.k] = x.type === 'money' ? null : vals[x.k]; return; }
      const fail = m => { bad = true; if (er) er.textContent = m; };
      if (x.type === 'money') {
        const p = parseMoney(raw[x.k]);
        if (p.empty) { if (x.req) fail('اكتب المبلغ'); vals[x.k] = null; }
        else if (!p.ok) fail(p.err); else if (p.fils < 0 && !x.neg) fail('المبلغ لازم يكون موجب'); else if (x.req && p.fils === 0 && !x.zero) fail('المبلغ صفر'); else vals[x.k] = p.fils;
      } else if (x.type === 'qty') { const p = parseQty(raw[x.k]); if (p.empty) { if (x.req) fail('اكتب الكمية'); vals[x.k] = null; } else if (!p.ok) fail('الكمية لازم رقم أكبر من صفر'); else vals[x.k] = p.q; }
      else if (x.req && x.type !== 'check' && x.type !== 'photos' && !raw[x.k]) fail('مطلوب');
      if (!bad && x.check) { const m = x.check(vals[x.k], vals); if (m) fail(m); }
    });
    if (bad) return;
    a.disabled = true; a.textContent = 'لحظة…';
    try {
      const r = await onSave(vals, op, warned);
      if (r && r.warn) { warned = true; $('#fwarn').innerHTML = `<div class="alert red"><div>${r.warn}</div></div>`; a.disabled = false; a.textContent = 'أكّد وسجّل'; return; }
      close();
    } catch (err) { a.disabled = false; a.textContent = err && err.msg ? (saveLabel || 'حفظ') : 'حاول مرة ثانية'; $('#fwarn').innerHTML = `<div class="alert red"><div>${esc(err && err.msg ? err.msg : 'ما انحفظ. تأكد من الإنترنت واضغط مرة ثانية. ما بينسجل مرتين.')}</div></div>`; }
  });
  const first = ov.querySelector('input:not([type=checkbox]):not([type=file]),textarea'); if (first && !first.value) setTimeout(() => first.focus(), 60);
  return ov;
}
function confirmDel(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = 1; btn.textContent = 'متأكد؟ اضغط مرة ثانية'; return false; }
// small chooser sheet: items = [[label, sub, fn]]
function pick(title, items, note) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="sheet"><div class="grab"></div><h2>${esc(title)}</h2>${note ? `<div class="mut">${note}</div>` : ''}<div class="card">${items.length ? items.map((x, i) => `<div class="row tap" data-i="${i}"><div class="f"><b>${x[0]}</b>${x[1] ? `<div class="mut small">${x[1]}</div>` : ''}</div>${ic('next', 18)}</div>`).join('') : '<div class="empty">ما في شي</div>'}</div><button class="btn ghost w" data-x>إغلاق</button></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) { ov.remove(); render(); return; } const r = e.target.closest('[data-i]'); if (r) { ov.remove(); items[+r.dataset.i][2](); } });
}
async function upPhotos(files, key, st) { const out = []; if (files) for (const f of files) out.push(await putFile(st || store, key || S.keys.s, f)); return out; }

// ---------------- render shell ----------------
const VIEWS = {};
function render() {
  const app = $('#app'); if (!app || !S.s || !S.s.data) return;
  const sy = window.scrollY;
  let h;
  const sub = V.sub || '';
  if (sub.startsWith('staff:')) h = VIEWS.staff(sub.slice(6));
  else if (sub === 'log') h = VIEWS.log();
  else if (sub === 'close') h = VIEWS.close();
  else h = VIEWS[V.tab]();
  app.innerHTML = `<div id="syncbar">${syncBar()}</div>` + h;
  const kn = Object.values(kd().req || {}).length, rn = (kd().reports || []).filter(r => r.st === 'new').length;
  $('#tabs').innerHTML = [['home', 'الرئيسية'], ['money', 'الميزانية'], ['food', 'الماجلة'], ['house', 'البيت'], ['me', ME.name]].map(([t, l]) => `<button data-tab="${t}" class="${V.tab === t && !V.sub ? 'on' : ''}" style="position:relative">${ic(t === 'me' ? 'user' : t, 23)}<span>${esc(l)}</span>${t === 'food' && kn ? `<span class="badge">${kn}</span>` : ''}${t === 'house' && rn ? `<span class="badge">${rn}</span>` : ''}</button>`).join('');
  try { if (navigator.setAppBadge) (kn + rn) ? navigator.setAppBadge(kn + rn) : navigator.clearAppBadge(); } catch (e) { }
  window.scrollTo(0, V.keepScroll ? sy : 0); V.keepScroll = false;
  loadImgs();
  const hs = document.getElementById('hs'); if (hs) { if (V.hsq) { hs.value = V.hsq; } hs.oninput = () => { V.hsq = hs.value; filterRows(); }; filterRows(); }
}
function filterRows() {
  const hs = document.getElementById('hs'); if (!hs) return; const q = hs.value.trim().toLowerCase(); let n = 0, qty = 0, p = 0; const us = new Set();
  for (const r of document.querySelectorAll('[data-hrow]')) { const ok = !q || r.dataset.s.includes(q); r.style.display = ok ? '' : 'none'; if (ok && q && r.dataset.st === 'bought') { n++; qty += +r.dataset.q || 0; p += +r.dataset.p || 0; if (r.dataset.u) us.add(r.dataset.u); } }
  const s = document.getElementById('hsum'); if (s) s.innerHTML = q && document.querySelector('[data-hrow][data-st]') ? `انشرى ${n} مرات · الكمية ${+qty.toFixed(3)} ${esc([...us].map(ua).join(' / '))}${p ? ' · ' + money(p) : ''}` : '';
}
const imgs = {};
function loadImgs() {
  for (const el of document.querySelectorAll('img[data-fid]')) {
    const f = el.dataset.fid, kk = el.dataset.k === 'k'; if (el.src) continue; const ck = (kk ? 'k:' : 's:') + f;
    if (!imgs[ck]) imgs[ck] = getFileURL(kk ? kstore : store, kk ? S.keys.k : S.keys.s, f).catch(() => null);
    imgs[ck].then(u => { if (u) el.src = u; });
  }
}
const thumbs = (ids, k) => (ids || []).length ? `<div class="thumbs">${ids.map(f => `<img data-fid="${esc(f)}" ${k ? 'data-k="k"' : ''} alt="" data-zoom>`).join('')}</div>` : '';
const hdr = (t, sub, back, extra = '') => `<div class="hdr">${back ? `<button class="iconbtn" data-go="${back}" aria-label="رجوع">${ic('back', 20)}</button>` : ''}<div class="t"><h1>${t}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${extra}</div>`;
const segH = (name, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-seg="${name}:${v}" class="${(V.seg[name] || opts[0][0]) === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const segV = (name, def) => V.seg[name] || def;
const perNav = () => `<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px"><button class="iconbtn" data-per="-1" aria-label="الشهر اللي قبل">${ic('back', 18)}</button><div style="text-align:center"><b>${perName(PER)}</b><div class="mut small">${perRange(sd(), PER)}${PER === workPer(sd()) ? '' : ` · <a data-per="0" style="color:var(--pri);cursor:pointer">الشهر الحالي</a>`}</div></div><button class="iconbtn" data-per="1" aria-label="الشهر اللي بعد">${ic('next', 18)}</button></div>`;
const STC = { paid: ['تم', ''], partial: ['جزئي', 'acc'], unpaid: ['ينتظر', 'gray'], late: ['متأخر', 'red'], cancel: ['ملغى', 'gray'] };
const stChip = (st, late) => { const [l, c] = STC[late && st !== 'paid' && st !== 'cancel' ? 'late' : st] || ['', 'gray']; return `<span class="chip ${c}">${l}</span>`; };
const bar = (a, b, red) => `<div class="bar"><i style="width:${b > 0 ? Math.min(100, Math.max(0, a / b * 100)) : 0}%;${red ? 'background:var(--red)' : ''}"></i></div>`;
const kv = (l, v, attrs = '') => `<div class="row ${attrs ? 'tap' : ''}" ${attrs}><div class="f mut">${l}</div><b>${v}</b></div>`;

// the calendar date a due falls on inside its period
const dueOn = (d, x) => { const pd = settingsOf(d).payday || 26, ym = (x.day || 1) >= pd ? addMonths(x.per, -1) : x.per, last = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(); return ym + '-' + String(Math.min(x.day || 1, last)).padStart(2, '0'); };
// the three most urgent things for today
function todayTop(d, cp, P) {
  const t = today(), o = [];
  for (const x of P.arrears) o.push({ w: 0, t: 'متأخر: ' + esc(x.name), s: `من ${perName(x.per)} · باقي ${fm(x.left)} د.ب`, act: `data-do="payDue" data-key="${x.key}"` });
  for (const i of incDues(d, cp)) if ((i.st === 'unpaid' || i.st === 'partial') && dueOn(d, i) <= t) o.push({ w: 1, t: 'وصل ' + esc(i.name) + '؟', s: `المتوقع ${fm(i.left)} د.ب · يوم ${i.day}`, act: `data-do="recv" data-key="${i.key}"` });
  for (const x of P.dues) if ((x.st === 'unpaid' || x.st === 'partial') && dueOn(d, x) <= addDays(t, 2)) o.push({ w: dueOn(d, x) < t ? 1 : 2, t: (x.to && x.kind !== 'fund' && x.kind !== 'debt' ? 'حوّل: ' : 'ادفع: ') + esc(x.name), s: `${dueOn(d, x) < t ? 'موعده فات' : dueOn(d, x) === t ? 'اليوم' : 'خلال يومين'} · ${x.variable && !x.paid ? 'متغير' : fm(x.left) + ' د.ب'}`, act: `data-do="payDue" data-key="${x.key}"` });
  return o.sort((a, b) => a.w - b.w).slice(0, 3);
}
// day 26: close last month, food leftover to savings, confirm incomes, move the food money
function dayFlow(d, cp) {
  const op = openPer(d), prev = addMonths(cp, -1), t = today(), early = daysBetween(startOf(d, cp), t) <= 5;
  if (!(op < cp && op >= firstPer(d)) && !(early && prev >= firstPer(d))) return '';
  const closed = !!(d.closed || {})[prev] || prev < firstPer(d), I = incDues(d, cp), got = I.filter(i => i.st === 'paid' || i.st === 'cancel').length;
  const fd = dues(d, cp).find(x => x.kind === 'food'), fdone = !fd || fd.st === 'paid';
  const sw = (d.tx || []).filter(x => x.closeSweep === prev && x.status !== 'void' && x.from === 'food').reduce((a, x) => a + x.amount, 0);
  if (closed && got === I.length && fdone && !(op < cp)) return '';
  const st = (ok, txt, sub, act) => `<div class="row ${ok ? '' : 'tap'}" ${ok ? '' : act}><div class="f"><b>${ok ? '✓' : '○'} ${txt}</b><div class="mut small">${sub}</div></div>${ok ? '' : ic('next', 18)}</div>`;
  return `<div class="card" style="border:2px solid var(--acc)"><b>بداية ${perName(cp)}: خطوة بخطوة</b>`
    + st(closed, 'سكّر ' + perName(op < cp ? op : prev), closed ? 'تم' : 'راجع التقرير وسكّره', `data-do="closeOld"`)
    + (foodEnv(d) ? st(closed, 'باقي الماجلة للادخار', closed ? (sw ? fm(sw) + ' د.ب انتقلت' : 'ما كان في باقي') : 'يصير بروحه مع الإغلاق', `data-do="closeOld"`) : '')
    + st(got === I.length, `أكّد المدخول (${got} من ${I.length})`, got === I.length ? 'تم' : 'اضغط «استلمت» على اللي وصل', `data-go="money:inc"`)
    + (fd ? st(fdone, 'حوّل فلوس الماجلة', fdone ? 'تم' : fm(fd.left) + ' د.ب من البيت للماجلة', `data-do="payDue" data-key="${fd.key}"`) : '')
    + `</div>`;
}
// ---------------- alerts ----------------
function alerts() {
  const a = [], d = sd(), t = today(), cp = workPer(d);
  for (const st of (d.staff || []).filter(x => x.status !== 'archived')) {
    const docs = { passport: 'الجواز', cpr: 'البطاقة السكانية', visa: 'الإقامة / التأشيرة', contract: 'عقد العمل', medical: 'الفحص الطبي' };
    for (const [f, lab] of Object.entries(docs)) { const x = (st.docs || {})[f]; if (x && x.exp) { const n = daysBetween(t, x.exp); if (n <= (st.alertDays || 60)) a.push([n < 0 ? 'red' : 'acc', 'doc', `${lab}: ${st.name}`, n < 0 ? 'خلص' : `يخلص بعد ${n} يوم`, 'staff:' + st.id]); } }
  }
  for (const o of d.obls || []) if (!o.deleted && o.endDate && o.kind !== 'allow') { const n = daysBetween(t, o.endDate); if (n <= (o.renewAlert || 30) && n > -60) a.push([n < 0 ? 'red' : 'acc', 'alert', 'تجديد: ' + o.name, n < 0 ? 'العقد خلص' : `يخلص بعد ${n} يوم`, 'house:con']); }
  for (const w of d.warr || []) if (w.until) { const n = daysBetween(t, w.until); if (n >= 0 && n <= 30) a.push(['acc', 'alert', 'الضمان: ' + w.name, `يخلص بعد ${n} يوم`, 'house:con']); }
  for (const m of d.maint || []) if (m.next) { const n = daysBetween(t, m.next); if (n <= (m.remind || 30)) a.push([n < 0 ? 'red' : 'acc', 'tool', m.name, n < 0 ? 'موعدها فات' : `بعد ${n} يوم`, 'house:mnt']); }
  for (const x of dues(d, cp)) if (x.variable && !x.final && !x.paid && x.st !== 'cancel' && dueOn(d, x) <= t) a.push(['acc', 'alert', 'فاتورة ' + x.name, 'موعدها ' + dmy(dueOn(d, x)) + '. وصلت؟ سجّل المبلغ', 'money:dist']);
  const fb = foodBal(d, cp); if (fb.bal < 0) a.push(['red', 'food', 'الماجلة متجاوزة', 'العجز ' + fm(-fb.bal) + ' د.ب', 'food:buys']);
  return a.sort((x, y) => (x[0] === 'red' ? 0 : 1) - (y[0] === 'red' ? 0 : 1));
}
const alertH = x => `<a class="alert ${x[0]}" data-go="${x[4]}">${ic(x[1], 22)}<div style="flex:1"><b>${esc(x[2])}</b><div class="mut">${esc(x[3])}</div></div>${ic('next', 18)}</a>`;

// ---------------- home ----------------
VIEWS.home = () => {
  const d = sd(), cp = workPer(d), P = picture(d, cp);
  let h = hdr('بيتي', `أهلين ${esc(ME.name)} · ${perName(cp)} (${perRange(d, cp)})`, null, `<button class="iconbtn" data-go="log" aria-label="سجل العمليات">${ic('log')}</button>`);
  const incLeft = Math.max(0, P.incPlan - P.incGot), endBal = P.avail + incLeft, debtsLeft = sum((d.debts || []).filter(x => !x.deleted && !x.closed), x => Math.max(0, debtLeft(d, x)));
  const waiting = P.avail < 0 && incLeft > 0, payDay = startOf(d, addMonths(cp, 1)), dPay = daysBetween(today(), payDay);
  h += dayFlow(d, cp);
  if (canClose(d, cp) && today() >= addDays(endOf(d, cp), -2)) h += `<a class="alert acc" data-go="close" style="cursor:pointer;display:block"><div><b>آخر ${perName(cp)}:</b> إذا خلصت الدفعات، سكّر الشهر من هني.</div></a>`;
  const rc = (d.recon || []).slice(-1)[0];
  h += `<div class="card"><div class="mut">تقدر تصرف لين ${esc(dmy(endOf(d, cp)))}</div>`
    + (waiting ? `<div class="big" style="color:var(--acc)">بانتظار المدخول</div><div class="small mut">لما يوصل الباقي (${fm(incLeft)} د.ب) يبقى لك <b style="color:${endBal < 0 ? 'var(--red)' : 'var(--pri)'}">${money(endBal)}</b></div>`
      : `<div class="big" style="color:${P.avail < 0 ? 'var(--red)' : 'var(--pri)'}">${money(P.avail)}</div>${P.avail < 0 ? '<div class="small" style="color:var(--red)">الالتزامات الباقية أكبر من اللي في البيت</div>' : ''}`)
    + `<div class="trio"><div><div class="mut small">في البنك</div><b>${moneyC(P.bal)}</b></div><div><div class="mut small">محجوز</div><b style="color:var(--acc)">${money(P.reserved)}</b></div><div><div class="mut small">متاح</div><b style="color:${P.avail < 0 ? 'var(--red)' : 'var(--pri)'}">${money(P.avail)}</b></div></div>`
    + `<div class="mut small" style="margin-top:6px">${dPay > 0 ? `باقي ${dPay} يوم على الراتب (${dmy(payDay)})` : 'الراتب اليوم'}${incLeft && !waiting ? ` · متوقع آخر الشهر ${fm(endBal)} د.ب لما يوصل الباقي من المدخول` : !waiting ? ` · متوقع آخر الشهر ${fm(P.avail)} د.ب` : ''}</div>`
    + `<details class="mut small" style="margin-top:4px"><summary style="cursor:pointer">شلون انحسب؟</summary>المتاح = اللي في البنك ناقص المحجوز (الالتزامات الباقية والمتأخرات ${P.resFunds ? 'والمخصصات ' : ''}${P.resFood ? 'والماجلة ' : ''}). الادخار ما يدخل في الحسبة.</details>`
    + `<button class="btn sm ghost" data-do="recon" style="margin-top:8px">${ic('check', 16)} طابق مع البنك${rc ? ` <span class="mut small">· آخر مرة ${dmy(rc.date)}${rc.diff ? ' (فرق ' + fm(rc.diff) + ')' : ' ✓'}</span>` : ''}</button></div>`;
  const top = todayTop(d, cp, P);
  if (top.length) h += `<div class="sec">المطلوب اليوم</div><div class="card">${top.map(x => `<div class="row tap" ${x.act}><div class="f"><b>${x.t}</b><div class="mut small">${x.s}</div></div>${ic('next', 18)}</div>`).join('')}</div>`;
  h += `<div class="kpis">
    <a class="card" data-go="food:buys" style="cursor:pointer"><div class="mut">الباقي من الماجلة</div><div class="big" style="color:${P.food.bal < 0 ? 'var(--red)' : 'inherit'}">${money(P.food.bal)}</div>${P.food.bal < 0 ? '<div class="small" style="color:var(--red)">متجاوزة</div>' : ''}</a>
    ${debtsLeft ? `<a class="card" data-go="money:debt" style="cursor:pointer"><div class="mut">الباقي على الديون</div><div class="big" style="color:var(--red)">${money(debtsLeft)}</div></a>` : `<a class="card" data-go="money:inc" style="cursor:pointer"><div class="mut">المستلم من المدخول</div><div class="big">${money(P.incGot)}</div><div class="small mut">من ${fm(P.incPlan)}</div></a>`}</div>`;
  h += `<div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[['inbox', 'استلام', 'qRecv'], ['out', 'تسجيل دفع', 'qPay'], ['swap', 'تحويل', 'xfer'], ['plus', 'التزام', 'oblAdd']].map(([i, l, a]) => `<button class="card" data-do="${a}" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;cursor:pointer;font:inherit;color:var(--pri)">${ic(i, 24)}<span class="small" style="color:var(--ink);font-weight:600">${l}</span></button>`).join('')}</div>`;
  const lim = addDays(today(), 7), up = P.arrears.concat(P.dues.filter(x => x.st !== 'paid' && x.st !== 'cancel' && dueOn(d, x) <= lim).sort((a, b) => dueOn(d, a).localeCompare(dueOn(d, b)))).slice(0, 6);
  h += `<div class="sec"><span>المستحق خلال 7 أيام</span><a data-go="money:dist" style="color:var(--pri);cursor:pointer">الكل</a></div><div class="card">${up.length ? up.map(dueRow).join('') : '<div class="empty">ما في شي مستحق خلال الأسبوع الجاي</div>'}</div>`;
  const secs = SECS.map(([s, ar]) => [s, ar, Object.values(kd().req || {}).filter(r => r.sec === s).length]).filter(x => x[2]);
  if (secs.length) h += `<a class="alert red" data-go="food:req">${ic('cart')}<div style="flex:1"><b>طلبات الماجلة الجديدة</b><div class="mut">${secs.map(x => `${x[1]}: ${x[2]}`).join(' · ')}</div></div>${ic('next', 18)}</a>`;
  const open = (d.faults || []).filter(f => f.state === 'new' || f.state === 'doing').length, rep = (kd().reports || []).filter(r => r.st === 'new').length;
  if (open || rep) h += `<a class="alert red" data-go="house:mnt">${ic('alert')}<div style="flex:1"><b>أعطال مفتوحة: ${open}</b><div class="mut">${rep ? `بلاغات جديدة من العاملين: ${rep}` : 'شوف الصيانة والأعطال'}</div></div>${ic('next', 18)}</a>`;
  for (const r of ['a', 'b']) { const ow = foodOwed(d, r); if (ow > 0) h += `<a class="alert acc" data-go="food:buys">${ic('cart')}<div style="flex:1"><b>البيت مديون لـ${esc(who(r))} ${money(ow)}</b><div class="mut">ماجلة اندفعت من محفظته. حوّلها أو صفّرها من المشتريات.</div></div>${ic('next', 18)}</a>`; }
  const al = alerts();
  if (al.length) h += `<div class="sec">تنبيهات ثانية (${al.length})</div>` + al.slice(0, 3).map(alertH).join('') + (al.length > 3 ? `<details><summary class="btn ghost w" style="list-style:none">عرض الكل (${al.length})</summary><div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">${al.slice(3).map(alertH).join('')}</div></details>` : '');
  h += `<button class="btn ghost w" data-do="early">الراتب نزل بدري؟ غيّر بداية الشهر الجاي</button>`;
  return h;
};
function dueRow(x) {
  const late = x.late || (x.per < curPer(sd()) && x.st !== 'paid');
  const right = x.st === 'paid' ? `<b>${money(x.paid)}</b>` : x.st === 'cancel' ? '<span class="mut">ملغى</span>' : `<button class="btn sm ${late ? 'red' : 'ghost'}" data-do="payDue" data-key="${x.key}">${x.to && x.kind !== 'fund' ? 'تم التحويل' : x.kind === 'fund' ? 'تمت الإضافة' : 'تم الدفع'}</button>`;
  const sub = [late ? perName(x.per) : 'يوم ' + x.day, x.variable && !x.final && !x.paid ? 'متغير' + (x.amount ? ' · تقديري ' + fm(x.amount) : '') : (x.st === 'partial' ? `مدفوع ${fm(x.paid)} من ${fm(x.amount)}` : fm(x.amount) + ' د.ب'), x.covered ? 'من المخصص' : '', x.dedSum ? `قسط قرض ${fm(x.dedSum)}` : ''].filter(Boolean).join(' · ');
  return `<div class="row"><div class="f tap" data-do="dueMenu" data-key="${x.key}" style="cursor:pointer"><b>${esc(x.name)}</b> ${stChip(x.st, late)}<div class="mut small">${sub}</div></div>${right}</div>`;
}

// ---------------- money ----------------
VIEWS.money = () => {
  const s = segV('money', 'inc');
  let h = hdr('الميزانية', '') + segH('money', [['inc', 'المدخول'], ['dist', 'التوزيع'], ['save', 'الادخار'], ['debt', 'الديون'], ['tx', 'الحركات']]);
  if (s !== 'tx' && s !== 'debt') h += perNav();
  return h + ({ inc: vInc, dist: vDist, save: vSave, debt: vDebt, tx: vTx })[s]();
};
function vInc() {
  const d = sd(), I = incDues(d, PER), exp = sum(I.filter(i => i.st !== 'cancel'), i => i.amount), got = sum(I, i => i.got);
  let h = `<div class="card"><div class="mut">المستلم من المتوقع</div><div class="big">${money(got)} <span class="mut" style="font-size:15px">من ${fm(exp)}</span></div>${bar(got, exp)}<div class="mut small" style="margin-top:6px">المتوقع ما يدخل رصيد البيت إلا لما تضغط «استلام».</div></div>`;
  h += `<div class="sec"><span>مصادر المدخول</span><button class="btn sm ghost" data-do="incAdd">${ic('plus', 16)} مدخول</button></div><div class="card">`;
  h += I.length ? I.map(i => `<div class="row"><div class="f tap" data-do="incEdit" data-id="${i.id}" style="cursor:pointer"><b>${esc(i.name)}</b> ${stChip(i.st)}<div class="mut small">يوم ${i.day} · المتوقع ${fm(i.amount)}${i.got ? ` · استلمت ${fm(i.got)}` : ''}${i.st === 'paid' && i.got !== i.amount ? ` · <span style="color:${i.got < i.amount ? 'var(--red)' : 'var(--pri)'}">${i.got < i.amount ? 'أقل' : 'أكثر'} من المتوقع بـ ${fm(Math.abs(i.got - i.amount))}</span>` : ''}</div></div>${i.st === 'paid' ? `<button class="btn sm ghost" data-do="incRecs" data-key="${i.key}">${ic('check', 16)} ${fm(i.got)}</button>` : i.st === 'cancel' ? '' : i.st === 'partial' ? `<button class="btn sm" data-do="recv" data-key="${i.key}">استكمال</button>` : `<div style="display:flex;gap:6px"><button class="btn sm ghost" data-do="recv" data-key="${i.key}" aria-label="مبلغ ثاني">مبلغ ثاني</button><button class="btn sm" data-do="recvQuick" data-key="${i.key}">استلمت</button></div>`}</div>`).join('') : '<div class="empty">ما في مداخيل لهالشهر. ضيف أول مدخول.</div>';
  return h + '</div>';
}
function vDist() {
  const d = sd(), P = picture(d, PER), D = P.dues;
  const R = (l, v, c, sub) => `<div class="row"><div class="f">${l}${sub ? `<div class="mut small">${sub}</div>` : ''}</div><b${c ? ` style="color:${c}"` : ''}>${v}</b></div>`;
  const arrL = sum(P.arrears.filter(x => x.src === 'house' && !x.covered), x => x.left);
  let h = `<div class="card"><div class="mut small" style="margin-bottom:4px">${perName(PER)} باختصار</div>`
    + R('المدخول', `${money(P.incGot)} <span class="mut small">من ${fm(P.incPlan)}</span>`, '', 'المستلم من المتوقع')
    + R('المخطط صرفه', money(P.distPlan), '', 'الالتزامات والمعاشات والماجلة والادخار')
    + R('انصرف هالشهر', money(P.paidOut), '', 'كل اللي طلع من محفظة البيت')
    + `<div style="border-top:1px solid var(--line,#e5e0d8);margin:8px 0"></div>`
    + R('رصيد محفظة البيت', moneyC(P.bal), P.bal < 0 ? 'var(--red)' : '', PER === workPer(d) ? 'لين الحين' : 'آخر هالشهر')
    + R('− باقي ينتظر الدفع', money(P.resDues), P.resDues ? 'var(--acc)' : '', arrL ? `منها متأخرات ${fm(arrL)} د.ب` : '')
    + (P.resFood ? R('− محجوز للماجلة', money(P.resFood), '', 'الباقي من ميزانية الماجلة') : '')
    + (P.resFunds ? R('− محجوز للأهداف', money(P.resFunds)) : '')
    + (P.unfunded ? R('= ناقص', money(P.unfunded), 'var(--red)', 'استلم المدخول أو حوّل للبيت') : R('= يبقى حر', money(P.avail), 'var(--pri)'))
    + `</div>`;
  if (PER > workPer(d)) h += `<div class="alert acc"><div>شهر جاي: هذي توقعات. البنود لمرة وحدة ما تطلع إلا في شهرها.</div></div>`;
  const grp = (title, list, addBtn) => { const open = list.filter(x => x.st !== 'paid' && x.st !== 'cancel').sort((a, b) => dueOn(d, a).localeCompare(dueOn(d, b))), done = list.filter(x => x.st === 'paid' || x.st === 'cancel'), n = list.filter(x => x.st !== 'cancel').length;
    return `<div class="sec"><span>${title} <span class="mut small">· ${n ? `مدفوع ${done.filter(x => x.st === 'paid').length} من ${n} · ` : ''}المجموع ${fm(sum(list, x => x.st === 'cancel' ? 0 : Math.max(x.amount, x.paid)))} د.ب</span></span>${addBtn || ''}</div><div class="card">${list.length ? (open.length ? open.map(dueRow).join('') : '<div class="mut small" style="padding:6px 0">كلها مدفوعة ✓</div>') + (done.length ? `<details><summary class="mut small" style="cursor:pointer;padding:6px 0">المدفوعة (${done.length})</summary>${done.map(dueRow).join('')}</details>` : '') : '<div class="empty">ما في</div>'}</div>`; };
  if (P.arrears.length && PER === workPer(d)) h += grp('متأخرات من شهور قبل', P.arrears);
  h += grp('المصاريف: التزامات ومعاشات', D.filter(x => x.kind === 'bill' || x.kind === 'temp' || x.kind === 'staff'), `<button class="btn sm ghost" data-do="oblAdd">${ic('plus', 16)} التزام</button>`);
  h += grp('التحويلات (مو مصاريف): الماجلة والمعاشات الشخصية', D.filter(x => x.kind === 'allow' || x.kind === 'food'), `<button class="btn sm ghost" data-do="allowAdd">${ic('plus', 16)} دفعة</button>`);
  const f = P.food;
  if (f.env) h += `<div class="sec"><span>الماجلة</span><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div>` + foodCardEnv(f);
  else h += `<div class="sec"><span>الماجلة</span><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div><div class="card">
    ${kv('مرحّل من الشهر اللي قبل', moneyC(f.carry))}${kv('مخصص هالشهر', money(f.alloc), 'data-do="foodAlloc"')}${f.tops ? kv('زيادات', money(f.tops)) : ''}${f.refunds ? kv('مسترد', money(f.refunds)) : ''}${kv('المشتريات', money(f.spent))}
    ${bar(f.spent, f.avail, f.bal < 0)}<div class="row"><div class="f"><b>${f.bal < 0 ? 'العجز' : 'المتبقي'}</b></div><b style="color:${f.bal < 0 ? 'var(--red)' : 'var(--pri)'}">${money(f.bal)}</b></div></div>`;
  { const LN = txOf(d, t => t.type === 'loan' && t.per === PER && t.from === 'house'); if (LN.length) h += `<div class="sec"><span>سلف للعاملين من البيت <span class="mut small">· ${fm(sum(LN, t => t.amount))} د.ب، ترجع على أقساط</span></span></div><div class="card">${LN.map(t => kv(esc(t.name), money(t.amount))).join('')}</div>`; }
  if (D.some(x => x.kind === 'debt')) h += grp('سداد الديون', D.filter(x => x.kind === 'debt'));
  h += grp('الادخار والمخصصات', D.filter(x => x.kind === 'save' || x.kind === 'fund'), `<button class="btn sm ghost" data-do="saveAdd">${ic('plus', 16)} ادخار</button>`);
  h += `<button class="btn ghost w" data-go="close">${ic('list', 18)} تقرير الشهر والإغلاق</button>`;
  return h;
}
function vSave() {
  const d = sd(), SA = (d.sav || []).filter(a => !a.archived), tot = sum(SA, a => acctBal(d, 'sav:' + a.id, PER)), resv = sum((d.funds || []).filter(f => !f.deleted && f.acct !== 'house'), f => Math.max(0, fundBal(d, f, PER)));
  let h = SA.length ? `<div class="card"><div class="mut">كل الادخار</div><div class="big">${money(tot)}</div><div class="trio" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><div class="mut small">محجوز لأهداف</div><b style="color:var(--acc)">${money(resv)}</b></div><div><div class="mut small">حر</div><b style="color:${tot - resv < 0 ? 'var(--red)' : 'var(--pri)'}">${money(tot - resv)}</b></div></div>
    <details class="mut small" style="margin-top:6px"><summary style="cursor:pointer">الفرق بين الادخار والمخصص</summary>الادخار = فلوس تتجمع لك بدون موعد. المخصص (الهدف) = مبلغ تجمعه لشي معروف بموعد، مثل التأمين أو التذاكر، والتطبيق يحسب كم تحط كل شهر عشان يكتمل في وقته.</details></div>` : '';
  h += `<div class="card">${kv('رصيد محفظة البيت الافتتاحي', money((d.settings || {}).houseOpen || 0) + ` <span class="mut small">${dmy((d.settings || {}).houseOpenDate)}</span>`, 'data-do="houseOpen"')}${kv('بداية التسجيل', esc(perName(firstPer(d))))}</div><div class="sec"><span>حسابات الادخار</span><button class="btn sm ghost" data-do="savAdd">${ic('plus', 16)} حساب</button></div>`;
  for (const a of d.sav || []) {
    if (a.archived) continue; const bal = acctBal(d, 'sav:' + a.id, PER), fs = (d.funds || []).filter(f => !f.deleted && f.acct === a.id), inF = sum(fs, f => Math.max(0, fundBal(d, f, PER)));
    h += `<div class="card"><div class="row"><div class="f tap" data-do="savEdit" data-id="${a.id}" style="cursor:pointer"><b>${esc(a.name)}</b><div class="mut small">افتتاحي ${fm(a.open)} بتاريخ ${dmy(a.openDate)}</div></div><b class="big" style="font-size:22px">${money(bal)}</b></div>
      <div class="row"><div class="f mut">مخصص لأهداف</div><b>${money(inF)}</b></div><div class="row"><div class="f mut">غير مخصص</div><b style="color:${bal - inF < 0 ? 'var(--red)' : 'inherit'}">${money(bal - inF)}</b></div>
      <div class="btns"><button class="btn sm ghost" data-do="xfer" data-from="house" data-to="sav:${a.id}">من البيت للادخار</button><button class="btn sm ghost" data-do="xfer" data-from="sav:${a.id}" data-to="house">للبيت</button></div></div>`;
  }
  h += `<div class="sec"><span>الأهداف والمخصصات</span><button class="btn sm ghost" data-do="fundAdd">${ic('plus', 16)} هدف</button></div>`;
  const F = (d.funds || []).filter(f => !f.deleted);
  h += F.length ? F.map(f => {
    const bal = fundBal(d, f, PER), pct = f.target ? Math.min(100, bal / f.target * 100) : 0, mo = fundMonthly(d, f, PER), duePer = f.due ? perOf(d, f.due) : '';
    const late = f.due && f.due < today() && bal < f.target, st = bal >= f.target ? ['ممول بالكامل', ''] : late ? ['متأخر', 'red'] : ['يتجمع', 'acc'];
    return `<div class="card" data-do="fundMenu" data-id="${f.id}" style="cursor:pointer;display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(f.name)}</b><span class="chip ${st[1]}">${st[0]}</span></div>
      <div class="mut small">المطلوب ${fm(f.target)} · المتجمع ${fm(bal)} · الباقي ${fm(Math.max(0, f.target - bal))} · ${Math.round(pct)}%</div>${bar(bal, f.target)}
      ${(() => { if (!f.due || bal >= f.target) return ''; const n = Math.max(1, monthIdx(perOf(d, f.due)) - monthIdx(PER) + 1), need = Math.ceil(Math.max(0, f.target - bal) / n); return `<div class="small" style="color:${mo < need ? 'var(--red)' : 'var(--pri)'}">تحتاج ${fm(need)} د.ب كل شهر لـ ${n} شهر عشان يكتمل يوم ${dmy(f.due)}${mo < need ? ` · الدفعة الحالية أقل بـ ${fm(need - mo)}` : ' ✓'}</div>`; })()}
      <div class="mut small">الدفعة الشهرية ${fm(mo)}${f.monthly == null ? ' (محسوبة)' : ''}${f.due ? ' · الموعد ' + dmy(f.due) : ''} · في ${esc(acctName(f.acct === 'house' ? 'house' : 'sav:' + f.acct))}${duePer && duePer < PER ? '' : ''}</div></div>`;
  }).join('') : '<div class="card empty">مثل تأمين السيارة أو تذاكر العاملين: تحط مبلغ كل شهر لين يجي الموعد.</div>';
  return h;
}
const TXT = { foodback: 'ترجيع ماجلة', inc: 'استلام', pay: 'دفع', xfer: 'تحويل', fund: 'مخصص', buy: 'مشتريات', refund: 'استرداد', exp: 'مصروف', loan: 'قرض عامل', adj: 'تصحيح' };
function vTx() {
  const d = sd(); const T = (d.tx || []).slice().sort((a, b) => (b.date + b.t).localeCompare(a.date + a.t));
  let h = `<input class="inp" id="hs" placeholder="دوّر: اسم، مبلغ، محل…" style="margin-top:2px"><div class="mut small" id="hsum"></div><div class="card">`;
  h += T.length ? T.slice(0, 400).map(t => {
    const sign = t.to === 'house' && t.from !== 'house' ? '+' : t.from === 'house' && t.to !== 'house' ? '−' : '';
    return `<div class="row tap" data-hrow data-s="${esc(((t.name || '') + ' ' + (t.shop || '') + ' ' + (t.note || '') + ' ' + TXT[t.type] + ' ' + fm(t.amount)).toLowerCase())}" data-do="txOpen" data-id="${t.id}" style="${t.status === 'void' ? 'opacity:.5' : ''}"><div class="f"><b class="${t.status === 'void' ? 'strike' : ''}">${esc(t.name || TXT[t.type])}</b><div class="mut small">${TXT[t.type] || t.type} · ${dmy(t.date)} · ${esc(who(t.by))}${t.status === 'void' ? ' · ملغاة' : ''} · ${esc(acctName(t.from || 'ext'))} ← ${esc(acctName(t.to || 'ext'))}</div></div><b class="num">${sign}${fm(t.amount)}</b></div>`;
  }).join('') : '<div class="empty">ما في حركات للحين</div>';
  return h + '</div>';
}
function foodCardEnv(f) {
  return `<div class="card"><div class="trio" style="margin-top:0;padding-top:0;border-top:0"><div><div class="mut small">المخطط</div><b>${money(f.plan)}</b></div><div><div class="mut small">انحول</div><b>${money(f.fromHouse)}</b></div><div><div class="mut small">باقي يتحول</div><b style="color:${f.plan - f.fromHouse > 0 ? 'var(--acc)' : 'inherit'}">${money(Math.max(0, f.plan - f.fromHouse))}</b></div></div>${f.carry ? kv('باقي من قبل', moneyC(f.carry)) : ''}${kv('من البيت (الالتزام)', money(f.fromHouse), 'data-do="foodAlloc"')}${f.fromA ? kv('من ' + esc(who('a')), money(f.fromA)) : ''}${f.fromB ? kv('من ' + esc(who('b')), money(f.fromB)) : ''}${f.refunds ? kv('مسترد', money(f.refunds)) : ''}
    ${kv('المشتريات', money(f.spent))}${f.priv ? `<div class="mut small">منها ${fm(f.priv)} اندفعت من محافظ شخصية</div>` : ''}${f.extraA ? kv('دفعها ' + esc(who('a')) + ' فوق المخصص', money(f.extraA)) : ''}${f.extraB ? kv('دفعتها ' + esc(who('b')) + ' فوق المخصص', money(f.extraB)) : ''}${f.card ? kv('منها بالبطاقة (تنخصم من الماجلة، والبيت يسدد البطاقة)', money(f.card)) : ''}${f.extra ? kv('<b>كل الماجلة هالشهر</b>', `<b>${money(f.spent + f.extra)}</b>`) : ''}
    ${bar(f.spent, Math.max(f.avail, 1), f.bal < 0)}<div class="row"><div class="f"><b>${f.bal < 0 ? 'بالسالب' : 'المتبقي'}</b></div><b style="color:${f.bal < 0 ? 'var(--red)' : 'var(--pri)'}">${money(f.bal)}</b></div>
    ${f.bal > 0 && (sd().sav || []).some(x => !x.archived) ? `<button class="btn sm ghost" data-do="xfer" data-from="food" data-to="sav:${(sd().sav || []).find(x => !x.archived).id}" style="margin-top:6px">حوّل الباقي للادخار</button>` : ''}
    ${!f.fromHouse && f.plan ? `<div class="alert acc"><div>الماجلة (${fm(f.plan)}) للحين ما انحولت لها فلوس هالشهر. اضغط «تم التحويل» عليها في الالتزامات.</div></div>` : ''}</div>`;
}
VIEWS.close = () => {
  const d = sd(), c = closeSnap(d, PER), done = (d.closed || {})[PER];
  let h = hdr('تقرير ' + perName(PER), perRange(d, PER), 'money:dist') + perNav();
  if (PER >= firstPer(d)) {
    const pc = picture(d, PER), live = PER >= curPer(d) && !done, incL = Math.max(0, pc.incPlan - pc.incGot), res = pc.avail + (live ? incL : 0), sav = (d.sav || []).find(x => !x.archived), dbt = (d.debts || []).find(x => !x.deleted && !x.closed);
    h += `<div class="card" style="border:2px solid ${res < 0 ? 'var(--red)' : 'var(--pri)'}"><div class="mut">${live ? 'النتيجة المتوقعة لـ' : 'نتيجة '}${perName(PER)}</div><div class="big" style="color:${res < 0 ? 'var(--red)' : 'var(--pri)'}">${res > 0 ? 'فائض' : res < 0 ? 'عجز' : 'تعادل'} ${money(Math.abs(res))}</div>
      <div class="mut small">رصيد البيت آخر الشهر ${fm(c.close)}${pc.reserved ? ` ناقص المحجوز ${fm(pc.reserved)} (${[pc.resDues ? 'التزامات ومتأخرات ' + fm(pc.resDues) : '', pc.resFunds ? 'مخصصات ' + fm(pc.resFunds) : '', pc.resFood ? 'ماجلة ' + fm(pc.resFood) : ''].filter(Boolean).join('، ')})` : ''}${live && incL ? `، زائد الباقي من المدخول ${fm(incL)}` : ''}. ${res < 0 ? 'العجز ينتقل للشهر الجاي بروحه.' : res > 0 ? 'الفائض يبقى في البيت إلا إذا نقلته:' : ''}</div>
      ${res > 0 && !done ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${sav ? `<button class="btn sm" data-do="xfer" data-from="house" data-to="sav:${sav.id}">حوّله للادخار</button>` : ''}${dbt ? `<button class="btn sm ghost" data-do="debtPay" data-id="${dbt.id}">حطه على ${esc(dbt.name)}</button>` : ''}</div>` : ''}</div>`;
  }
  h += `<div class="card">${kv('الرصيد الافتتاحي', moneyC(c.open))}${kv('إجمالي المستلم', money(c.received))}${kv('تحويلات داخلة (مساهمات، من الادخار)', money(c.transIn))}${kv('إجمالي المدفوع', money(c.paid))}${kv('تحويل للمعاشات الشخصية', money(c.toWallets))}${kv('للادخار', money(c.toSav))}${kv('الرصيد الختامي', moneyC(c.close))}</div>`;
  h += `<div class="card">${kv('باقي من التزامات الشهر', money(c.left))}${kv('المتأخرات حتى نهاية الشهر', money(c.arrears))}${kv('المتوقع ناقص المخطط', moneyC(c.surplus))}${kv('فرق المطابقة', `<span style="color:${c.diff ? 'var(--red)' : 'var(--pri)'}">${c.diff} فلس</span>`)}</div>`;
  h += `<div class="mut small">الرصيد ينتقل للشهر الجاي بروحه، وما ينحسب دخل جديد. غير المدفوع يطلع متأخر في الشهر الجاي.</div>`;
  h += done ? `<div class="alert pri"><div>تم إغلاق الشهر بتاريخ ${dmy(dateIn(new Date(done.t)))} بواسطة ${esc(who(done.by))}. تقدر ترجع تعدل عليه، والتقرير يتحدث.</div></div><button class="btn ghost w" data-do="reopenMonth">افتح ${perName(PER)} من جديد</button>` : (canClose(d, PER) ? `<button class="btn w" data-do="closeMonth">إغلاق ${perName(PER)}</button>` : `<div class="mut">${PER < firstPer(d) ? 'هالشهر قبل بداية التسجيل، ما يحتاج إغلاق.' : PER > openPer(d) ? 'سكّر ' + perName(openPer(d)) + ' أول.' : 'تقدر تغلق الشهر لما يبدأ.'}</div>`);
  return h;
};
VIEWS.log = () => {
  const L = sd().log || [];
  return hdr('سجل العمليات المشتركة', 'كل تعديل مشترك: مين سواه ومتى', 'home') + `<input class="inp" id="hs" placeholder="دوّر في السجل"><div class="card">${L.length ? L.slice(0, 400).map(l => `<div class="row" data-hrow data-s="${esc(((l.msg || '') + ' ' + who(l.by)).toLowerCase())}"><div class="f"><b>${esc(who(l.by))}</b> ${esc(l.msg)}<div class="mut small">${new Date(l.t).toLocaleString('ar-BH-u-nu-latn', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' })}</div></div></div>`).join('') : '<div class="empty">ما في شي للحين</div>'}</div>`;
};

// ---------------- events ----------------
const DO = {};
DO.syncNow = () => { toast('لحظة…'); refresh(); };
DO.recvQuick = x => { const i = findDue(x.key); if (!i || i.st !== 'unpaid') return; const op = 'rq' + Date.now() + Math.random().toString(36).slice(2, 6);
  act(S.s, d => { const f = incDues(d, i.per).find(y => y.key === x.key); if (!f || f.got) stop('هالمدخول انسجل من جهاز ثاني قبل شوي.'); if (!addTx(d, { id: op, type: 'inc', to: 'house', from: 'ext', amount: f.amount, date: today() < startOf(d, i.per) ? startOf(d, i.per) : today(), per: i.per, dueKey: x.key, name: i.name })) return false; }, `استلم ${i.name} ${fm(i.amount)}`).then(() => toast(`انسجل ${fm(i.amount)} د.ب. إذا المبلغ غير، عدّله من الحركات.`)); };
DO.closeOld = () => { const d = sd(), op = openPer(d); PER = op < curPer(d) ? op : addMonths(workPer(d), -1); V.sub = 'close'; render(); };
DO.recon = () => { const P = picture(sd(), workPer(sd())); form({ title: 'مطابقة مع البنك', note: `رصيد محفظة البيت في التطبيق: <b>${fm(P.bal)}</b> د.ب. اكتب الرصيد اللي في تطبيق البنك الحين.`, fields: [{ k: 'bank', label: 'الرصيد في البنك', type: 'money', req: true, zero: true, neg: true }, { k: 'note', label: 'ملاحظة', more: true }], saveLabel: 'طابق',
  onSave: v => { const diff = v.bank - P.bal; return act(S.s, d => { d.recon = d.recon || []; d.recon.push({ date: today(), t: Date.now(), by: ROLE, bank: v.bank, app: P.bal, diff, note: v.note }); if (d.recon.length > 60) d.recon.splice(0, d.recon.length - 60); }, diff ? `مطابقة البنك: فرق ${fm(diff)}` : 'مطابقة البنك: مطابق').then(() => toast(diff ? `في فرق ${fm(diff)} د.ب. ${diff > 0 ? 'البنك أكثر: يمكن مدخول ما انسجل.' : 'البنك أقل: يمكن مصروف ما انسجل.'}` : 'مطابق ✓')); } }); };
function wire() {
  document.addEventListener('click', e => {
    const z = e.target.closest('img[data-zoom]'); if (z && z.src) { const ov = document.createElement('div'); ov.className = 'ov'; ov.style.alignItems = 'center'; ov.innerHTML = `<img src="${z.src}" style="max-width:96%;max-height:90vh;border-radius:12px">`; ov.onclick = () => ov.remove(); document.body.appendChild(ov); return; }
    const t = e.target.closest('[data-tab],[data-go],[data-seg],[data-per],[data-do]'); if (!t) return;
    if (t.dataset.tab) { V.tab = t.dataset.tab; V.sub = null; if (V.tab === 'money' || V.tab === 'me') PER = workPer(sd()); return render(); }
    if (t.dataset.go) { const g = t.dataset.go; if (g.startsWith('staff:') || g === 'log' || g === 'close') { V.sub = g; } else { const [tab, seg] = g.split(':'); V.tab = tab; V.sub = null; if (seg) V.seg[tab] = seg; } return render(); }
    if (t.dataset.seg) { const [n, v] = t.dataset.seg.split(':'); V.seg[n] = v; V.keepScroll = true; return render(); }
    if (t.dataset.per) { const k = +t.dataset.per; PER = k === 0 ? workPer(sd()) : addMonths(PER, k); V.keepScroll = true; return render(); }
    if (t.dataset.do && DO[t.dataset.do]) { e.preventDefault(); e.stopPropagation(); DO[t.dataset.do](t.dataset, t); }
  });
  document.addEventListener('change', e => { const t = e.target.closest('[data-chg]'); if (t && DO[t.dataset.chg]) DO[t.dataset.chg](t.dataset, t); });
}
const findDue = key => { const [k, id, per] = key.split(':'); const d = sd(); const list = k === 'inc' ? incDues(d, per) : dues(d, per); return list.find(x => x.key === key); };
const srcOpts = (incSav, incCard) => [['house', 'محفظة البيت'], [ROLE, 'محفظتي (' + ME.name + ')']].concat(incSav ? (sd().sav || []).filter(a => !a.archived).map(a => ['sav:' + a.id, a.name]) : []).concat(incCard ? (sd().debts || []).filter(x => !x.deleted && !x.closed && x.kind === 'card').map(x => ['debt:' + x.id, x.name]) : []);

Object.assign(DO, {
  // ----- incomes
  incAdd: () => incForm(),
  incEdit: x => incForm((sd().incomes || []).find(i => i.id === x.id)),
  recv: x => recvForm(x.key),
  qRecv: () => { const I = incDues(sd(), workPer(sd())).filter(i => i.st === 'unpaid' || i.st === 'partial'); pick('استلام مدخول', I.map(i => [esc(i.name), `${i.st === 'partial' ? 'باقي ' + fm(i.left) : 'المتوقع ' + fm(i.amount)} د.ب`, () => recvForm(i.key)]).concat([['مدخول جديد', 'ضيف مصدر', () => incForm()]])); },
  incRecs: x => { const T = txOf(sd(), t => t.dueKey === x.key); pick('الاستلامات', T.map(t => [money(t.amount), dmy(t.date) + ' · ' + esc(who(t.by)), () => txOpenForm(t.id)]).concat([['استلام إضافي', 'نفس الشهر', () => recvForm(x.key, true)]])); },
  // ----- dues
  payDue: x => payForm(x.key),
  qPay: () => { const P = picture(sd(), workPer(sd())); const L = P.arrears.concat(P.dues.filter(d => d.st === 'unpaid' || d.st === 'partial')); pick('تسجيل دفع', L.map(d => [esc(d.name) + (d.late ? ' <span class="chip red">متأخر</span>' : ''), (d.variable && !d.paid ? 'متغير' : 'باقي ' + fm(d.left)) + ' · ' + perName(d.per), () => payForm(d.key)]).concat([['مصروف ثاني للبيت', 'شي مو في الالتزامات', () => expForm()]])); },
  dueMenu: x => {
    const d = findDue(x.key); if (!d) return; const items = [];
    if (d.oblId) items.push(['تعديل ' + esc(d.name), 'المبلغ، الموعد، التكرار', () => oblForm((sd().obls || []).find(o => o.id === d.oblId))]);
    if (d.staffId) items.push(['ملف العامل', '', () => { V.sub = 'staff:' + d.staffId; render(); }]);
    if (d.fundId && d.kind === 'fund') items.push(['المخصص', '', () => DO.fundMenu({ id: d.fundId })]);
    if (d.st !== 'paid' && d.st !== 'cancel') items.push(['مبلغ مختلف لهالشهر بس', 'ما يغير الشهور الثانية', () => dueAmtForm(d)]);
    if (d.paid) items.push(['الدفعات المسجلة', fm(d.paid) + ' د.ب', () => { const T = txOf(sd(), t => t.dueKey === d.key); pick('الدفعات', T.map(t => [money(t.amount), dmy(t.date) + ' · ' + esc(who(t.by)), () => txOpenForm(t.id)])); }]);
    if (d.st !== 'cancel' && !d.paid) items.push(['إلغاء هالاستحقاق', 'لهالشهر بس', () => act(S.s, s => { s.dueX = s.dueX || {}; s.dueX[d.key] = { ...(s.dueX[d.key] || {}), cancel: true }; }, `ألغى استحقاق ${d.name} (${perName(d.per)})`).then(render)]);
    if (d.st === 'cancel') items.push(['رجّع الاستحقاق', '', () => act(S.s, s => { delete (s.dueX[d.key] || {}).cancel; }, `رجّع استحقاق ${d.name}`).then(render)]);
    pick(esc(d.name) + ' · ' + perName(d.per), items);
  },
  oblAdd: () => oblForm(),
  allowAdd: () => oblForm(null, 'allow'),
  saveAdd: () => oblForm(null, 'save'),
  expForm: () => expForm(),
  // ----- money moves
  xfer: x => xferForm(x.from, x.to),
  houseOpen: () => { const st = sd().settings; form({ title: 'رصيد محفظة البيت الافتتاحي', note: 'المبلغ اللي كان في البيت يوم بداية التسجيل (' + dmy(st.houseOpenDate) + '). ما ينحسب دخل.', fields: [{ k: 'amount', label: 'المبلغ', type: 'money', zero: true, neg: true, value: st.houseOpen || 0 }], onSave: v => act(S.s, d => { d.settings.houseOpen = v.amount || 0; }, 'رصيد البيت الافتتاحي ' + fm(v.amount || 0)) }); },
  txOpen: x => txOpenForm(x.id),
  // ----- food budget
  foodAlloc: () => form({ title: 'مخصص الماجلة · ' + perName(PER), fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true, zero: true, value: foodEnv(sd()) ? foodPlan(sd(), PER) : foodPer(sd(), PER).alloc }, { k: 'all', label: 'نفس المبلغ لكل الشهور الجاية', type: 'check', value: true }], onSave: v => act(S.s, d => { d.foodAlloc = d.foodAlloc || {}; if (v.all) { for (const p of Object.keys(d.foodAlloc)) if (p >= PER) delete d.foodAlloc[p]; for (const p of perList(firstPer(d), addMonths(PER, -1))) if (d.foodAlloc[p] == null) d.foodAlloc[p] = d.settings.foodBase || 0; d.settings.foodBase = v.amount; } else d.foodAlloc[PER] = v.amount; }, `مخصص الماجلة ${fm(v.amount)} (${perName(PER)})`) }),
  topup: () => form({ title: 'زيادة على الماجلة', note: 'من البيت: يزيد المخصص من المتاح. من محفظتك: ينخصم منك ويدخل البيت.', fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true }, { k: 'from', label: 'من وين', type: 'seg', opts: [['house', 'من ميزانية البيت'], [ROLE, 'من محفظتي']], value: 'house' }, { k: 'note', label: 'ملاحظة' }],
    onSave: (v, op) => act(S.s, d => { if (foodEnv(d)) { if (d.tx.some(t => t.id === op)) return false; return addTx(d, { id: op, type: 'xfer', from: v.from, to: 'food', foodTop: true, amount: v.amount, per: PER, name: 'زيادة للماجلة من ' + (v.from === 'house' ? 'البيت' : ME.name), note: v.note }); } if (v.from === 'house') { d.foodTop = d.foodTop || []; if (d.foodTop.some(x => x.id === op)) return false; d.foodTop.push({ id: op, per: PER, amount: v.amount, note: v.note, by: ROLE, t: Date.now() }); } else return addTx(d, { id: op, type: 'xfer', from: ROLE, to: 'house', foodTop: true, amount: v.amount, per: PER, name: 'زيادة للماجلة من ' + ME.name, note: v.note }); }, `زيادة للماجلة ${fm(v.amount)} ${v.from === 'house' ? 'من البيت' : 'من ' + ME.name}`) }),
  early: () => { const np = addMonths(curPer(sd()), 1), cur = startOf(sd(), np); form({ title: 'بداية ' + perName(np), note: 'إذا نزل الراتب قبل يوم 26، الشهر الجديد يبدأ من يومها. الشهر الحالي ينتهي قبلها بيوم.', fields: [{ k: 'date', label: 'يبدأ من', type: 'date', value: cur, req: true, check: v => v < addDays(cur, -10) || v > addDays(cur, 5) ? 'تاريخ بعيد عن موعد الراتب' : '' }], onSave: v => act(S.s, d => { d.settings.starts = d.settings.starts || {}; d.settings.starts[np] = v.date; }, 'بداية ' + perName(np) + ': ' + dmy(v.date)) }); },
  reopenMonth: () => act(S.s, d => { if (!(d.closed || {})[PER]) return false; delete d.closed[PER]; for (const t of d.tx || []) if (t.closeSweep === PER && t.status !== 'void') { t.status = 'void'; t.voidAt = Date.now(); t.voidRole = ROLE; } }, 'فتح ' + perName(PER) + ' من جديد'),
  closeMonth: () => { const d0 = sd(), c = closeSnap(d0, PER), sw = foodSweep(d0, PER); const go = () => act(S.s, d => { d.closed = d.closed || {}; if (d.closed[PER] || !canClose(d, PER)) return false; const w = foodSweep(d, PER), dt = endOf(d, PER), n = Date.now();
      if (w.house) addTx(d, { id: 'fsh' + n, type: 'xfer', from: 'food', to: 'house', amount: w.house, per: PER, date: dt, name: 'من الماجلة للبيت (مقابل مشتريات البطاقة)', closeSweep: PER });
      if (w.sav) addTx(d, { id: 'fss' + n, type: 'xfer', from: 'food', to: w.savTo, amount: w.sav, per: PER, date: dt, name: w.savTo === 'house' ? 'باقي الماجلة رجع للبيت' : 'باقي الماجلة للادخار', closeSweep: PER });
      if (w.cover) addTx(d, { id: 'fsc' + n, type: 'xfer', from: 'house', to: 'food', amount: w.cover, per: PER, date: dt, name: 'البيت غطى عجز الماجلة', closeSweep: PER });
      d.closed[PER] = { t: n, by: ROLE, snap: closeSnap(d, PER) }; }, 'إغلاق ' + perName(PER)).then(() => { PER = workPer(sd()); V.sub = null; V.tab = 'money'; V.seg.money = 'dist'; render(); });
    const L = [c.left > 0 ? `باقي ${fm(c.left)} د.ب ما اندفع، وبيطلع متأخر في الشهر الجاي.` : '', sw.sav ? `باقي الماجلة ${fm(sw.sav)} د.ب بيروح ${sw.savTo === 'house' ? 'للبيت' : 'لـ' + acctName(sw.savTo)}.` : '', sw.house ? `${fm(sw.house)} د.ب من الماجلة ترجع للبيت مقابل مشتريات البطاقة.` : '', sw.cover ? `البيت بيغطي عجز الماجلة ${fm(sw.cover)} د.ب.` : ''].filter(Boolean);
    if (L.length) return pick('إغلاق ' + perName(PER), [['أغلق الشهر', L.join(' '), go], ['رجوع', '', () => { }]]); return go(); },
});

function incForm(i) {
  const per = PER, cur = i ? amountAt(i.amounts, per) : null;
  form({
    title: i ? i.name : 'مدخول جديد', note: i ? 'تغيير المبلغ يسري من الشهر المعروض وبعده. الشهور اللي قبل تبقى مثل ما هي.' : '',
    fields: [{ k: 'name', label: 'اسم المدخول', req: true, value: i && i.name }, { k: 'amount', label: 'المبلغ المتوقع', type: 'money', req: true, value: cur }, { k: 'freq', label: 'التكرار', type: 'seg', opts: [['monthly', 'كل شهر'], ['once', 'مرة وحدة']], value: (i && i.freq) || 'monthly', more: true },
      { k: 'day', label: 'يوم الاستلام', type: 'qty', value: (i && i.day) || 26, req: true, check: v => v > 31 ? 'يوم من 1 إلى 31' : '' }, { k: 'from', label: 'يبدأ من شهر', type: 'month', value: (i && i.from) || per, show: v => v.freq !== 'once', more: true }, { k: 'to', label: 'ينتهي في شهر (اختياري)', type: 'month', value: i && i.to, show: v => v.freq !== 'once', more: true, check: (v, all) => v && all.from && v < all.from ? 'النهاية قبل البداية' : '' }, { k: 'note', label: 'ملاحظات', value: i && i.note, more: true }],
    onDelete: i ? () => act(S.s, d => { const x = d.incomes.find(y => y.id === i.id); const T = txOf(d, t => (t.dueKey || '').startsWith('inc:' + i.id + ':')), last = T.map(t => t.per).sort().pop(); if (T.length) { x.to = last >= PER ? last : addMonths(PER, -1); } else x.deleted = true; }, 'أوقف المدخول ' + i.name) : null, delLabel: 'إيقاف المدخول (يبقى تاريخه)',
    onSave: (v, op) => act(S.s, d => {
      d.incomes = d.incomes || [];
      if (!i) { d.incomes.push({ id: op, name: v.name, freq: v.freq, per: v.freq === 'once' ? per : undefined, day: v.day, from: v.from || per, to: v.to || '', note: v.note, amounts: [{ from: v.from || per, amount: v.amount }] }); return; }
      const x = d.incomes.find(y => y.id === i.id); Object.assign(x, { name: v.name, freq: v.freq, day: v.day, from: v.from || x.from, to: v.to || '', note: v.note });
      if (v.amount !== amountAt(x.amounts, per)) x.amounts = setAmountFrom(x.amounts, per < x.from ? x.from : per, v.amount);
    }, (i ? 'عدّل المدخول ' : 'أضاف المدخول ') + v.name)
  });
}
function recvForm(key, extraOk) {
  const i = findDue(key); if (!i) return;
  form({
    title: 'استلام: ' + i.name, note: `${perName(i.per)} · المتوقع ${fm(i.amount)}${i.got ? ` · استلمت قبل ${fm(i.got)}` : ''}`,
    fields: [{ k: 'amount', label: 'المبلغ اللي وصل', type: 'money', req: true, value: i.left || i.amount }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'final', label: 'هذا آخر المبلغ (ما بيوصل باقي)', type: 'check', value: false }, { k: 'note', label: 'ملاحظة', more: true }],
    onSave: (v, op, warned) => {
      const now = findDue(key); if (now.st === 'paid' && !extraOk && !warned) return { warn: 'هالمدخول مسجل مستلم بالكامل. متأكد إنه استلام إضافي؟' };
      if (v.amount > now.left && now.left > 0 && !warned) return { warn: `المبلغ أكبر من الباقي (${fm(now.left)}). متأكد؟` };
      return act(S.s, d => { if ((d.tx || []).some(t => t.id === op)) return false; if (!extraOk && sum(txOf(d, t => t.dueKey === key && t.type === 'inc'), t => t.amount) !== (i.got || 0)) stop('هالمدخول انسجل من جهاز ثاني قبل شوي. سكّر النافذة وشوف المسجل.'); if (!addTx(d, { id: op, type: 'inc', to: 'house', from: 'ext', amount: v.amount, date: v.date, per: i.per, dueKey: key, name: i.name, note: v.note })) return false; if (v.final) { d.dueX = d.dueX || {}; d.dueX[key] = { ...(d.dueX[key] || {}), final: true }; } }, `استلم ${i.name} ${fm(v.amount)}`);
    }
  });
}
function payForm(key) {
  const x = findDue(key); if (!x) return;
  const isX = x.to && x.kind !== 'fund' && x.kind !== 'debt', isF = x.kind === 'fund', isD = x.kind === 'debt';
  const f = x.fundId && x.kind !== 'fund' ? (sd().funds || []).find(y => y.id === x.fundId) : null, fb = f ? fundBal(sd(), f) : 0;
  const note = [perName(x.per), x.kind === 'staff' ? `المعاش ${fm(x.gross)}${x.dedSum ? ` − قسط القرض ${fm(x.dedSum)}` : ''} = ${fm(x.amount)}` : '', x.paid ? `مدفوع قبل ${fm(x.paid)}` : '', f ? `متوفر في المخصص ${fm(fb)}` : '', isX ? 'ينخصم من البيت ويدخل ' + acctName(x.to) : ''].filter(Boolean).join(' · ');
  form({
    title: (isX ? 'تحويل: ' : isF ? 'مخصص: ' : 'دفع: ') + x.name, note,
    fields: [{ k: 'amount', label: x.variable ? 'المبلغ الفعلي' : 'المبلغ', type: 'money', req: true, value: x.variable && !x.paid ? (x.amount || '') : x.left },
      { k: 'src', label: 'من وين', type: 'seg', opts: isX || isF || x.covered ? [[x.src, acctName(x.src)]] : srcOpts(true, !isD), value: x.src || 'house', show: () => !isX && !isF && !x.covered }, { type: 'info', html: '<div class="mut small">🔒 الدفع من محفظتك ينسجل في سجل البيت المشترك (المبلغ والاسم يبينون للثاني). رصيد محفظتك وباقي حركاتك تظل خاصة.</div>', show: v => v.src === ROLE },
      { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true },
      { k: 'final', label: 'هذا كامل المبلغ لهالشهر', type: 'check', value: true, show: () => x.variable },
      { k: 'files', label: 'صورة الفاتورة', type: 'photos', more: true, show: () => !isX && !isF }, { k: 'note', label: 'ملاحظة', more: true }],
    onSave: async (v, op, warned) => {
      const now = findDue(key);
      if (now.st === 'paid' && !now.variable) stop('هذا مدفوع من قبل' + (now.paid ? ` (${fm(now.paid)})` : '') + '. ما سجلت شي.');
      if (!x.variable && v.amount > now.left && !warned) return { warn: `المبلغ أكبر من المستحق الباقي (${fm(now.left)}). متأكد؟` };
      const src = v.src || x.src || 'house';
      if (src === 'house' && !warned) { const p = picture(sd(), workPer(sd())); if (v.amount > p.bal) return { warn: `رصيد البيت ${fm(p.bal)} أقل من المبلغ. بيصير عجز ${fm(v.amount - p.bal)}. متأكد إن الدفع صار؟` }; }
      if (f && v.amount > fb && !warned) return { warn: `المتوفر في المخصص ${fm(fb)} أقل من المبلغ. الفرق ${fm(v.amount - fb)} بيطلع عجز في المخصص.` };
      const files = await upPhotos(v.files);
      return act(S.s, d => {
        if ((d.tx || []).some(t => t.id === op)) return false; // this very press is already stored
        const fresh = (key.startsWith('inc') ? incDues(d, x.per) : dues(d, x.per)).find(y => y.key === key);
        if (!fresh || (fresh.st === 'paid' && !fresh.variable)) stop('انسجل من جهاز ثاني قبل شوي. ما سجلت شي.');
        if (!fresh.variable && fresh.paid !== (x.paid || 0) && v.amount > fresh.left) stop(`انسجل دفع من جهاز ثاني قبل شوي. الباقي الحين ${fm(fresh.left)}. ما سجلت شي.`);
        const o = { id: op, amount: v.amount, date: v.date, per: x.per, dueKey: key, name: x.name, note: v.note, inv: files };
        if (x.oblId) o.oblId = x.oblId; if (x.staffId) o.staffId = x.staffId; if (x.fundId) o.fundId = x.fundId;
        if (x.kind === 'staff' && !txOf(d, t => t.dueKey === key).length) o.ded = fresh.ded; // loan installment is booked once, with the first payment
        if (isX) Object.assign(o, { type: 'xfer', from: 'house', to: x.to });
        else if (isF) Object.assign(o, { type: 'fund', from: 'house', to: x.to });
        else if (isD) Object.assign(o, { type: 'pay', from: src, to: x.to, debtId: x.debtId });
        else Object.assign(o, { type: 'pay', from: src, to: 'ext' });
        if (src === ROLE && !isX) o.paidBy = ROLE;
        if (!addTx(d, o)) return false;
        if (x.variable && v.final) { d.dueX = d.dueX || {}; d.dueX[key] = { ...(d.dueX[key] || {}), final: true }; }
        if (f && f.renew && x.kind !== 'fund') { const ff = d.funds.find(y => y.id === f.id); if (ff.due && ff.freq === 'yearly' && perOf(d, ff.due) <= x.per) { ff.due = addMonths(ff.due.slice(0, 7), 12) + ff.due.slice(7); ff.from = addMonths(x.per, 1); } }
      }, `${isX ? 'حوّل' : 'دفع'} ${x.name} ${fm(v.amount)}${src !== 'house' && !isX ? ' من ' + acctName(src) : ''}`);
    }
  });
}
function dueAmtForm(x) { form({ title: x.name + ' · ' + perName(x.per), note: 'مبلغ لهالشهر بس. الشهور الثانية ما تتغير.', fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true, zero: true, value: x.amount }], onSave: v => act(S.s, d => { d.dueX = d.dueX || {}; d.dueX[x.key] = { ...(d.dueX[x.key] || {}), amount: v.amount }; }, `مبلغ ${x.name} لشهر ${perName(x.per)}: ${fm(v.amount)}`) }); }
function expForm(pre = {}) {
  form({
    title: pre.title || 'مصروف للبيت', note: pre.note || '',
    fields: [{ k: 'name', label: 'على شنو', req: true, value: pre.name }, { k: 'amount', label: 'المبلغ', type: 'money', req: true, value: pre.amount }, { k: 'src', label: 'من وين', type: 'seg', opts: srcOpts(true, true), value: pre.src || 'house' }, { type: 'info', html: '<div class="mut small">🔒 الدفع من محفظتك ينسجل في سجل البيت المشترك (المبلغ والاسم يبينون للثاني). رصيد محفظتك وباقي حركاتك تظل خاصة.</div>', show: v => v.src === ROLE }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'files', label: 'صورة الفاتورة', type: 'photos', more: true }, { k: 'note', label: 'ملاحظة', more: true }],
    onSave: async (v, op, warned) => {
      if (v.src === 'house' && !warned) { const p = picture(sd(), workPer(sd())); if (v.amount > p.avail) return { warn: `المتاح للصرف ${fm(p.avail)} أقل من المبلغ. بيقل المتاح عن المحجوز. متأكد؟` }; }
      const files = await upPhotos(v.files);
      return act(S.s, d => { if (!addTx(d, { id: op, type: 'exp', from: v.src, to: 'ext', amount: v.amount, date: v.date, name: v.name, note: v.note, inv: files, faultId: pre.faultId, paidBy: v.src === ROLE ? ROLE : undefined })) return false; if (pre.after) pre.after(d, op); }, `مصروف ${v.name} ${fm(v.amount)}${v.src !== 'house' ? ' من ' + acctName(v.src) : ''}`);
    }
  });
}
function xferForm(from, to) {
  const accts = [['house', 'محفظة البيت'], [ROLE, 'محفظتي']].concat(foodEnv(sd()) ? [['food', 'فلوس الماجلة']] : []).concat((sd().sav || []).filter(a => !a.archived).map(a => ['sav:' + a.id, a.name]));
  form({
    title: 'تحويل', note: 'التحويل مو مصروف ولا دخل: ينقص من حساب ويزيد في الثاني بنفس المبلغ.',
    fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true }, { k: 'from', label: 'من', type: 'select', opts: accts, value: from || 'house' }, { k: 'to', label: 'إلى', type: 'select', opts: accts, value: to || (accts[2] || accts[1])[0], check: (v, all) => v === all.from ? 'نفس الحساب' : '' }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'note', label: 'ملاحظة', more: true }],
    onSave: (v, op, warned) => {
      const bal = v.from === ROLE ? walletBal(sd(), pd(), ROLE) : acctBal(sd(), v.from);
      if (v.amount > bal && !warned) return { warn: `الرصيد في ${acctName(v.from)} ${fm(bal)} أقل من المبلغ. متأكد؟` };
      return act(S.s, d => addTx(d, { id: op, type: 'xfer', from: v.from, to: v.to, amount: v.amount, date: v.date, dueKey: v.to === 'food' && v.from === 'house' && foodEnv(d) ? 'fb:food:' + perOf(d, v.date) : undefined, name: `تحويل من ${acctName(v.from)} إلى ${acctName(v.to)}`, note: v.note }), `حوّل ${fm(v.amount)} من ${acctName(v.from)} إلى ${acctName(v.to)}`);
    }
  });
}
function txOpenForm(id) {
  const t = (sd().tx || []).find(x => x.id === id); if (!t) return;
  const can = t.status !== 'void' && (t.from !== OTHER || t.by === ROLE) && !(t.from === OTHER);
  const info = `<div class="card">${kv('النوع', TXT[t.type] || t.type)}${kv('المبلغ', money(t.amount))}${kv('التاريخ', dmy(t.date))}${kv('الفترة', perName(t.per))}${kv('من', esc(acctName(t.from || 'ext')))}${kv('إلى', esc(acctName(t.to || 'ext')))}${kv('سجّلها', esc(who(t.by)) + ' · ' + new Date(t.t).toLocaleString('ar-BH-u-nu-latn', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }))}${t.shop ? kv('المحل', esc(t.shop)) : ''}${t.note ? kv('ملاحظة', esc(t.note)) : ''}${t.status === 'void' ? kv('الحالة', '<span class="chip red">ملغاة</span>') : ''}${t.fix ? kv('تصحيح لعملية', esc(t.fix)) : ''}</div>${(t.items || []).length ? `<div class="card">${t.items.map(i => kv(esc(i.name) + ` (${i.qty || ''} ${ua(i.unit)})`, i.price ? money(i.price) : '—')).join('')}</div>` : ''}${thumbs(t.inv)}`;
  if (t.type === 'buy') return buyOpen(t);
  form({
    title: t.name || TXT[t.type], note: info, saveLabel: 'تصحيح المبلغ', fields: can ? [{ k: 'amount', label: 'المبلغ الصحيح', type: 'money', req: true, value: t.amount }, { k: 'date', label: 'التاريخ', type: 'date', value: t.date }, { k: 'note', label: 'سبب التصحيح', more: true }] : [{ type: 'info', html: 'هالعملية ما تقدر تعدلها من هني.' }],
    onSave: (v, op) => { if (!can) return; if (v.amount === t.amount && v.date === t.date) return; return act(S.s, d => { if (d.tx.some(x => x.id === op)) return false; const o = voidTx(d, t.id, op); addTx(d, { ...JSON.parse(JSON.stringify(o)), id: op, status: 'ok', amount: v.amount, date: v.date, per: o.dueKey ? o.per : perOf(d, v.date), fix: o.id, voidBy: undefined, voidAt: undefined, voidRole: undefined, t: Date.now(), by: ROLE, note: v.note || o.note }); if (o.type === 'loan' && o.loanId) { const st = (d.staff || []).find(s => s.id === o.staffId), l = st && st.loans.find(y => y.id === o.loanId); if (l) { if (v.amount < l.amount - loanLeft(d, st, l)) stop('المبلغ أقل من اللي انخصم من القرض'); l.amount = v.amount; } } }, `صحّح ${t.name || TXT[t.type]}: ${fm(t.amount)} ← ${fm(v.amount)}`); },
    onDelete: can ? () => act(S.s, d => { voidTx(d, t.id); }, `ألغى ${t.name || TXT[t.type]} ${fm(t.amount)}`) : null, delLabel: 'إلغاء العملية (يرجع المبلغ مرة وحدة)'
  });
}
function oblForm(o, kind) {
  const d0 = sd(); kind = (o && o.kind) || kind || 'bill';
  const cur = o ? amountAt(o.amounts, PER) : null, savs = (d0.sav || []).filter(a => !a.archived).map(a => [a.id, a.name]);
  const fields = [{ k: 'name', label: 'الاسم', req: true, value: o ? o.name : kind === 'allow' ? 'معاش ' + ME.name : kind === 'save' ? 'ادخار الشهر' : '' }];
  if (kind === 'allow') fields.push({ k: 'owner', label: 'لمين', type: 'seg', opts: [['a', who('a')], ['b', who('b')]], value: (o && o.owner) || ROLE });
  if (kind === 'bill') fields.push({ k: 'company', label: 'الجهة أو الشركة', value: o && o.company });
  fields.push({ k: 'variable', label: 'المبلغ يتغير كل مرة (مثل الكهرباء والماي)', type: 'check', value: o && o.variable, show: () => kind === 'bill' },
    { k: 'amount', label: 'المبلغ', type: 'money', req: true, value: cur, hint: o ? 'التغيير يسري من الشهر المعروض. الشهور اللي قبل تبقى.' : '', show: v => !v.variable || true },
    { k: 'freq', label: 'التكرار', type: 'select', opts: [['monthly', 'كل شهر'], ['quarterly', 'كل 3 شهور'], ['semi', 'كل 6 شهور'], ['yearly', 'كل سنة'], ['once', 'مرة وحدة']], value: (o && o.freq) || 'monthly', show: () => kind === 'bill' || kind === 'temp' },
    { k: 'day', label: 'يوم الدفع', type: 'qty', req: true, value: (o && o.day) || (kind === 'allow' ? 26 : 1), check: v => v > 31 ? 'يوم من 1 إلى 31' : '' },
    { k: 'fund', label: 'طريقة التمويل', type: 'select', opts: [['direct', 'دفع مباشر من المحفظة'], ['accrue', 'تجميع شهري مسبق (مخصص)'], ['saving', 'من حساب ادخار']], value: (o && o.fund) || 'direct', show: v => kind === 'bill' && v.freq !== 'monthly' },
    { k: 'savAcct', label: 'حساب الادخار', type: 'select', opts: savs, value: (o && o.savAcct) || (savs[0] || [''])[0], show: v => kind === 'save' || (kind === 'bill' && v.freq !== 'monthly' && v.fund !== 'direct') },
    { k: 'from', label: 'يبدأ من شهر', type: 'month', value: (o && o.from) || PER, show: v => v.freq !== 'once', more: true },
    { k: 'per', label: 'الشهر', type: 'month', value: (o && o.per) || PER, show: v => v.freq === 'once' },
    { k: 'to', label: 'لين شهر (اختياري)', type: 'month', value: o && o.to, show: v => v.freq !== 'once', more: true },
    { k: 'endDate', label: 'العقد يخلص (اختياري)', type: 'date', value: o && o.endDate, show: () => kind === 'bill', more: true },
    { k: 'autoRenew', label: 'يتجدد تلقائياً', type: 'check', value: o && o.autoRenew, show: v => kind === 'bill' && !!v.endDate, more: true },
    { k: 'renewAlert', label: 'نبهني قبل التجديد بكم يوم', type: 'qty', value: (o && o.renewAlert) || 30, show: v => kind === 'bill' && !!v.endDate, more: true },
    { k: 'files', label: 'صورة العقد', type: 'photos', show: () => kind === 'bill', more: true }, { k: 'note', label: 'ملاحظات', value: o && o.note, more: true });
  form({
    title: o ? o.name : kind === 'allow' ? 'دفعة معاش شخصي' : kind === 'save' ? 'ادخار شهري' : 'التزام أو عقد', note: o && (o.photos || []).length ? thumbs(o.photos) : (kind === 'allow' ? 'المعاش الشخصي من ميزانية البيت. «تم التحويل» ينقله لمحفظة صاحبه. تقدر تسوي أكثر من دفعة (مثلاً يوم 26 ويوم 15).' : ''),
    fields,
    onDelete: o ? () => act(S.s, d => { const x = d.obls.find(y => y.id === o.id); const T = txOf(d, t => t.oblId === o.id), last = T.map(t => t.per).sort().pop(); if (T.length) x.to = last >= PER ? last : addMonths(PER, -1); else x.deleted = true; }, 'أوقف ' + o.name) : null, delLabel: 'إيقاف (المدفوع يبقى، والشهور الجاية تنشال)',
    onSave: async (v, op) => {
      const files = await upPhotos(v.files);
      return act(S.s, d => {
        d.obls = d.obls || []; const freq = kind === 'allow' || kind === 'save' ? 'monthly' : v.freq;
        const base = { name: v.name, kind, owner: v.owner, company: v.company, variable: kind === 'bill' && v.variable, freq, day: v.day, from: freq === 'once' ? undefined : (v.from || PER), per: freq === 'once' ? (v.per || PER) : undefined, to: v.to || '', endDate: v.endDate || '', autoRenew: !!v.autoRenew, renewAlert: v.renewAlert || 30, fund: freq === 'monthly' ? 'direct' : (v.fund || 'direct'), savAcct: v.savAcct, note: v.note };
        let x = o && d.obls.find(y => y.id === o.id);
        if (!x) { x = { id: op, ...base, amounts: [{ from: base.from || base.per, amount: v.amount }], photos: files }; d.obls.push(x); }
        else { Object.assign(x, base); x.photos = (x.photos || []).concat(files); const ef = (base.from || base.per) > PER ? (base.from || base.per) : PER; if (v.amount !== amountAt(x.amounts, ef)) x.amounts = setAmountFrom(x.amounts, ef, v.amount); }
        // pre-saving: one provision per contract, created and kept in step automatically
        if (x.fund === 'accrue') {
          d.funds = d.funds || []; let f = x.fundId && d.funds.find(y => y.id === x.fundId);
          const k = { quarterly: 3, semi: 6, yearly: 12, once: 0 }[x.freq] || 12; let duePer = x.freq === 'once' ? x.per : x.from; while (duePer < PER) duePer = addMonths(duePer, k || 1200);
          const due = `${addMonths(duePer, -1)}-${String(Math.min(28, x.day)).padStart(2, '0')}`;
          if (!f) { f = { id: 'f' + op, name: x.name, target: v.amount, prior: 0, due, monthly: null, acct: x.savAcct || 'house', freq: x.freq === 'once' ? 'once' : 'yearly', renew: x.freq !== 'once', oblId: x.id, from: PER }; d.funds.push(f); x.fundId = f.id; }
          else Object.assign(f, { name: x.name, target: v.amount, acct: x.savAcct || f.acct });
        }
      }, (o ? 'عدّل ' : 'أضاف ') + v.name + ' ' + fm(v.amount));
    }
  });
}
