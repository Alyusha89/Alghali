'use strict';
// ---------------- الماجلة: requests → one purchase → kitchen history ----------------
const shopOf = t => t.shop && t.shop !== 'محل' ? t.shop : 'فاتورة ' + new Date(t.t || Date.now()).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) + ' · ' + dmy(t.date).replace(/ \d{4}$/, '');
const buySrcs = () => [[foodEnv(sd()) ? 'food' : 'house', foodEnv(sd()) ? 'فلوس الماجلة' : 'محفظة البيت'], [ROLE, 'محفظتي']].concat((sd().debts || []).filter(x => !x.deleted && !x.closed && x.kind === 'card').map(x => ['debt:' + x.id, x.name]));
const secName = s => (SECS.find(x => x[0] === s) || [, s])[1];
const lastPrice = id => (sd().food.prices || {})[id];
const lpTxt = lp => lp.qty > 0 && lp.qty !== 1 ? `${fm(Math.round(lp.price / lp.qty))} د.ب حق ${ua(lp.unit)} (${lp.qty} ${ua(lp.unit)} بـ ${fm(lp.price)})` : `${fm(lp.price)} د.ب حق ${lp.qty || 1} ${ua(lp.unit)}`;
const leftOf = r => Math.round((r.qty - (r.bought || 0)) * 1000) / 1000;
function cartLines(K) {
  return Object.keys(V.cart).map(l => { const r = K.req[l]; if (!r) return null; const c = typeof V.cart[l] === 'object' ? V.cart[l] : {}; const q = c.q > 0 ? c.q : leftOf(r);
    const price = c.p != null ? (c.pm === 'unit' ? Math.round(c.p * q) : c.p) : null; return { r, q, p: c.p, pm: c.pm || 'line', price, keep: !!c.keep }; }).filter(Boolean);
}
VIEWS.food = () => {
  const s = segV('food', 'req');
  let h = hdr('الماجلة', '') + segH('food', [['req', 'الطلبات'], ['buys', 'المشتريات'], ['hist', 'السجل']]);
  return h + ({ req: vReq, buys: vBuys, hist: vFHist })[s]();
};
function vReq() {
  const K = kd(), R = Object.values(K.req || {});
  for (const l of Object.keys(V.cart)) if (!K.req[l]) delete V.cart[l];
  let h = '';
  for (const [s, ar] of SECS) {
    const L = R.filter(r => r.sec === s && !V.cart[r.id]).sort((a, b) => a.at - b.at), c = ((K.lists || {})[s] || {}).comment;
    if (!L.length && !c) continue;
    h += `<div class="sec"><span>${ar} (${L.length})</span>${L.length ? `<button class="btn sm ghost" data-do="secNo" data-sec="${s}">ما بنشتري الباقي</button>` : ''}</div>`;
    if (c) h += `<div class="alert acc"><div><b>ملاحظة العاملين</b><div>${esc(c)}</div></div></div>`;
    h += `<div class="card">` + L.map(r => {
      const lp = r.item && lastPrice(r.item), left = Math.round((r.qty - (r.bought || 0)) * 1000) / 1000, on = !!V.cart[r.id];
      return `<div class="row" style="flex-wrap:wrap"><input type="checkbox" data-chg="cartTog" data-line="${r.id}" aria-label="حطه بالكارت">
        ${r.photo ? `<img data-fid="${esc(r.photo)}" data-k="k" data-zoom alt="" style="width:46px;height:46px;border-radius:10px;object-fit:cover">` : ''}
        <div class="f"><b>${esc(r.ar || r.en)}</b> <span class="num">${left}</span> ${ua(r.unit)}${r.st === 'partial' ? ` <span class="chip acc">انشرى ${r.bought} من ${r.qty}</span>` : ''}
        <div class="mut small">${r.ar && r.en && r.ar !== r.en ? esc(r.en) + ' · ' : ''}${r.by === 'staff' ? 'من العاملين' : esc(who(r.by))}${lp && lp.price ? ` · آخر مرة ${lpTxt(lp)}${lp.shop ? ' · ' + esc(lp.shop) : ''}` : ''}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
        <button class="btn sm red" data-do="noBuy" data-line="${r.id}">ما بشتريه</button></div>`;
    }).join('') + '</div>';
  }
  if (!h) h = '<div class="card empty">ما في طلبات. العاملين يطلبون من صفحتهم، أو ضيف غرض من هني.</div>';
  h += `<div style="display:flex;gap:8px"><button class="btn ghost" style="flex:1" data-do="lineAdd">${ic('plus', 18)} زيد غرض</button><button class="btn ghost" style="flex:1" data-do="freeBuy">${ic('cart', 18)} شراء من غير طلب</button></div>`;
  const C = cartLines(K);
  if (C.length) {
    const tot = sum(C, c => c.price || 0), miss = C.filter(c => c.price == null).length;
    h = `<div class="sec"><span>بالكارت (${C.length})</span><button class="btn sm ghost" data-do="cartClear">رجّعهم كلهم</button></div><div class="card">` + C.map(c => `<div class="row tap" data-do="cartAdd" data-line="${c.r.id}"><div class="f"><b>${esc(c.r.ar || c.r.en)}</b> <span class="num">${c.q}</span> ${ua(c.r.unit)}<div class="mut small">${c.price != null && c.pm === 'unit' ? fm(c.p) + ' حق ' + ua(c.r.unit) + ' · ' : ''}اضغط تعدل أو ترجعه</div></div><b>${c.price != null ? money(c.price) : '<span class="mut">بدون سعر</span>'}</b></div>`).join('') + `</div>` + h;
    h += `<div class="card dark" style="position:sticky;bottom:calc(env(safe-area-inset-bottom) + 84px);display:flex;align-items:center;gap:10px"><div style="flex:1"><b>${C.length} بالكارت · ${money(tot)}</b><div class="mut small">${miss ? miss + ' بدون سعر، اكتب المجموع في الآخر' : 'المجموع من الأسعار اللي كتبتها'}</div></div><button class="btn" data-do="buy">تسجيل الشراء</button></div>`;
  }
  return h;
}
function vBuys() {
  const d = sd(), f = foodBal(d, PER), T = txOf(d, t => t.type === 'buy' && t.per === PER).concat((d.tx || []).filter(t => t.type === 'buy' && t.per === PER && t.status === 'void')).sort((a, b) => b.t - a.t);
  let h = perNav() + (f.env ? `<div class="sec"><span>ميزانية الماجلة</span><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div>` + foodCardEnv(f) : `<div class="card"><div class="row"><div class="f"><b>ميزانية الماجلة</b></div><button class="btn sm ghost" data-do="foodAlloc">المخصص</button><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div>
  ${f.carry ? kv('مرحّل', moneyC(f.carry)) : ''}${kv('مخصص', money(f.alloc))}${f.tops ? kv('زيادات', money(f.tops)) : ''}${f.refunds ? kv('مسترد', money(f.refunds)) : ''}${kv('المشتريات', money(f.spent))}${f.extra ? kv('مساهمات فوق الميزانية', money(f.extra)) : ''}
  ${bar(f.spent, f.avail, f.bal < 0)}<div class="row"><div class="f"><b>${f.bal < 0 ? 'العجز (ينخصم من فائض البيت)' : 'المتبقي (يروح لفائض البيت آخر الشهر)'}</b></div><b style="color:${f.bal < 0 ? 'var(--red)' : 'var(--pri)'}">${money(f.bal)}</b></div></div>`);
  for (const [r, nm] of [['a', who('a')], ['b', who('b')]]) { const ow = foodOwed(d, r); if (ow > 0) h += `<div class="alert acc"><div style="flex:1"><b>البيت مديون لـ${esc(nm)} ${money(ow)}</b><div class="mut small">ماجلة اندفعت من محفظته الشخصية. يظل مرحّل لين تحوله.</div><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-do="foodBack" data-who="${r}">حوّلت له</button><button class="btn sm ghost" data-do="foodZero" data-who="${r}">صفّره</button></div></div></div>`; }
  const by = {}; for (const t of T) if (t.status !== 'void') by[shopOf(t)] = (by[shopOf(t)] || 0) + t.amount;
  if (Object.keys(by).length) h += `<div class="sec">حسب المحل</div><div class="card">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([s, a]) => kv(esc(s), money(a))).join('')}</div>`;
  h += `<div class="sec">الفواتير</div><div class="card">${T.length ? T.map(t => `<div class="row tap" data-do="txOpen" data-id="${t.id}" style="${t.status === 'void' ? 'opacity:.5' : ''}"><div class="f"><b class="${t.status === 'void' ? 'strike' : ''}">${esc(shopOf(t))}</b> ${t.fix ? '<span class="chip blue">معدلة</span>' : ''}${t.status === 'void' ? '<span class="chip gray">ملغاة</span>' : ''}<div class="mut small">${dmy(t.date)} · ${esc(who(t.by))} · ${(t.items || []).length} أغراض${t.from !== 'house' ? ' · من ' + esc(acctName(t.from)) : ''}${(t.inv || []).length ? ' · فيها فاتورة' : ''}${buyFacts(d, t)}</div></div><b>${money(t.amount)}</b></div>`).join('') : '<div class="empty">ما في مشتريات هالشهر</div>'}</div>`;
  return h;
}
// invoice details: items without a price, invoice vs item prices, net after refunds
function buyFacts(d, t) {
  if (t.status === 'void') return ''; const I = (t.items || []).filter(i => i.line || i.name), np = I.filter(i => i.price == null).length, pr = sum(I, i => i.price || 0), ch = buyChain(d, t), rf = sum(txOf(d, x => x.type === 'refund' && ch.has(x.ref)), x => x.amount);
  return [np ? `<span style="color:var(--acc)">${np} بدون سعر</span>` : '', !np && pr && pr !== t.amount ? `فرق عن الأسعار ${fm(t.amount - pr)}` : '', rf ? `بعد الاسترداد ${fm(t.amount - rf)}` : ''].filter(Boolean).map(x => ' · ' + x).join('');
}
function freeBuy() {
  const recent = [...new Set((sd().tx || []).filter(t => t.type === 'buy' && t.shop).sort((a, b) => b.t - a.t).map(t => t.shop))].slice(0, 6);
  form({ title: 'شراء من غير طلب', note: 'لغرض اشتريته وهو مو في الطلبات. ينحسب على الماجلة.', saveLabel: 'سجّل',
    fields: [{ k: 'what', label: 'شنو اشتريت', req: true }, { k: 'amount', label: 'المبلغ', type: 'money', req: true }, { k: 'src', label: 'دفعت من', type: 'seg', opts: buySrcs(), value: buySrcs()[0][0] }, { k: 'shop', label: 'المحل', chips: [...new Set(['السوق المركزي - المحرق', 'الخضار'].concat(recent))].slice(0, 8) }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'files', label: 'صورة الفاتورة', type: 'photos', more: true }],
    onSave: async (v, op) => { const inv = await upPhotos(v.files); const shop = v.shop || 'محل';
      return act(S.s, d => { if ((d.tx || []).some(t => t.id === op)) return false; addTx(d, { id: op, type: 'buy', from: v.src, to: 'ext', amount: v.amount, date: v.date, shop, items: [{ name: v.what, qty: 1, unit: 'pcs', price: v.amount }], inv, mode: 'detail', foodMode: v.src === ROLE && foodEnv(d) ? 'extra' : 'budget', food: true, free: true, name: 'ماجلة: ' + shop }); }, `اشترى ${v.what} من غير طلب بـ ${fm(v.amount)}`); } });
}
function vFHist() {
  const s = segV('fh', 'veg'), d = sd(), H = (kd().hist || []).filter(e => e.sec === s);
  const price = e => { if (!e.pid) return 0; const t = (d.tx || []).find(x => x.id === e.pid && x.status !== 'void'); const it = t && (t.items || []).find(i => i.line === e.line); return it && it.price ? it.price : 0; };
  const ST = { bought: ['انشرى', '#EEF6F2'], partial: ['انشرى جزء', '#EEF6F2'], no: ['ما انشرى', '#FBEDEA'], cancel: ['ألغوه العاملين', '#F2F1EE'], reopened: ['انفتح مرة ثانية', '#F2F1EE'], returned: ['ترجّع', '#F2F1EE'] };
  let h = segH('fh', SECS.map(x => [x[0], x[1]])) + `<input class="inp" id="hs" placeholder="دوّر، مثلاً طماط"><div class="mut small" id="hsum"></div><div class="card">`;
  h += H.length ? H.slice(0, 500).map(e => { const p = price(e), st = ST[e.st] || [e.st, '#fff']; return `<div class="row" data-hrow data-s="${esc(((e.en || '') + ' ' + (e.ar || '')).toLowerCase())}" data-st="${e.st === 'partial' ? 'bought' : e.st}" data-q="${+e.qty || 0}" data-u="${esc(e.unit)}" data-p="${p / 1000 * 1000}" style="background:${st[1]};border-radius:10px;padding:9px 10px;margin:3px 0"><div class="f"><b>${esc(e.ar || e.en)}</b> ${e.qty} ${ua(e.unit)}<div class="mut small">${st[0]} · ${new Date(e.t).toLocaleString('ar-BH-u-nu-latn', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' })}</div></div>${p ? `<b>${money(p)}</b>` : ''}</div>`; }).join('') : '<div class="empty">ما في سجل لهالقسم</div>';
  return h + '</div>';
}

Object.assign(DO, {
  cartTog: (x, el) => { el.checked = false; DO.cartAdd(x); },
  cartAdd: x => {
    const r = kd().req[x.line]; if (!r) return; const c = typeof V.cart[x.line] === 'object' ? V.cart[x.line] : null, lp = r.item && lastPrice(r.item);
    form({ title: (r.ar || r.en) + ' · ' + leftOf(r) + ' ' + ua(r.unit), note: lp && lp.price ? `آخر مرة: ${lpTxt(lp)}${lp.shop ? ' · ' + esc(lp.shop) : ''}${lp.date ? ' · ' + dmy(lp.date) : ''}` : 'أول مرة نسجل سعره',
      fields: [{ k: 'p', label: 'السعر', type: 'money', zero: true, value: c && c.p != null ? c.p : '', hint: 'تقدر تخليه فاضي وتكتب مجموع الفاتورة في الآخر' },
        { k: 'pm', label: 'السعر المكتوب', type: 'seg', opts: [['line', 'المجموع'], ['unit', 'حق ' + ua(r.unit)]], value: c ? c.pm || 'line' : 'line' },
        { k: 'q', label: `الكمية اللي اشتريتها (${ua(r.unit)})`, type: 'qty', value: c && c.q ? c.q : leftOf(r), req: true },
        { k: 'rest', label: 'لو اشتريت أقل من المطلوب', type: 'seg', opts: [['done', 'خلص الطلب'], ['keep', 'الباقي يظل مطلوب']], value: c && c.keep ? 'keep' : 'done', show: v => v.q > 0 && v.q < leftOf(r) - 1e-9 }],
      saveLabel: c ? 'حفظ' : 'حطه بالكارت', delLabel: 'رجّعه للقائمة', onDelete: c ? () => { delete V.cart[x.line]; saveCart(); } : null,
      onSave: v => { V.cart[x.line] = { q: v.q, p: v.p, pm: v.pm, keep: v.rest === 'keep' && v.q < leftOf(r) - 1e-9 }; saveCart(); V.keepScroll = true; } });
  },
  cartClear: () => { V.cart = {}; saveCart(); render(); },
  noBuy: x => { const r = kd().req[x.line]; if (!r) return; act(S.k, k => { const y = k.req[x.line]; if (!y) return false; k.hist.unshift({ t: Date.now(), line: y.id, sec: y.sec, id: y.item, en: y.en, ar: y.ar, qty: Math.round((y.qty - (y.bought || 0)) * 1000) / 1000, unit: y.unit, st: 'no', by: ROLE }); delete k.req[x.line]; }).then(() => { delete V.cart[x.line]; saveCart(); render(); }); },
  secNo: x => form({ title: 'ما بنشتري باقي ' + secName(x.sec) + '؟', note: 'كل اللي باقي في هالقسم يطلع للعاملين «Not Purchased».', fields: [], saveLabel: 'إيه', onSave: () => act(S.k, k => { for (const y of Object.values(k.req)) if (y.sec === x.sec) { k.hist.unshift({ t: Date.now(), line: y.id, sec: y.sec, id: y.item, en: y.en, ar: y.ar, qty: Math.round((y.qty - (y.bought || 0)) * 1000) / 1000, unit: y.unit, st: 'no', by: ROLE }); delete k.req[y.id]; delete V.cart[y.id]; } saveCart(); }) }),
  lineAdd: () => form({ title: 'زيد غرض', fields: [{ k: 'name', label: 'الغرض', req: true }, { k: 'qty', label: 'الكمية', type: 'qty', req: true, value: 1 }, { k: 'unit', label: 'الوحدة', type: 'seg', opts: [['pcs', 'حبة'], ['kg', 'كيلو'], ['pack', 'باكيت']], value: 'pcs' }, { k: 'sec', label: 'القسم', type: 'select', opts: SECS.map(s => [s[0], s[1]]), value: 'other' }],
    onSave: (v, op) => act(S.k, k => { if (k.req[op]) return false; const c = (k.catalog || []).find(y => y.ar === v.name || (y.en || '').toLowerCase() === v.name.toLowerCase()); k.req[op] = { id: op, item: c ? c.id : '', sec: v.sec, en: c ? c.en : v.name, ar: c ? c.ar : v.name, qty: v.qty, unit: v.unit, by: ROLE, at: Date.now(), bought: 0, st: 'pending' }; }) }),
  buy: () => buyForm(), freeBuy: () => freeBuy(),
  foodBack: x => { const ow = foodOwed(sd(), x.who); form({ title: 'ترجيع لـ' + who(x.who), note: `المديون ${fm(ow)}. سجّل اللي رجعته له فعلاً${foodEnv(sd()) ? ' من فلوس الماجلة' : ' من حساب البيت'}.`, fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true, value: ow, check: v => v > ow ? 'أكبر من المديون' : '' }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }],
    onSave: (v, op) => act(S.s, d => { if (d.tx.some(t => t.id === op)) return false; if (v.amount > foodOwed(d, x.who)) stop('المبلغ أكبر من المديون'); addTx(d, { id: op, type: 'foodback', who: x.who, from: foodEnv(d) ? 'food' : 'house', to: x.who, amount: v.amount, date: v.date, name: 'ترجيع ماجلة لـ' + who(x.who) }); }, `حوّل من البيت لـ${who(x.who)} ${fm(v.amount)} (ماجلة)`) }); },
  foodZero: x => { const ow = foodOwed(sd(), x.who); form({ title: 'صفّر المديون لـ' + who(x.who) + '؟', note: `${fm(ow)} تنحسب من جيبه، وما يرجع شي من البيت.`, fields: [], saveLabel: 'صفّره',
    onSave: (v, op) => act(S.s, d => { if (d.tx.some(t => t.id === op)) return false; const n = foodOwed(d, x.who); if (!n) return false; addTx(d, { id: op, type: 'foodback', forgive: true, who: x.who, from: x.who, to: x.who, amount: n, date: today(), name: 'تصفير مديون ماجلة' }); }, `صفّر مديون الماجلة لـ${who(x.who)} ${fm(ow)}`) }); },
});

function buyForm() {
  const K = kd(), lines = Object.keys(V.cart).map(l => K.req[l]).filter(Boolean); if (!lines.length) return;
  const recent = [...new Set((sd().tx || []).filter(t => t.type === 'buy' && t.shop).sort((a, b) => b.t - a.t).map(t => t.shop))].slice(0, 6);
  const chips = [...new Set(['السوق المركزي - المحرق', 'الخضار'].concat(recent))].slice(0, 8);
  const C = cartLines(K), pr = sum(C, c => c.price || 0), allP = C.every(c => c.price != null);
  const fields = [{ type: 'info', html: C.map(c => `${esc(c.r.ar || c.r.en)} ${c.q} ${ua(c.r.unit)}: ${c.price != null ? fm(c.price) : 'بدون سعر'}${c.keep ? ' (الباقي يظل مطلوب)' : ''}`).join('<br>') + `<br><b>مجموع الأسعار: ${fm(pr)}</b>` }];
  fields.push({ k: 'total', label: 'إجمالي الفاتورة', type: 'money', value: allP && pr ? pr : '', hint: allP ? 'من أسعارك. عدله لو الفاتورة غير' : 'في أغراض بدون سعر، اكتب إجمالي الفاتورة', check: val => !allP && !val ? 'اكتب إجمالي الفاتورة' : '' },
    { k: 'src', label: 'دفعت من', type: 'seg', opts: buySrcs(), value: buySrcs()[0][0] }, { type: 'info', html: '<div class="mut small">🔒 الدفع من محفظتك ينسجل في سجل البيت المشترك (المبلغ والاسم يبينون للثاني). رصيد محفظتك وباقي حركاتك تظل خاصة.</div>', show: v => v.src === ROLE },
    { k: 'fmode', label: 'من محفظتك:', type: 'seg', opts: [['budget', 'من ميزانية الماجلة'], ['extra', 'مساهمة فوق الميزانية']], value: 'budget', show: v => v.src === ROLE && !foodEnv(sd()) },
    { k: 'shop', label: 'المحل', chips, more: false }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true },
    { k: 'files', label: 'صورة الفاتورة', type: 'photos', more: true }, { k: 'note', label: 'ملاحظة', more: true });
  form({
    title: 'تسجيل الشراء', note: '', saveLabel: 'تم الشراء', fields,
    onSave: async (v, op, warned) => {
      const seen = {}; for (const c of C) seen[c.r.id] = claimedQty(sd(), c.r.id);
      const items = C.map(c => ({ line: c.r.id, id: c.r.item, name: c.r.ar || c.r.en, qty: c.q, unit: c.r.unit, price: c.price, done: !c.keep, reqQty: c.r.qty, copy: { item: c.r.item, sec: c.r.sec, en: c.r.en, ar: c.r.ar, unit: c.r.unit } }));
      v.mode = C.some(c => c.price != null) ? 'detail' : 'quick';
      const amount = v.total != null ? v.total : sum(items, i => i.price || 0);
      if (!amount) stop('المبلغ صفر. اكتب إجمالي الفاتورة أو الأسعار.');
      const fmode = v.src === ROLE ? (foodEnv(sd()) ? 'extra' : v.fmode) : 'budget', fb = foodBal(sd(), perOf(sd(), v.date));
      if (v.src === 'food' && !warned && !foodBal(sd(), perOf(sd(), v.date)).fromHouse) return { warn: 'الماجلة للحين ما انحولت لها فلوس من البيت هالشهر. بتطلع بالسالب لين تضغط «تم التحويل» عليها في الالتزامات. أسجل؟' };
      if (fmode === 'budget' && amount > fb.bal && !warned) return { warn: `الفاتورة ${fm(amount)} أكبر من المتبقي في الماجلة (${fm(fb.bal)}). التجاوز ${fm(amount - Math.max(0, fb.bal))} بيطلع عجز بالأحمر وينخصم من فائض البيت. متأكد؟` };
      if (v.src === 'house' && !warned) { const p = picture(sd(), workPer(sd())); if (amount > p.bal) return { warn: `رصيد البيت ${fm(p.bal)} أقل من الفاتورة. متأكد إن الدفع صار؟` }; }
      const inv = await upPhotos(v.files);
      await act(S.s, d => {
        if ((d.tx || []).some(t => t.id === op)) return false;
        for (const it of items) { const c = claimedQty(d, it.line); if (c > seen[it.line] + 1e-9) stop(`«${it.name}» انسجل شراه من جهاز ثاني قبل شوي. ما سجلت شي.`); }
        const shop = v.shop || shopOf({ t: Date.now(), date: v.date });
        addTx(d, { id: op, type: 'buy', from: v.src, to: 'ext', amount, date: v.date, shop, items, inv, note: v.note, mode: v.mode, foodMode: fmode, food: true, name: 'ماجلة: ' + shop, secs: [...new Set(lines.map(r => r.sec))] });
        for (const it of items) if (it.id && it.price > 0) d.food.prices[it.id] = { price: it.price, qty: it.qty, unit: it.unit, shop: v.shop, date: v.date };
      }, `اشترى ${items.length} أغراض من ${v.shop || 'محل'} بـ ${fm(amount)}${v.src !== 'house' ? ' (من محفظة ' + ME.name + ')' : ''}`);
      for (const it of items) delete V.cart[it.line]; saveCart();
    }
  });
}
// a purchase and its edited versions share one chain (fix → older id); refunds count against the whole chain
function buyChain(d, t) { const ids = new Set([t.id]); let o = t; while (o && o.fix) { ids.add(o.fix); o = (d.tx || []).find(x => x.id === o.fix); } let grew = true; while (grew) { grew = false; for (const x of d.tx || []) if (x.fix && ids.has(x.fix) && !ids.has(x.id)) { ids.add(x.id); grew = true; } } return ids; }
function buyOpen(t) {
  const items = (t.items || []).map(i => `${esc(i.name)} ${i.qty || ''} ${ua(i.unit)}${i.price ? ' · ' + fm(i.price) : ''}`).join('<br>');
  const head = `<div class="card">${kv('المحل', esc(t.shop || ''))}${kv('المبلغ', money(t.amount))}${kv('التاريخ', dmy(t.date))}${kv('من', esc(acctName(t.from)))}${kv('سجلها', esc(who(t.by)))}${t.status === 'void' ? kv('الحالة', '<span class="chip red">ملغاة</span>') : ''}</div><div class="mut">${items}</div>${thumbs(t.inv)}`;
  if (t.status === 'void' || (t.from === OTHER)) return pick('فاتورة ' + (t.shop || ''), [], head);
  pick('فاتورة ' + (t.shop || ''), [
    ['تعديل الفاتورة', 'الأغراض والكميات والأسعار، المحل، دفعت من', () => buyEdit(t)],
    ['إلغاء الفاتورة', 'يرجع المبلغ مرة وحدة', () => form({ title: 'إلغاء فاتورة ' + (t.shop || ''), fields: [{ k: 'reopen', label: 'رجّع الأغراض كطلبات مفتوحة', type: 'check', value: true }], saveLabel: 'إلغاء الفاتورة', onSave: v => act(S.s, d => { const ch = buyChain(d, t); const o = voidTx(d, t.id); if (!o) return false; o.reopen = !!v.reopen; for (const x of okTx(d)) if (x.type === 'refund' && ch.has(x.ref)) voidTx(d, x.id); }, `ألغى فاتورة ${t.shop} ${fm(t.amount)}`) })],
    ['استرداد أو إرجاع غرض', 'مبلغ جزئي يرجع', () => form({ title: 'استرداد', fields: [{ k: 'amount', label: 'المبلغ المسترد', type: 'money', req: true, check: v => v > t.amount ? 'أكبر من الفاتورة' : '' }].concat((t.items || []).filter(i => i.line).map((i, n) => ({ k: 'r' + n, label: 'رجّعت ' + i.name + ' (يرجع طلب مفتوح)', type: 'check' }))).concat([{ k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }]),
      onSave: (v, op) => act(S.s, d => { const ret = (t.items || []).filter(i => i.line).filter((i, n) => v['r' + n]); const ch = buyChain(d, t), cur = (d.tx || []).find(x => ch.has(x.id) && x.status !== 'void'); if (!cur) stop('الفاتورة ملغاة'); const done = sum(txOf(d, x => x.type === 'refund' && ch.has(x.ref)), x => x.amount); if (d.tx.some(x => x.id === op)) return false; if (done + v.amount > cur.amount) stop('مجموع الاسترداد أكبر من الفاتورة'); if (done + v.amount > t.amount) stop('مجموع الاسترداد أكبر من الفاتورة'); addTx(d, { id: op, type: 'refund', from: 'ext', to: t.from, amount: v.amount, date: v.date, ref: t.id, food: t.foodMode !== 'extra', reopen: ret.length > 0, items: ret, name: 'استرداد ' + (t.shop || '') }); }, `استرداد ${fm(v.amount)} من ${t.shop}`) })],
  ], head);
}

function buyEdit(t) {
  const its = t.items || [], fields = [];
  its.forEach((i, n) => {
    fields.push({ type: 'info', html: `<b>${esc(i.name)}</b>` });
    fields.push({ k: 'x' + n, label: 'شيله من الفاتورة', type: 'check', value: false });
    fields.push({ k: 'q' + n, label: `الكمية (${ua(i.unit)})`, type: 'qty', value: i.qty, req: true, show: v => !v['x' + n] });
    fields.push({ k: 'p' + n, label: 'السعر (المجموع)', type: 'money', zero: true, value: i.price != null ? i.price : '', show: v => !v['x' + n] });
  });
  fields.push({ type: 'info', html: '<b>زيد غرض</b>' }, { k: 'nn', label: 'الغرض', more: false }, { k: 'nq', label: 'الكمية', type: 'qty', show: v => !!v.nn }, { k: 'nu', label: 'الوحدة', type: 'seg', opts: [['pcs', 'حبة'], ['kg', 'كيلو'], ['pack', 'باكيت'], ['box', 'كرتون']], value: 'pcs', show: v => !!v.nn }, { k: 'np', label: 'السعر', type: 'money', zero: true, show: v => !!v.nn },
    { k: 'amount', label: 'إجمالي الفاتورة', type: 'money', ph: fmIn(t.amount), hint: `الحالي ${fm(t.amount)}. اتركه فاضي ونحسبه من الأسعار لو كلها مكتوبة`, },
    { k: 'src', label: 'دفعت من', type: 'seg', opts: buySrcs(), value: t.from === OTHER || t.from === 'house' || t.from === 'food' ? buySrcs()[0][0] : t.from },
    { k: 'fmode', label: 'من محفظتك:', type: 'seg', opts: [['budget', 'من ميزانية الماجلة'], ['extra', 'مساهمة فوق الميزانية']], value: t.foodMode === 'extra' ? 'extra' : 'budget', show: v => v.src === ROLE && !foodEnv(sd()) },
    { k: 'shop', label: 'المحل', value: t.shop && t.shop !== 'محل' ? t.shop : '' }, { k: 'date', label: 'التاريخ', type: 'date', value: t.date, req: true });
  form({ title: 'تعديل ' + shopOf(t), note: 'الغرض اللي تشيله يرجع طلب مفتوح في القائمة.', fields, saveLabel: 'حفظ التعديل',
    onSave: (v, op) => {
      const items = [];
      its.forEach((i, n) => { if (!v['x' + n]) items.push({ ...JSON.parse(JSON.stringify(i)), qty: v['q' + n], price: v['p' + n] != null ? v['p' + n] : null }); });
      if (v.nn) { if (!v.nq) stop('اكتب كمية الغرض الجديد'); const c = (kd().catalog || []).find(y => y.ar === v.nn || (y.en || '').toLowerCase() === v.nn.toLowerCase()); items.push({ id: c ? c.id : '', name: c ? c.ar : v.nn, qty: v.nq, unit: v.nu, price: v.np }); }
      if (!items.length) stop('ما بقى شي في الفاتورة. استخدم «إلغاء الفاتورة».');
      const allP = items.every(i => i.price != null), amount = v.amount != null ? v.amount : allP ? sum(items, i => i.price) : t.amount;
      if (!amount) stop('المبلغ صفر');
      const shop = v.shop || shopOf(t), dropped = its.length - its.filter((i, n) => !v['x' + n]).length;
      return act(S.s, d => {
        if (d.tx.some(x => x.id === op)) return false; const ch0 = buyChain(d, t), rf = sum(txOf(d, x => x.type === 'refund' && ch0.has(x.ref)), x => x.amount); if (amount < rf) stop(`انسترد من هالفاتورة ${fm(rf)}. ما يصير المبلغ يصير أقل منه.`); const o = voidTx(d, t.id, op);
        addTx(d, { ...JSON.parse(JSON.stringify(o)), id: op, status: 'ok', amount, shop, name: 'ماجلة: ' + shop, date: v.date, per: perOf(d, v.date), from: v.src, foodMode: v.src === ROLE ? (foodEnv(d) ? 'extra' : v.fmode) : 'budget', items, mode: items.some(i => i.price != null) ? 'detail' : 'quick', dropReopen: dropped > 0, fix: o.id, voidBy: undefined, voidAt: undefined, voidRole: undefined, t: Date.now(), by: ROLE });
        for (const it of items) if (it.id && it.price > 0) d.food.prices[it.id] = { price: it.price, qty: it.qty, unit: it.unit, shop, date: v.date };
      }, `عدّل فاتورة ${shop}: ${fm(t.amount)} ← ${fm(amount)}${dropped ? ` وشال ${dropped} أغراض` : ''}`);
    } });
}
