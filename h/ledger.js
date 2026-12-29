'use strict';
// ============================================================================
// Bayti V2 money engine. Pure functions over the documents, no DOM.
//   S = shared doc (family), P = private doc (one person), K = kitchen doc (requests)
// Every amount is an integer number of fils (1 BHD = 1000 fils).
// Single source of truth: balances are always computed from S.tx (and P.ptx); nothing
// stores a running balance that could drift.
// ============================================================================

const TZ = 'Asia/Bahrain';
const AM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// ---------- dates (always Bahrain time, never UTC) ----------
const _df = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const dateIn = d => _df.format(d);                       // YYYY-MM-DD in Bahrain
const today = () => dateIn(new Date());
function addMonths(ym, k) { let [y, m] = ym.split('-').map(Number); m += k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, '0')}`; }
const monthIdx = ym => { const [y, m] = ym.split('-').map(Number); return y * 12 + m - 1; };
function addDays(ds, k) { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
const dmy = ds => ds ? `${+ds.slice(8, 10)} ${AM[+ds.slice(5, 7) - 1]} ${ds.slice(0, 4)}` : '';

// ---------- financial periods ----------
// A period key is the month the period ENDS in: '2027-01' = 26 Dec 2026 → 25 Jan 2027.
// Its display name is the month it STARTS in ("ديسمبر 2026"), as agreed.
const settingsOf = S => S.settings || {};
function startOf(S, per) { const st = settingsOf(S).starts || {}; if (st[per]) return st[per]; return `${addMonths(per, -1)}-${String(settingsOf(S).payday || 26).padStart(2, '0')}`; }
const endOf = (S, per) => addDays(startOf(S, addMonths(per, 1)), -1);
function perOf(S, ds) { let p = ds.slice(0, 7); if (ds >= startOf(S, addMonths(p, 1))) return addMonths(p, 1); if (ds < startOf(S, p)) return addMonths(p, -1); return p; }
const curPer = S => perOf(S, today());
function perName(per) { const p = addMonths(per, -1); return AM[+p.slice(5) - 1] + ' ' + p.slice(0, 4); }
const perRange = (S, per) => `${dmy(startOf(S, per))} – ${dmy(endOf(S, per))}`;
const firstPer = S => settingsOf(S).startPer || curPer(S);
// the month the app opens on: the current one, never before tracking started, and past any month already closed
const openPer = S => { let p = firstPer(S); while ((S.closed || {})[p]) p = addMonths(p, 1); return p; }; // oldest month not yet closed
const workPer = S => { let p = curPer(S); const f = firstPer(S); if (p < f) p = f; while ((S.closed || {})[p]) p = addMonths(p, 1); return p; };
function perList(a, b) { const out = []; for (let p = a; p <= b; p = addMonths(p, 1)) out.push(p); return out; }

// ---------- money ----------
const DIG = s => s.replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0);
// returns {ok:true, fils} | {empty:true} | {ok:false, err}
function parseMoney(v) {
  if (typeof v === 'number') return isFinite(v) ? { ok: true, fils: Math.round(v * 1000) } : { ok: false, err: 'رقم غير صحيح' };
  let s = DIG(String(v == null ? '' : v)).trim();
  if (!s) return { empty: true, ok: false };
  s = s.replace(/\u066B/g, '.').replace(/\u066C/g, ',').replace(/[\s\u00a0\u202f']/g, '').replace(/^\u2212/, '-').replace(/(د\.?ب\.?|bd|bhd)$/i, '');
  // thousands separators are accepted only when unambiguous: with a decimal point, or two or more groups
  if (/,/.test(s)) {
    if (/^-?\d{1,3}(,\d{3})+\.\d{1,3}$/.test(s) || /^-?\d{1,3}(,\d{3}){2,}$/.test(s)) s = s.replace(/,/g, '');
    else return { ok: false, err: 'الفاصلة "," غير واضحة. اكتب الكسور بنقطة، مثل 120.500' };
  }
  if (/^-?\d*\.\d{4,}$/.test(s)) return { ok: false, err: 'الدينار له 3 أرقام بعد النقطة بس' };
  if (!/^-?(\d+(\.\d{0,3})?|\.\d{1,3})$/.test(s)) return { ok: false, err: 'اكتب رقم صحيح، مثل 120 أو 120.500' };
  const neg = s[0] === '-'; if (neg) s = s.slice(1);
  const [i, f = ''] = s.split('.');
  const fils = Number(i || 0) * 1000 + Number((f + '000').slice(0, 3));
  return { ok: true, fils: neg ? -fils : fils };
}
function parseQty(v) {
  const s = DIG(String(v == null ? '' : v)).trim().replace(/\u066B/g, '.').replace(',', '.');
  if (!s) return { empty: true, ok: false };
  if (!/^(\d+(\.\d{1,3})?|\.\d{1,3})$/.test(s) || +s <= 0) return { ok: false, err: 'Quantity must be a number above 0' };
  return { ok: true, q: Math.round(+s * 1000) / 1000 };
}
const toFils = x => Math.round((+x || 0) * 1000);
function fm(f) {
  if (f == null || isNaN(f)) return '—';
  const neg = f < 0, a = Math.abs(Math.round(f)), i = Math.floor(a / 1000), r = a % 1000;
  return (neg ? '-' : '') + i.toLocaleString('en-US') + (r ? '.' + String(r).padStart(3, '0') : '');
}
const fmIn = f => f == null || f === '' ? '' : (f % 1000 ? (f / 1000).toFixed(3) : String(f / 1000)); // value for an input box
// split total into n parts, the last one takes the remaining fils
function splitEven(total, n) { const b = Math.floor(total / n); return Array.from({ length: n }, (_, i) => i === n - 1 ? total - b * (n - 1) : b); }

// ---------- effective-dated values ----------
// arr = [{from:per, amount}] sorted or not; value valid from `from` onward. Edits add a row, never rewrite history.
function amountAt(arr, per) {
  if (!arr || !arr.length) return 0;
  let best = null; for (const r of arr) if (r.from <= per && (!best || r.from >= best.from)) best = r;
  return best ? best.amount : 0;
}
function setAmountFrom(arr, per, amount) { const a = (arr || []).filter(r => r.from !== per); a.push({ from: per, amount }); a.sort((x, y) => x.from.localeCompare(y.from)); return a; }

// ---------- the ledger ----------
const okTx = S => (S.tx || []).filter(t => t.status !== 'void');
const txOf = (S, f) => okTx(S).filter(f);
const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
const paidFor = (S, key) => sum(txOf(S, t => t.dueKey === key && t.type !== 'refund'), t => t.amount);

// account ids: 'house', 'sav:<id>', 'a', 'b' (the private wallets), 'ext' (outside world)
function acctOpen(S, acct) {
  if (acct === 'house') return (settingsOf(S).houseOpen || 0);
  if (acct.startsWith('sav:')) { const s = (S.sav || []).find(x => 'sav:' + x.id === acct); return s ? (s.open || 0) : 0; }
  return 0;
}
// balance of an account at the end of period `upto` (inclusive); upto omitted = all time
function acctBal(S, acct, upto) {
  let b = acctOpen(S, acct); const f0 = firstPer(S);
  for (const t of okTx(S)) {
    if (upto && t.per > upto) continue;
    if (t.per && t.per < f0) continue; // before tracking started: covered by the opening balance
    if (t.from === t.to) continue;
    if (t.to === acct) b += t.amount;
    if (t.from === acct && (acct.length > 1 || t.by === acct)) b -= t.amount; // nobody can take from the other's wallet
  }
  return b;
}
// what the shared ledger adds to / takes from a private wallet (allowance in, contributions out)
const sharedNet = (S, role, upto) => acctBal(S, role, upto);

// ---------- incomes ----------
function active(o, per, S) {
  if (o.freq === 'once') return o.per === per;
  if (!o.from || per < o.from) return false;
  let to = o.to || '';
  if (o.endDate && !o.autoRenew) { const e = perOf(S, o.endDate); if (!to || e < to) to = e; }
  if (to && per > to) return false;
  const k = { monthly: 1, quarterly: 3, semi: 6, yearly: 12 }[o.freq || 'monthly'] || 1;
  return (monthIdx(per) - monthIdx(o.from)) % k === 0;
}
function incDues(S, per) {
  if (per < firstPer(S)) return []; // before tracking started: nothing expected
  return (S.incomes || []).filter(i => !i.deleted && active(i, per, S)).map(i => {
    const key = `inc:${i.id}:${per}`, x = (S.dueX || {})[key] || {}, exp = x.amount != null ? x.amount : amountAt(i.amounts, per);
    const got = sum(txOf(S, t => t.dueKey === key), t => t.amount);
    const st = x.cancel ? 'cancel' : got <= 0 ? 'unpaid' : (got >= exp || x.final) ? 'paid' : 'partial';
    return { key, kind: 'inc', id: i.id, name: i.name, day: i.day || 26, per, amount: exp, got, left: Math.max(0, exp - got), st, plan: x.cancel ? 0 : (st === 'paid' ? got : Math.max(exp, got)) };
  });
}

// ---------- staff loans ----------
function loanDedRecorded(S, st, l) { return sum(txOf(S, t => t.staffId === st.id && t.ded && t.ded[l.id]), t => t.ded[l.id]); }
const loanWaived = l => sum(l.waive || [], w => w.amount);
const loanLeft = (S, st, l) => Math.max(0, l.amount - (l.prepaid || 0) - loanWaived(l) - loanDedRecorded(S, st, l));
// planned deduction for period `per`: walks the schedule so deductions stop exactly when the loan is repaid
function loanDedFor(S, st, l, per) {
  // an old loan's amount is what was still owed when tracking started, so it is collected from the tracking start on
  const s0 = l.source === 'old' && l.start < firstPer(S) ? firstPer(S) : l.start;
  if (!s0 || per < s0) return 0;
  let left = l.amount - (l.prepaid || 0) - loanWaived(l), out = 0;
  for (let m = s0; m <= per; m = addMonths(m, 1)) {
    const key = `st:${st.id}:${m}`, rec = txOf(S, t => t.dueKey === key && t.ded && l.id in t.ded);
    let take;
    if (rec.length) take = sum(rec, t => t.ded[l.id]);
    else if (txOf(S, t => t.dueKey === key).length) take = 0; // that salary was paid without this installment: nothing was collected
    else if ((l.defer || []).includes(m) || (l.paused && m >= l.paused)) take = 0;
    else take = Math.min(l.monthly || 0, Math.max(0, left));
    left -= take; if (m === per) out = take;
  }
  return Math.max(0, out);
}

// ---------- dues (what has to be paid in a period) ----------
// kinds: bill (contracts, bills, other), allow (personal allowance → private wallet), save (to a savings account),
//        staff (salary), fund (monthly saving into a provision), temp (one-off line)
function staffDue(S, st, per) {
  const key = `st:${st.id}:${per}`, adj = (st.adj || {})[per] || {};
  const gross = amountAt(st.salary, per) + (adj.add || 0) + (adj.prev || 0) - (adj.ded || 0);
  const ded = {}; let dsum = 0;
  const paidTx = txOf(S, t => t.dueKey === key && t.ded);
  for (const l of st.loans || []) {
    let d = paidTx.length ? sum(paidTx, t => (t.ded[l.id] || 0)) : loanDedFor(S, st, l, per);
    d = Math.min(d, Math.max(0, gross - dsum)); // never a negative salary
    if (d > 0) { ded[l.id] = d; dsum += d; }
  }
  return { key, kind: 'staff', staffId: st.id, name: 'معاش ' + st.name, day: st.payday || 15, per, gross, ded, dedSum: dsum, amount: Math.max(0, gross - dsum), src: 'house' };
}
function staffActive(S, st, per) {
  const s = st.start || st.arrive; const from = s ? perOf(S, s) : firstPer(S);
  if (per < from || per < firstPer(S)) return false;
  if (st.status === 'archived' && st.endPer && per > st.endPer) return false;
  return true;
}
function fundBalBefore(S, f, per) { // before period `per` (exclusive)
  return (f.prior || 0) + sum(txOf(S, t => t.fundId === f.id && t.type === 'fund' && t.per < per), t => t.amount)
    - sum(txOf(S, t => t.fundId === f.id && t.type !== 'fund' && t.per < per), t => t.amount * (t.type === 'refund' ? -1 : 1));
}
const fundBal = (S, f, upto) => fundBalBefore(S, f, upto ? addMonths(upto, 1) : '9999-12');
function fundMonthly(S, f, per) {
  if (f.monthly != null && f.monthly !== '') return f.monthly;
  const duePer = f.due ? perOf(S, f.due) : per; const n = Math.max(1, monthIdx(duePer) - monthIdx(per) + 1);
  const remaining = Math.max(0, (f.target || 0) - fundBalBefore(S, f, per));
  return n <= 1 ? remaining : Math.floor(remaining / n);
}
function dues(S, per) {
  if (per < firstPer(S)) return []; // before tracking started: nothing due
  const out = [], X = S.dueX || {};
  for (const o of S.obls || []) {
    if (o.deleted || !active(o, per, S)) continue;
    const key = `ob:${o.id}:${per}`, x = X[key] || {};
    const d = { key, kind: o.kind || 'bill', oblId: o.id, name: o.name, day: o.day || 1, per, variable: !!o.variable, amount: x.amount != null ? x.amount : amountAt(o.amounts, per) };
    if (o.kind === 'allow') { d.to = o.owner; d.src = 'house'; }
    else if (o.kind === 'save') { d.to = 'sav:' + o.savAcct; d.src = 'house'; }
    else if (o.fund === 'accrue' && o.fundId) { const f = (S.funds || []).find(y => y.id === o.fundId); d.fundId = o.fundId; d.src = f ? (f.acct === 'house' ? 'house' : 'sav:' + f.acct) : 'house'; d.covered = true; }
    else if (o.fund === 'saving' && o.savAcct) { d.src = 'sav:' + o.savAcct; d.covered = true; }
    else d.src = 'house';
    out.push(d);
  }
  for (const st of S.staff || []) if (staffActive(S, st, per)) out.push(staffDue(S, st, per));
  for (const db of S.debts || []) {
    if (db.deleted || db.closed || !(db.monthly > 0)) continue; const from = db.from || firstPer(S);
    if (per < from) continue;
    const key = `db:${db.id}:${per}`, before = debtLeft(S, db, addMonths(per, -1)), already = paidFor(S, key);
    const amt = (X[key] || {}).amount ?? Math.min(db.monthly, Math.max(0, before));
    if (amt <= 0 && !already) continue;
    out.push({ key, kind: 'debt', debtId: db.id, name: 'سداد: ' + db.name, day: db.day || 1, per, amount: amt, src: db.src || 'house', to: 'debt:' + db.id, payTo: true });
  }
  if (foodEnv(S)) {
    const key = `fb:food:${per}`, base = foodPlan(S, per);
    if (base > 0 || paidFor(S, key)) out.push({ key, kind: 'food', name: 'الماجلة', day: 26, per, amount: (X[key] || {}).amount ?? base, src: 'house', to: 'food', note: 'تنتقل لصفحة الماجلة' });
  }
  for (const f of S.funds || []) {
    if (f.deleted || f.closed) continue; const from = f.from || firstPer(S), duePer = f.due ? perOf(S, f.due) : '9999-12';
    if (per < from || per > duePer) continue;
    out.push({ key: `fd:${f.id}:${per}`, kind: 'fund', fundId: f.id, name: 'مخصص: ' + f.name, day: 27, per, amount: (X[`fd:${f.id}:${per}`] || {}).amount ?? fundMonthly(S, f, per), src: 'house', to: f.acct === 'house' ? 'house' : 'sav:' + f.acct });
  }
  for (const d of out) {
    const x = X[d.key] || {}; d.paid = paidFor(S, d.key);
    d.cancel = !!x.cancel; d.final = !!x.final;
    if (d.final && d.variable) d.amount = d.paid;
    d.left = d.cancel ? 0 : Math.max(0, d.amount - d.paid);
    d.st = d.cancel ? 'cancel' : (d.left === 0 && (d.paid > 0 || d.amount === 0) ? 'paid' : d.paid > 0 ? 'partial' : 'unpaid');
    if (d.variable && !d.final && d.paid === 0) d.st = 'unpaid';
  }
  return out.sort((a, b) => a.day - b.day);
}
// ---------- debts: credit cards, bank loans. Payments go TO 'debt:<id>' (debt shrinks); card spending comes FROM it (debt grows) ----------
function debtLeft(S, db, upto) {
  let b = db.open || 0;
  for (const t of okTx(S)) { if (upto && t.per > upto) continue; if (t.to === 'debt:' + db.id) b -= t.amount; if (t.from === 'debt:' + db.id) b += t.amount; }
  return b;
}
function debtInfo(S, db) {
  const T = okTx(S).filter(t => t.to === 'debt:' + db.id || t.from === 'debt:' + db.id);
  const paid = T.filter(t => t.to === 'debt:' + db.id), spent = T.filter(t => t.from === 'debt:' + db.id);
  const bySrc = {}; for (const t of paid) bySrc[t.from] = (bySrc[t.from] || 0) + t.amount;
  const left = debtLeft(S, db), total = (db.open || 0) + sum(spent, t => t.amount), paidSum = sum(paid, t => t.amount);
  return { left, total, paid: paidSum, charges: sum(spent, t => t.amount), bySrc, months: db.monthly > 0 && left > 0 ? Math.ceil(left / db.monthly) : 0, tx: T.sort((a, b) => (b.date || '').localeCompare(a.date || '')) };
}
// unpaid dues from earlier periods (arrears), shown in the current period without being duplicated
function arrears(S, per) {
  const out = []; for (const p of perList(firstPer(S), addMonths(per, -1))) for (const d of dues(S, p)) if (d.st === 'unpaid' || d.st === 'partial') { if (d.variable && !d.final && d.amount === 0) continue; d.late = true; out.push(d); }
  return out;
}

// ---------- food budget (an envelope inside the house wallet) ----------
const foodEnv = S => settingsOf(S).foodEnvelope === true; // food money leaves the house through the «الماجلة» due
const foodPlan = (S, per) => (S.foodAlloc || {})[per] != null ? S.foodAlloc[per] : (settingsOf(S).foodBase || 0);
function foodPer(S, per) {
  if (foodEnv(S)) {
    const In = txOf(S, t => t.to === 'food' && t.per === per), Out = txOf(S, t => t.from === 'food' && t.per === per);
    const fromHouse = sum(In.filter(t => t.from === 'house'), t => t.amount), fromA = sum(In.filter(t => t.from === 'a'), t => t.amount), fromB = sum(In.filter(t => t.from === 'b'), t => t.amount);
    const spentFood = sum(Out.filter(t => t.type === 'buy'), t => t.amount), back = sum(Out.filter(t => t.type !== 'buy'), t => t.amount);
    const priv = sum(txOf(S, t => t.type === 'buy' && t.per === per && (t.from === 'a' || t.from === 'b' || (t.from || '').startsWith('debt:')) && t.foodMode !== 'extra'), t => t.amount);
    const X = txOf(S, t => t.type === 'buy' && t.per === per && t.foodMode === 'extra'), extra = sum(X, t => t.amount), extraA = sum(X.filter(t => t.from === 'a'), t => t.amount), extraB = sum(X.filter(t => t.from === 'b'), t => t.amount);
    const refunds = sum(txOf(S, t => t.type === 'refund' && t.food && t.per === per && t.to === 'food'), t => t.amount);
    return { env: true, extraA, extraB, plan: foodPlan(S, per), alloc: fromHouse, fromHouse, fromA, fromB, tops: fromA + fromB, topsHouse: 0, topsPriv: fromA + fromB, spent: spentFood + priv, spentFood, priv, back, extra, refunds };
  }
  const alloc = foodPlan(S, per);
  const topsHouse = sum((S.foodTop || []).filter(x => x.per === per && !x.deleted), x => x.amount);
  const topsPriv = sum(txOf(S, t => t.foodTop && t.per === per), t => t.amount);
  const spent = sum(txOf(S, t => t.type === 'buy' && t.per === per && t.foodMode !== 'extra'), t => t.amount);
  const extra = sum(txOf(S, t => t.type === 'buy' && t.per === per && t.foodMode === 'extra'), t => t.amount);
  const refunds = sum(txOf(S, t => t.type === 'refund' && t.food && t.per === per), t => t.amount);
  return { alloc, tops: topsHouse + topsPriv, topsHouse, topsPriv, spent, extra, refunds };
}
// carry = what was left (or overspent) from the previous period; never booked as income
function foodBal(S, per) {
  let carry = 0, v = null;
  if (foodEnv(S)) { const v = foodPer(S, per); v.carry = acctBal(S, 'food', addMonths(per, -1)); v.avail = v.carry + v.fromHouse + v.fromA + v.fromB + v.refunds; v.owed = foodOwed(S, 'a') + foodOwed(S, 'b'); v.card = sum(txOf(S, t => t.type === 'buy' && t.per === per && (t.from || '').startsWith('debt:') && t.foodMode !== 'extra'), t => t.amount) - sum(txOf(S, t => t.type === 'refund' && t.food && t.per === per && (t.to || '').startsWith('debt:')), t => t.amount); v.cash = acctBal(S, 'food', per); v.bal = v.cash - v.owed - v.card; return v; }
  const keep = settingsOf(S).foodCarry === true; // default: every month starts fresh; the leftover stays in the house surplus
  for (const p of perList(firstPer(S), per)) { v = foodPer(S, p); v.carry = keep ? carry : 0; v.avail = v.carry + v.alloc + v.tops + v.refunds; v.bal = v.avail - v.spent; carry = v.bal; }
  return v || { alloc: 0, tops: 0, spent: 0, refunds: 0, carry: 0, avail: 0, bal: 0 };
}

// food bought from a private wallet (inside the budget) that the house still owes back
function foodOwed(S, role) {
  const paid = sum(txOf(S, t => t.type === 'buy' && t.from === role && t.foodMode !== 'extra'), t => t.amount);
  const back = sum(txOf(S, t => t.type === 'foodback' && t.who === role), t => t.amount);
  return Math.max(0, paid - back);
}
// ---------- house wallet picture for a period ----------
function picture(S, per) {
  const bal = acctBal(S, 'house', per);
  const D = dues(S, per), A = arrears(S, per), food = foodBal(S, per);
  const houseFunds = (S.funds || []).filter(f => !f.deleted && f.acct === 'house');
  const resDues = sum(D.concat(A).filter(d => d.src === 'house' && !d.covered), d => d.left);
  const resFood = food.env ? 0 : Math.max(0, food.bal);
  const resFunds = sum(houseFunds, f => Math.max(0, fundBal(S, f, per)));
  const reserved = resDues + resFood + resFunds;
  const I = incDues(S, per);
  const incPlan = sum(I, i => i.plan), incGot = sum(txOf(S, t => t.type === 'inc' && t.per === per), t => t.amount);
  const distPlan = sum(D.filter(d => !d.cancel && !d.covered), d => (d.variable && !d.final && !d.paid ? d.amount : Math.max(d.amount || 0, d.paid || 0)) || 0) + (food.env ? 0 : (food.alloc || 0) + (food.topsHouse || 0));
  const paidOut = sum(txOf(S, t => t.from === 'house' && t.to !== 'house' && t.per === per), t => t.amount);
  return { per, bal, reserved, resDues, resFood, resFunds, avail: bal - reserved, unfunded: Math.max(0, reserved - bal), incPlan, incGot, distPlan, surplus: incPlan - distPlan, paidOut, food, dues: D, arrears: A, inc: I };
}

// ---------- monthly close (read-only snapshot; closing twice changes nothing) ----------
function closeSnap(S, per) {
  const open = acctBal(S, 'house', addMonths(per, -1)), close = acctBal(S, 'house', per);
  const T = okTx(S).filter(t => t.per === per && t.from !== t.to);
  const inn = T.filter(t => t.to === 'house'), out = T.filter(t => t.from === 'house');
  const received = sum(inn.filter(t => t.type === 'inc'), t => t.amount);
  const transIn = sum(inn.filter(t => t.type !== 'inc'), t => t.amount);
  const toSav = sum(out.filter(t => (t.to || '').startsWith('sav:')), t => t.amount);
  const toWallets = sum(out.filter(t => t.to === 'a' || t.to === 'b'), t => t.amount);
  const paid = sum(out, t => t.amount) - toSav - toWallets;
  const D = dues(S, per), A = arrears(S, addMonths(per, 1)).filter(d => d.per <= per);
  const diff = open + received + transIn - paid - toSav - toWallets - close;
  const pic = picture(S, per);
  return { per, open, received, transIn, paid, toSav, toWallets, close, left: sum(D, d => d.left), arrears: sum(A, d => d.left), surplus: pic.surplus, diff };
}

// ---------- purchases ↔ requests ----------
// net: what is bought on a request line minus what was returned and reopened, so a returned item can be bought again
const claimedQty = (S, line) => { const q = (T, ty) => sum(txOf(S, t => t.type === ty && (ty === 'buy' || t.reopen)), t => sum((t.items || []).filter(i => i.line === line), i => i.qty || 0)); return Math.max(0, Math.round((q(0, 'buy') - q(0, 'refund')) * 1000) / 1000); };
// Bring the kitchen doc in line with the shared purchases. Idempotent: run it as often as you like.
// This is what completes a purchase if the phone lost the connection between the two saves.
function syncKitchen(K, S) {
  K.applied = K.applied || {}; K.req = K.req || {}; K.hist = K.hist || []; let ch = false; const now = Date.now();
  const hist = (r, st, qty, pid) => { K.hist.unshift({ t: now, line: r.id, sec: r.sec, id: r.item || '', en: r.en, ar: r.ar, qty, unit: r.unit, st, pid }); if (K.hist.length > 3000) K.hist.length = 3000; };
  for (const t of S.tx || []) {
    if (t.type !== 'buy' && !(t.type === 'refund' && t.reopen)) continue;
    const a = K.applied[t.id];
    if (t.status !== 'void' && !a) {
      if (t.type === 'buy' && t.fix && K.applied[t.fix]) {
        const old = (S.tx || []).find(x => x.id === t.fix), keep = new Set((t.items || []).map(i => i.line).filter(Boolean));
        for (const i of (old && old.items) || []) if (i.line && !keep.has(i.line) && t.dropReopen) { reopen(K, i, now); hist(i.copy || i, 'returned', i.qty, t.id); }
        K.applied[t.id] = { t: now, via: t.fix }; ch = true; continue;
      }
      for (const i of t.items || []) {
        if (!i.line) continue; const r = K.req[i.line];
        if (t.type === 'refund') { reopen(K, i, now); hist(i.copy || i, 'returned', i.qty, t.ref); continue; }
        if (!r) continue;
        r.bought = Math.round(((r.bought || 0) + (i.qty || 0)) * 1000) / 1000;
        const doneNow = i.done && !(i.reqQty && r.qty > i.reqQty + 1e-9); // staff added more after the form opened: keep the extra open
        if (doneNow || r.bought >= r.qty - 1e-9) { hist(r, 'bought', r.bought, t.id); delete K.req[i.line]; }
        else { r.st = 'partial'; hist(r, 'partial', i.qty, t.id); }
      }
      K.applied[t.id] = { t: now }; ch = true;
    } else if (t.status === 'void' && a && !a.void) {
      a.void = now; ch = true;
      if (t.type === 'buy' && !t.voidBy && t.reopen) for (const i of t.items || []) if (i.line) { reopen(K, i, now); hist(i.copy || i, 'reopened', i.qty, t.id); }
    }
  }
  return ch;
}
function reopen(K, i, now) {
  const r = K.req[i.line];
  if (r) { r.bought = Math.max(0, (r.bought || 0) - (i.qty || 0)); r.st = r.bought > 0 ? 'partial' : 'pending'; return; }
  const c = i.copy || {}; K.req[i.line] = { id: i.line, item: c.item || i.id || '', sec: c.sec || 'other', en: c.en || i.name, ar: c.ar || i.name, qty: i.qty, unit: c.unit || i.unit || 'pcs', by: 'family', at: now, bought: 0, st: 'pending' };
}

// ---------- private wallet ----------
function walletBal(S, P, role, upto) {
  let b = (P.open && P.open.amount) || 0;
  b += sharedNet(S, role, upto);
  for (const t of P.ptx || []) {
    if (t.status === 'void' || (upto && t.per > upto)) continue;
    if (t.type === 'inc' || (t.type === 'xfer' && t.from && t.from.startsWith('psav:'))) b += t.amount;
    else if (t.type === 'exp' || t.type === 'pay' || (t.type === 'xfer' && t.to && t.to.startsWith('psav:'))) b -= t.amount;
  }
  return b;
}
function psavBal(P, id, upto) {
  const s = (P.sav || []).find(x => x.id === id); let b = s ? (s.open || 0) : 0;
  for (const t of P.ptx || []) { if (t.status === 'void' || (upto && t.per > upto)) continue; if (t.to === 'psav:' + id) b += t.amount; if (t.from === 'psav:' + id) b -= t.amount; }
  return b;
}
function pdues(S, P, per) {
  return (P.obls || []).filter(o => !o.deleted && active(o, per, S)).map(o => {
    const key = `po:${o.id}:${per}`, amount = amountAt(o.amounts, per), paid = sum((P.ptx || []).filter(t => t.status !== 'void' && t.dueKey === key), t => t.amount);
    return { key, oblId: o.id, name: o.name, day: o.day || 1, amount, paid, left: Math.max(0, amount - paid), st: paid >= amount && paid > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid' };
  });
}

// ---------- migration v1 → v2 (keeps every record; old fields kept under legacy) ----------
function migrateSharedV2(d, todayStr) {
  if (d.v >= 2) return false;
  const S0 = { settings: { payday: (d.settings || {}).payday || 26, starts: (d.settings || {}).starts || {} } };
  const recPers = [];
  for (const i of d.incomes || []) for (const p of Object.keys(i.rec || {})) recPers.push(p);
  for (const o of d.obligations || []) for (const p of Object.keys(o.paid || {})) recPers.push(p);
  for (const s of d.staff || []) for (const p of Object.keys(s.paid || {})) recPers.push(p);
  const start = [perOf(S0, todayStr), ...recPers].sort()[0];
  const legacy = JSON.parse(JSON.stringify(d));
  const n = { v: 2, settings: { payday: S0.settings.payday, starts: S0.settings.starts, startPer: start, houseOpen: 0, houseOpenDate: startOf(S0, start), foodBase: toFils((d.settings || {}).foodBudget), migratedAt: todayStr },
    incomes: [], obls: [], staff: [], sav: [], funds: [], tx: [], dueX: {}, foodAlloc: {}, foodTop: [], closed: {}, faults: [], maint: [], warr: d.warr || [], ewa: d.ewa || null,
    food: { prices: {}, dont: (d.food || {}).dont || {}, v_lulu: (d.food || {}).v_lulu }, log: d.log || [], chat: d.chat || [], seeds: d.seeds || [], legacy };
  const tx = (o) => n.tx.push({ status: 'ok', t: Date.now(), by: o.byRole || 'a', ...o, per: o.per || perOf(S0, o.date) });
  const nameRole = nm => nm && ((d.settings || {}).names || {}).b === nm ? 'b' : 'a';
  for (const i of d.incomes || []) {
    n.incomes.push({ id: i.id, name: i.name, freq: 'monthly', day: i.day || 26, from: start, amounts: [{ from: start, amount: toFils(i.expected) }], note: '' });
    for (const [p, r] of Object.entries(i.rec || {})) tx({ id: 'm_inc_' + i.id + p, type: 'inc', amount: toFils(r.amount), date: r.date || startOf(S0, p), per: p, to: 'house', dueKey: `inc:${i.id}:${p}`, name: i.name, note: 'منقول من الإصدار السابق' });
  }
  for (const o of d.obligations || []) {
    const no = { id: o.id, name: o.name, kind: o.kind === 'allow' ? 'allow' : 'bill', owner: o.owner, variable: !!o.variable, freq: o.freq === 'once' ? 'once' : 'monthly', per: o.per, day: o.day || 1, from: o.from || start, to: o.to || '', endDate: o.end || '', amounts: [{ from: o.from && o.from < start ? o.from : start, amount: toFils(o.amount) }], fund: 'direct', company: '', note: o.notes || '' };
    n.obls.push(no);
    for (const [p, r] of Object.entries(o.paid || {})) {
      const base = { amount: toFils(r.amount != null ? r.amount : o.amount), date: r.date || startOf(S0, p), per: p, dueKey: `ob:${o.id}:${p}`, oblId: o.id, name: o.name, note: 'منقول من الإصدار السابق' };
      if (no.kind === 'allow') tx({ id: 'm_ob_' + o.id + p, type: 'xfer', from: 'house', to: o.owner, ...base }); else tx({ id: 'm_ob_' + o.id + p, type: 'pay', from: 'house', to: 'ext', ...base });
      if (no.variable) n.dueX[`ob:${o.id}:${p}`] = { final: true };
    }
  }
  for (const s of d.staff || []) {
    const ns = { id: s.id, name: s.name, role: s.role || '', arrive: s.since || '', start: s.since || '', status: 'active', payday: 15, salary: [{ from: start, amount: toFils(s.salary) }], salHist: s.salHist || [], note: s.notes || '', docs: {}, extra: [], alertDays: 60, adj: {}, loans: [] };
    for (const f of ['passport', 'cpr', 'visa', 'medical']) if (s[f]) ns.docs[f] = { exp: s[f], files: [] };
    if ((s.docs || []).length) ns.extra = s.docs.map(x => ({ name: x.kind || x.name || 'ورقة', files: [x.file || x.id].filter(Boolean), exp: '' }));
    ns.lastTrip = s.lastTrip; ns.nextTrip = s.nextTrip; ns.ticket = toFils(s.ticket); ns.tripSaved = toFils(s.tripSaved);
    for (const l of s.loans || []) {
      const pre = sum(Object.entries(l.pay || {}).filter(([p]) => !(s.paid || {})[p]), ([, a]) => toFils(a));
      ns.loans.push({ id: l.id, amount: toFils(l.amount), date: '', source: 'old', monthly: toFils(l.monthly), start: l.start || start, defer: l.gifts || [], paused: l.paused ? start : null, waive: [], prepaid: pre, note: l.note || '' });
    }
    for (const [p, r] of Object.entries(s.paid || {})) {
      const ded = {}; for (const l of s.loans || []) if ((l.pay || {})[p]) ded[l.id] = toFils(l.pay[p]);
      tx({ id: 'm_st_' + s.id + p, type: 'pay', from: 'house', to: 'ext', amount: toFils(r.amount), date: r.date || startOf(S0, p), per: p, dueKey: `st:${s.id}:${p}`, staffId: s.id, ded, name: 'معاش ' + s.name, note: 'منقول من الإصدار السابق' });
    }
    n.staff.push(ns);
  }
  const sb = (d.settings || {}).savingsBalance;
  n.sav.push({ id: 'main', name: 'حساب الادخار', open: toFils(sb), openDate: (d.settings || {}).savingsDate || n.settings.houseOpenDate });
  if ((d.settings || {}).savingsMonthly) n.obls.push({ id: 'save_main', name: 'ادخار الشهر', kind: 'save', savAcct: 'main', freq: 'monthly', day: 27, from: start, amounts: [{ from: start, amount: toFils(d.settings.savingsMonthly) }] });
  for (const g of d.goals || []) n.funds.push({ id: g.id, name: g.name, kind: g.kind, target: toFils(g.target), prior: toFils(g.saved), due: g.due ? g.due + '-01' : '', monthly: null, acct: 'house', freq: g.kind === 'yearly' ? 'yearly' : 'once', renew: g.kind === 'yearly', from: start });
  for (const [p, a] of Object.entries(d.fbp || {})) n.foodAlloc[p] = toFils(a);
  for (const c of d.contrib || []) {
    if (c.from === 'house') { if (c.to === 'food') n.foodTop.push({ id: c.id, per: c.per, amount: toFils(c.amount), note: c.note || '', by: c.by }); }
    else tx({ id: 'm_ct_' + c.id, type: c.to === 'food' ? 'xfer' : 'exp', from: c.from, to: c.to === 'food' ? 'house' : 'ext', foodTop: c.to === 'food', amount: toFils(c.amount), date: c.date || startOf(S0, c.per), per: c.per, byRole: c.from, name: c.for || c.note || 'مساهمة', note: 'منقول من الإصدار السابق' });
  }
  for (const [p, pl] of Object.entries(d.plan || {})) for (const l of (pl.lines || [])) n.obls.push({ id: l.id, name: l.name, kind: 'temp', freq: 'once', per: p, day: 27, amounts: [{ from: p, amount: toFils(l.amount) }], note: l.note || '' });
  for (const pu of ((d.food || {}).purchases || [])) tx({ id: 'm_bu_' + pu.id, type: 'buy', from: 'house', to: 'ext', amount: toFils(pu.total), date: pu.date, per: pu.per, shop: pu.shop, sec: pu.sec, inv: pu.inv || [], items: (pu.items || []).map(i => ({ id: i.id, name: i.name, qty: i.qty, unit: i.unit, price: toFils(i.price) })), byRole: nameRole(pu.by), foodMode: 'budget', mode: 'detail', note: 'منقول من الإصدار السابق' });
  for (const [id, pr] of Object.entries((d.food || {}).prices || {})) n.food.prices[id] = { ...pr, price: toFils(pr.price) };
  for (const m of d.maint || []) {
    n.maint.push({ id: m.id, name: m.name, where: m.where || '', every: m.every || 0, next: m.next || '', remind: m.remind || 30, contract: m.contract || '', contractEnd: m.contractEnd || '', notes: m.notes || '', hist: (m.hist || []).map(h => ({ ...h, cost: toFils(h.cost) })) });
    if (m.broken) n.faults.push({ id: 'f_' + m.id, name: m.name, where: m.broken.where || m.where || '', desc: m.broken.note || '', date: m.broken.date || todayStr, state: 'new', photos: [], maintId: m.id });
  }
  for (const i of d.issues || []) n.faults.push({ id: i.id, name: i.title || i.name || 'عطل', where: i.where || '', desc: i.note || '', date: i.date || todayStr, state: i.done ? 'fixed' : 'new', photos: [] });
  if (n.ewa) { n.ewa = { ...n.ewa, open: toFils(n.ewa.open), bills: (n.ewa.bills || []).map(b => ({ ...b, amount: toFils(b.amount) })) }; }
  for (const k of Object.keys(d)) delete d[k];
  Object.assign(d, n);
  return true;
}
function migratePrivateV2(p, S, todayStr) {
  if (p.v >= 2) return false;
  const legacy = JSON.parse(JSON.stringify(p)), start = firstPer(S);
  const n = { v: 2, open: { amount: 0, date: startOf(S, start) }, ptx: [], obls: [], sav: [], log: [], legacy };
  for (const e of p.exp || []) n.ptx.push({ id: e.id, type: 'exp', amount: toFils(e.amount), date: e.date, per: e.per || perOf(S, e.date), name: e.desc || e.name || '', cat: e.cat || '', status: 'ok', t: Date.now() });
  for (const o of p.obl || []) {
    n.obls.push({ id: o.id, name: o.name, freq: 'monthly', day: o.day || 1, from: start, amounts: [{ from: start, amount: toFils(o.amount) }] });
    for (const [pp, r] of Object.entries(o.paid || {})) n.ptx.push({ id: 'm_po_' + o.id + pp, type: 'pay', amount: toFils(r.amount != null ? r.amount : o.amount), date: r.date || startOf(S, pp), per: pp, dueKey: `po:${o.id}:${pp}`, name: o.name, status: 'ok', t: Date.now() });
  }
  for (const s of p.sav || []) n.sav.push({ id: s.id, name: s.name, open: toFils(s.amount), openDate: s.date || todayStr, note: s.note || '' });
  for (const k of Object.keys(p)) delete p[k];
  Object.assign(p, n);
  return true;
}
// kitchen v1 (lists[sec].req keyed by item) → v2 (K.req keyed by request line)
function migrateKitchenV2(k) {
  if (k.v >= 2) return false;
  const req = {}, lists = {};
  for (const [sec, L] of Object.entries(k.lists || {})) {
    lists[sec] = { comment: L.comment || '', at: L.at || 0 };
    for (const [id, r] of Object.entries(L.req || {})) {
      const c = (k.catalog || []).find(x => x.id === id), line = 'L' + id + '_' + (L.at || 0).toString(36);
      req[line] = { id: line, item: c ? id : '', sec, en: c ? c.en : r.name, ar: c ? c.ar : (r.ar || r.name), qty: +r.qty || 1, unit: r.unit || (c && c.unit) || 'pcs', photo: r.photo || '', by: r.by || 'staff', at: r.at || L.at || Date.now(), bought: 0, st: 'pending' };
    }
  }
  if (!lists.other) lists.other = { comment: '', at: 0 };
  k.legacyLists = k.lists; k.lists = lists; k.req = req; k.hist = k.hist || []; k.applied = {}; k.reports = []; k.v = 2;
  return true;
}

if (typeof module !== 'undefined') module.exports = { openPer, foodEnv, foodPlan, foodOwed, debtLeft, debtInfo, workPer, TZ, AM, dateIn, today, addMonths, monthIdx, addDays, daysBetween, dmy, startOf, endOf, perOf, curPer, perName, perRange, firstPer, perList, parseMoney, parseQty, toFils, fm, fmIn, splitEven, amountAt, setAmountFrom, okTx, txOf, sum, paidFor, acctBal, sharedNet, active, incDues, loanDedRecorded, loanLeft, loanDedFor, staffDue, staffActive, fundBal, fundBalBefore, fundMonthly, dues, arrears, foodPer, foodBal, picture, closeSnap, claimedQty, syncKitchen, walletBal, psavBal, pdues, migrateSharedV2, migratePrivateV2, migrateKitchenV2 };
