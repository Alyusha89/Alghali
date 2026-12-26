'use strict';
// ---------------- الماجلة: requests → one purchase → kitchen history ----------------
const secName = s => (SECS.find(x => x[0] === s) || [, s])[1];
const lastPrice = id => (sd().food.prices || {})[id];
const lpTxt = lp => lp.qty > 0 && lp.qty !== 1 ? `${fm(Math.round(lp.price / lp.qty))} د.ب حق ${ua(lp.unit)} (${lp.qty} ${ua(lp.unit)} بـ ${fm(lp.price)})` : `${fm(lp.price)} د.ب حق ${lp.qty || 1} ${ua(lp.unit)}`;
const leftOf = r => Math.round((r.qty - (r.bought || 0)) * 1000) / 1000;
function cartLines(K) {
  return Object.keys(V.cart).map(l => { const r = K.req[l]; if (!r) return null; const c = typeof V.cart[l] === 'object' ? V.cart[l] : {}; const q = c.q > 0 ? Math.min(c.q, leftOf(r)) || leftOf(r) : leftOf(r);
    const price = c.p != null ? (c.pm === 'unit' ? Math.round(c.p * q) : c.p) : null; return { r, q, p: c.p, pm: c.pm || 'line', price }; }).filter(Boolean);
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
  h += `<button class="btn ghost w" data-do="lineAdd">${ic('plus', 18)} زيد غرض</button>`;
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
  let h = perNav() + `<div class="card"><div class="row"><div class="f"><b>ميزانية الماجلة</b></div><button class="btn sm ghost" data-do="foodAlloc">المخصص</button><button class="btn sm ghost" data-do="topup">${ic('plus', 16)} زيادة</button></div>
  ${kv('مرحّل', moneyC(f.carry))}${kv('مخصص', money(f.alloc))}${f.tops ? kv('زيادات', money(f.tops)) : ''}${f.refunds ? kv('مسترد', money(f.refunds)) : ''}${kv('المشتريات', money(f.spent))}${f.extra ? kv('مساهمات فوق الميزانية', money(f.extra)) : ''}
  ${bar(f.spent, f.avail, f.bal < 0)}<div class="row"><div class="f"><b>${f.bal < 0 ? 'العجز (ينتقل للشهر الجاي)' : 'المتبقي (ينتقل للشهر الجاي)'}</b></div><b style="color:${f.bal < 0 ? 'var(--red)' : 'var(--pri)'}">${money(f.bal)}</b></div></div>`;
  const by = {}; for (const t of T) if (t.status !== 'void') by[t.shop || 'محل'] = (by[t.shop || 'محل'] || 0) + t.amount;
  if (Object.keys(by).length) h += `<div class="sec">حسب المحل</div><div class="card">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([s, a]) => kv(esc(s), money(a))).join('')}</div>`;
  h += `<div class="sec">الفواتير</div><div class="card">${T.length ? T.map(t => `<div class="row tap" data-do="txOpen" data-id="${t.id}" style="${t.status === 'void' ? 'opacity:.5' : ''}"><div class="f"><b class="${t.status === 'void' ? 'strike' : ''}">${esc(t.shop || 'محل')}</b> ${t.fix ? '<span class="chip blue">معدلة</span>' : ''}${t.status === 'void' ? '<span class="chip gray">ملغاة</span>' : ''}<div class="mut small">${dmy(t.date)} · ${esc(who(t.by))} · ${(t.items || []).length} أغراض${t.from !== 'house' ? ' · من ' + esc(acctName(t.from)) : ''}${(t.inv || []).length ? ' · فيها فاتورة' : ''}</div></div><b>${money(t.amount)}</b></div>`).join('') : '<div class="empty">ما في مشتريات هالشهر</div>'}</div>`;
  return h;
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
        { k: 'q', label: `الكمية اللي اشتريتها (${ua(r.unit)})`, type: 'qty', value: c && c.q ? c.q : leftOf(r), req: true, check: q => q > leftOf(r) + 1e-9 ? 'أكثر من المطلوب (' + leftOf(r) + ')' : '' }],
      saveLabel: c ? 'حفظ' : 'حطه بالكارت', delLabel: 'رجّعه للقائمة', onDelete: c ? () => { delete V.cart[x.line]; saveCart(); } : null,
      onSave: v => { V.cart[x.line] = { q: v.q, p: v.p, pm: v.pm }; saveCart(); V.keepScroll = true; } });
  },
  cartClear: () => { V.cart = {}; saveCart(); render(); },
  noBuy: x => { const r = kd().req[x.line]; if (!r) return; act(S.k, k => { const y = k.req[x.line]; if (!y) return false; k.hist.unshift({ t: Date.now(), line: y.id, sec: y.sec, id: y.item, en: y.en, ar: y.ar, qty: Math.round((y.qty - (y.bought || 0)) * 1000) / 1000, unit: y.unit, st: 'no', by: ROLE }); delete k.req[x.line]; }).then(() => { delete V.cart[x.line]; saveCart(); render(); }); },
  secNo: x => form({ title: 'ما بنشتري باقي ' + secName(x.sec) + '؟', note: 'كل اللي باقي في هالقسم يطلع للعاملين «Not Purchased».', fields: [], saveLabel: 'إيه', onSave: () => act(S.k, k => { for (const y of Object.values(k.req)) if (y.sec === x.sec) { k.hist.unshift({ t: Date.now(), line: y.id, sec: y.sec, id: y.item, en: y.en, ar: y.ar, qty: Math.round((y.qty - (y.bought || 0)) * 1000) / 1000, unit: y.unit, st: 'no', by: ROLE }); delete k.req[y.id]; delete V.cart[y.id]; } saveCart(); }) }),
  lineAdd: () => form({ title: 'زيد غرض', fields: [{ k: 'name', label: 'الغرض', req: true }, { k: 'qty', label: 'الكمية', type: 'qty', req: true, value: 1 }, { k: 'unit', label: 'الوحدة', type: 'seg', opts: [['pcs', 'حبة'], ['kg', 'كيلو'], ['pack', 'باكيت']], value: 'pcs' }, { k: 'sec', label: 'القسم', type: 'select', opts: SECS.map(s => [s[0], s[1]]), value: 'other' }],
    onSave: (v, op) => act(S.k, k => { if (k.req[op]) return false; const c = (k.catalog || []).find(y => y.ar === v.name || (y.en || '').toLowerCase() === v.name.toLowerCase()); k.req[op] = { id: op, item: c ? c.id : '', sec: v.sec, en: c ? c.en : v.name, ar: c ? c.ar : v.name, qty: v.qty, unit: v.unit, by: ROLE, at: Date.now(), bought: 0, st: 'pending' }; }) }),
  buy: () => buyForm(),
});

function buyForm() {
  const K = kd(), lines = Object.keys(V.cart).map(l => K.req[l]).filter(Boolean); if (!lines.length) return;
  const recent = [...new Set((sd().tx || []).filter(t => t.type === 'buy' && t.shop).sort((a, b) => b.t - a.t).map(t => t.shop))].slice(0, 6);
  const chips = [...new Set(['السوق المركزي - المحرق', 'الخضار'].concat(recent))].slice(0, 8);
  const C = cartLines(K), pr = sum(C, c => c.price || 0), allP = C.every(c => c.price != null);
  const fields = [{ type: 'info', html: C.map(c => `${esc(c.r.ar || c.r.en)} ${c.q} ${ua(c.r.unit)}: ${c.price != null ? fm(c.price) : 'بدون سعر'}`).join('<br>') + `<br><b>مجموع الأسعار: ${fm(pr)}</b>` }];
  fields.push({ k: 'total', label: 'إجمالي الفاتورة', type: 'money', value: allP && pr ? pr : '', hint: allP ? 'من أسعارك. عدله لو الفاتورة غير' : 'في أغراض بدون سعر، اكتب إجمالي الفاتورة', check: val => !allP && !val ? 'اكتب إجمالي الفاتورة' : '' },
    { k: 'src', label: 'دفعت من', type: 'seg', opts: [['house', 'محفظة البيت'], [ROLE, 'محفظتي']].concat((sd().debts || []).filter(x => !x.deleted && !x.closed && x.kind === 'card').map(x => ['debt:' + x.id, x.name])), value: 'house' },
    { k: 'fmode', label: 'من محفظتك:', type: 'seg', opts: [['budget', 'من ميزانية الماجلة'], ['extra', 'مساهمة فوق الميزانية']], value: 'budget', show: v => v.src === ROLE },
    { k: 'shop', label: 'المحل', chips, more: false }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true },
    { k: 'files', label: 'صورة الفاتورة', type: 'photos', more: true }, { k: 'note', label: 'ملاحظة', more: true });
  form({
    title: 'تسجيل الشراء', note: '', saveLabel: 'تم الشراء', fields,
    onSave: async (v, op, warned) => {
      const items = C.map(c => ({ line: c.r.id, id: c.r.item, name: c.r.ar || c.r.en, qty: c.q, unit: c.r.unit, price: c.price, done: c.q >= leftOf(c.r) - 1e-9, reqQty: c.r.qty, copy: { item: c.r.item, sec: c.r.sec, en: c.r.en, ar: c.r.ar, unit: c.r.unit } }));
      v.mode = C.some(c => c.price != null) ? 'detail' : 'quick';
      const amount = v.total != null ? v.total : sum(items, i => i.price || 0);
      if (!amount) stop('المبلغ صفر. اكتب إجمالي الفاتورة أو الأسعار.');
      const fmode = v.src === ROLE ? v.fmode : 'budget', fb = foodBal(sd(), perOf(sd(), v.date));
      if (fmode === 'budget' && amount > fb.bal && !warned) return { warn: `الفاتورة ${fm(amount)} أكبر من المتبقي في الماجلة (${fm(fb.bal)}). التجاوز ${fm(amount - Math.max(0, fb.bal))} بيطلع عجز بالأحمر وينتقل للشهر الجاي. متأكد؟` };
      if (v.src === 'house' && !warned) { const p = picture(sd(), workPer(sd())); if (amount > p.bal) return { warn: `رصيد البيت ${fm(p.bal)} أقل من الفاتورة. متأكد إن الدفع صار؟` }; }
      const inv = await upPhotos(v.files);
      await act(S.s, d => {
        if ((d.tx || []).some(t => t.id === op)) return false;
        for (const it of items) { const c = claimedQty(d, it.line); if (c >= it.reqQty - 1e-9) stop(`«${it.name}» انسجل شراه من جهاز ثاني قبل شوي. ما سجلت شي.`); }
        addTx(d, { id: op, type: 'buy', from: v.src, to: 'ext', amount, date: v.date, shop: v.shop || 'محل', items, inv, note: v.note, mode: v.mode, foodMode: fmode, food: true, name: 'ماجلة: ' + (v.shop || 'محل'), secs: [...new Set(lines.map(r => r.sec))] });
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
    ['تعديل الفاتورة', 'المبلغ، المحل، التاريخ', () => form({ title: 'تعديل الفاتورة', note: 'الفاتورة القديمة تنحفظ ملغاة، والفرق بس ينعكس على المحفظة والماجلة.', fields: [{ k: 'amount', label: 'المبلغ الصحيح', type: 'money', req: true, value: t.amount }, { k: 'shop', label: 'المحل', value: t.shop }, { k: 'date', label: 'التاريخ', type: 'date', value: t.date, req: true }, { k: 'note', label: 'سبب التعديل' }],
      onSave: (v, op) => act(S.s, d => { if (d.tx.some(x => x.id === op)) return false; const o = voidTx(d, t.id, op); addTx(d, { ...JSON.parse(JSON.stringify(o)), id: op, status: 'ok', amount: v.amount, shop: v.shop, date: v.date, per: perOf(d, v.date), fix: o.id, voidBy: undefined, voidAt: undefined, voidRole: undefined, t: Date.now(), by: ROLE, note: v.note }); }, `عدّل فاتورة ${t.shop}: ${fm(t.amount)} ← ${fm(v.amount)}`) })],
    ['إلغاء الفاتورة', 'يرجع المبلغ مرة وحدة', () => form({ title: 'إلغاء فاتورة ' + (t.shop || ''), fields: [{ k: 'reopen', label: 'رجّع الأغراض كطلبات مفتوحة', type: 'check', value: true }], saveLabel: 'إلغاء الفاتورة', onSave: v => act(S.s, d => { const ch = buyChain(d, t); const o = voidTx(d, t.id); if (!o) return false; o.reopen = !!v.reopen; for (const x of okTx(d)) if (x.type === 'refund' && ch.has(x.ref)) voidTx(d, x.id); }, `ألغى فاتورة ${t.shop} ${fm(t.amount)}`) })],
    ['استرداد أو إرجاع غرض', 'مبلغ جزئي يرجع', () => form({ title: 'استرداد', fields: [{ k: 'amount', label: 'المبلغ المسترد', type: 'money', req: true, check: v => v > t.amount ? 'أكبر من الفاتورة' : '' }].concat((t.items || []).filter(i => i.line).map((i, n) => ({ k: 'r' + n, label: 'رجّعت ' + i.name + ' (يرجع طلب مفتوح)', type: 'check' }))).concat([{ k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }]),
      onSave: (v, op) => act(S.s, d => { const ret = (t.items || []).filter(i => i.line).filter((i, n) => v['r' + n]); const ch = buyChain(d, t), cur = (d.tx || []).find(x => ch.has(x.id) && x.status !== 'void'); if (!cur) stop('الفاتورة ملغاة'); const done = sum(txOf(d, x => x.type === 'refund' && ch.has(x.ref)), x => x.amount); if (d.tx.some(x => x.id === op)) return false; if (done + v.amount > cur.amount) stop('مجموع الاسترداد أكبر من الفاتورة'); if (done + v.amount > t.amount) stop('مجموع الاسترداد أكبر من الفاتورة'); addTx(d, { id: op, type: 'refund', from: 'ext', to: t.from, amount: v.amount, date: v.date, ref: t.id, food: t.foodMode !== 'extra', reopen: ret.length > 0, items: ret, name: 'استرداد ' + (t.shop || '') }); }, `استرداد ${fm(v.amount)} من ${t.shop}`) })],
  ], head);
}
