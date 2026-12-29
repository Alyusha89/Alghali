// بيتي V2 — الديون: الكريدت كارد، قروض البنك، أي دين ثاني.
// Balance of a debt = opening amount + card spending − payments. Payments are tx TO 'debt:<id>', card spending is tx FROM it.
// The monthly plan shows up as a due ("سداد: …") in the month plan; extra payments can come from any wallet, savings or outside money.
const DKIND = { card: 'كريدت كارد', loan: 'قرض بنك', other: 'دين ثاني' };
// a bank loan: how many installments were paid since the first one (before + inside the app) and how many are left
function loanHist(d, x, I) {
  if (x.kind !== 'loan' || !x.first || !x.monthly) return ''; const mi = s => +s.slice(0, 4) * 12 + +s.slice(5, 7);
  const before = Math.max(0, mi(x.openDate || today()) - mi(x.first) + (+(x.openDate || '').slice(8) >= +x.first.slice(8) ? 1 : 0));
  const inApp = new Set(I.tx.filter(t => t.to === 'debt:' + x.id && t.type === 'pay').map(t => t.per)).size, paid = before + inApp, left = Math.ceil(Math.max(0, I.left) / x.monthly), tot = paid + left;
  return `<div class="card" style="background:var(--bg2,#f6f3ee);margin:6px 0;padding:10px"><div class="small"><b>دفعت ${paid} قسط من ${tot}</b> (${Math.round(paid / tot * 100)}%) · باقي ${left} قسط${x.end ? ' لين ' + dmy(x.end) : ''}</div>${bar(paid, tot)}<div class="mut small">من ${dmy(x.first)}: تقريباً ${fm(paid * x.monthly)} د.ب انسدد${x.principal ? ` · أصل التمويل ${fm(x.principal)}` : ''}</div></div>`;
}
function loanCard(d, x) {
  const I = debtInfo(d, x), mi = s => +s.slice(0, 4) * 12 + +s.slice(5, 7);
  const before = Math.max(0, mi(x.openDate || today()) - mi(x.first) + (+(x.openDate || '').slice(8) >= +x.first.slice(8) ? 1 : 0));
  const paidN = before + new Set(I.tx.filter(t => t.to === 'debt:' + x.id && t.type === 'pay').map(t => t.per)).size;
  const left = Math.max(0, I.left), leftN = Math.ceil(left / x.monthly), paidAmt = paidN * x.monthly, tot = paidAmt + left;
  return `<div class="card"><div class="tap" data-do="debtEdit" data-id="${x.id}" style="cursor:pointer"><b>${esc(x.name)}</b><div class="mut small">القسط ${fm(x.monthly)} د.ب يوم ${x.day || 1} كل شهر</div></div>
    ${kv('الباقي', `<span style="color:var(--red)">${money(left)}</span> <span class="mut small">من ${fm(tot)}</span>`)}${bar(paidAmt, tot)}
    <div class="trio" style="margin:8px 0"><div><div class="mut small">دفعت</div><b>${paidN} قسط</b><div class="small">${fm(paidAmt)}</div></div><div><div class="mut small">باقي</div><b>${leftN} قسط</b><div class="small">${fm(left)}</div></div><div><div class="mut small">آخر قسط</div><b>${x.end ? dmy(x.end) : '-'}</b></div></div>
    <div class="btns" style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" data-do="debtPay" data-id="${x.id}">سدّد دفعة</button><button class="btn sm ghost" data-do="debtLog" data-id="${x.id}">السجل</button></div></div>`;
}
function vDebt() {
  const d = sd(), L = (d.debts || []).filter(x => !x.deleted);
  let h = `<div class="sec"><span>الديون</span><button class="btn sm ghost" data-do="debtAdd">${ic('plus', 16)} دين</button></div>`;
  if (!L.length) return h + `<div class="card"><div class="empty">ما في ديون مسجلة. ضيف الكريدت كارد أو قرض البنك من «+ دين».</div></div>`;
  const tot = sum(L.filter(x => !x.closed), x => Math.max(0, debtLeft(d, x)));
  h += `<div class="card"><div class="mut">مجموع الباقي على الديون</div><div class="big" style="color:${tot ? 'var(--red)' : 'var(--pri)'}">${money(tot)}</div></div>`;
  for (const x of L) {
    if (x.kind === 'loan' && x.first && x.monthly && !x.closed) { h += loanCard(d, x); continue; }
    const I = debtInfo(d, x), pct = I.total > 0 ? Math.round(I.paid / I.total * 100) : 0;
    const fin = I.months ? perName(addMonths(workPer(d), I.months - 1)) : '';
    h += `<div class="card" style="${x.closed ? 'opacity:.6' : ''}"><div class="row"><div class="f tap" data-do="debtEdit" data-id="${x.id}" style="cursor:pointer"><b>${esc(x.name)}</b> <span class="chip gray">${DKIND[x.kind] || ''}</span>${x.closed ? ' <span class="chip">مسكّر</span>' : ''}<div class="mut small">${x.monthly ? `الخطة ${fm(x.monthly)} د.ب كل شهر يوم ${x.day || 1}` : 'بدون خطة شهرية'}${fin ? ` · يخلص تقريباً ${esc(fin)}` : ''}</div></div></div>
      ${kv('الباقي', `<span style="color:${I.left > 0 ? 'var(--red)' : 'var(--pri)'}">${money(I.left)}</span>`)}${bar(I.paid, I.total)}
      <div class="mut small" style="margin:4px 0">انسدد ${fm(I.paid)} من ${fm(I.total)} (${pct}%)${I.charges ? ` · منها مشتريات جديدة ${fm(I.charges)}` : ''}</div>
      ${(() => { if (x.closed || !x.monthly || I.left <= 0) return ''; const cp = workPer(d); let nx = dues(d, cp).find(y => y.key === `db:${x.id}:${cp}`); if (!nx || nx.st === 'paid') nx = dues(d, addMonths(cp, 1)).find(y => y.key === `db:${x.id}:${addMonths(cp, 1)}`); const nPaid = new Set(I.tx.filter(t => t.to === 'debt:' + x.id && t.type === 'pay').map(t => t.per)).size;
        return `<div class="small" style="margin:4px 0">${nx ? `الدفعة الجاية <b>${fm(nx.left || nx.amount)}</b> د.ب يوم ${dmy(dueOn(d, nx))}` : ''}${I.months ? ` · باقي ${I.months} قسط` : ''}${nPaid ? ` (اندفع ${nPaid})` : ''}${x.end ? ` · ينتهي ${dmy(x.end)}` : ''}</div>`; })()}
      ${loanHist(d, x, I)}
      ${Object.keys(I.bySrc).length ? `<div class="mut small">${Object.entries(I.bySrc).map(([k, v]) => `من ${esc(acctName(k))} ${fm(v)}`).join(' · ')}</div>` : ''}
      ${x.closed ? '' : `<div class="btns" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" data-do="debtPay" data-id="${x.id}">سدّد دفعة</button>${x.kind === 'card' ? `<button class="btn sm ghost" data-do="debtCharge" data-id="${x.id}">صرفت بالكارت</button><button class="btn sm ghost" data-do="debtSync" data-id="${x.id}">طابق مع الكشف</button>` : ''}<button class="btn sm ghost" data-do="debtLog" data-id="${x.id}">السجل</button></div>`}</div>`;
  }
  return h + `<div class="mut small">الدفعة الشهرية تطلع في «التوزيع» مع الالتزامات. وأي مشتريات بالكارت تزيد الدين، وما تنقص محفظة البيت.</div>`;
}
function debtForm(x) {
  form({
    title: x ? 'تعديل: ' + x.name : 'دين جديد', note: x ? 'الرصيد الافتتاحي يتغير بس إذا غلطت فيه. السداد سجّله من «سدّد دفعة».' : '',
    fields: [{ k: 'name', label: 'الاسم', req: true, value: x ? x.name : '', ph: 'الكريدت كارد' },
      { k: 'kind', label: 'النوع', type: 'seg', opts: [['card', 'كريدت كارد'], ['loan', 'قرض بنك'], ['other', 'دين ثاني']], value: x ? x.kind : 'card' },
      { k: 'open', label: 'الباقي عليه', type: 'money', req: true, value: x ? x.open : '' },
      { k: 'openDate', label: 'بتاريخ', type: 'date', req: true, value: x ? x.openDate : today() },
      { k: 'monthly', label: 'كم تسدد كل شهر (أو القسط)', type: 'money', zero: true, value: x ? x.monthly : '' },
      { k: 'day', label: 'يوم السداد', type: 'qty', value: (x && x.day) || 1, check: v => v > 31 || v < 1 || v % 1 ? 'يوم من 1 إلى 31' : '' },
      { k: 'from', label: 'تبدأ الخطة من شهر', type: 'month', req: true, value: (x && x.from) || workPer(sd()) },
      { k: 'src', label: 'الدفعة الشهرية من', type: 'seg', opts: srcOpts(true), value: (x && x.src) || 'house' },
      { k: 'end', label: 'تاريخ آخر قسط (للقرض)', type: 'date', value: x && x.end, show: v => v.kind === 'loan' }, { k: 'first', label: 'تاريخ أول قسط دفعته (من بداية القرض)', type: 'date', value: x && x.first, show: v => v.kind === 'loan' }, { k: 'principal', label: 'أصل التمويل (اختياري)', type: 'money', zero: true, value: x && x.principal, show: v => v.kind === 'loan', more: true },
      { k: 'note', label: 'ملاحظة (البنك، رقم البطاقة آخر 4 أرقام)', value: x && x.note, more: true }],
    onSave: (v, op) => {
      if (v.monthly && v.monthly > v.open && !x) stop('الدفعة الشهرية أكبر من الدين');
      return act(S.s, d => {
        d.debts = d.debts || [];
        if (x) { const y = d.debts.find(z => z.id === x.id); Object.assign(y, { name: v.name, kind: v.kind, open: v.open, openDate: v.openDate, monthly: v.monthly || 0, day: +v.day || 1, from: v.from, src: v.src, end: v.end || '', first: v.first || '', principal: v.principal || 0, note: v.note || '' }); }
        else { if (d.debts.some(z => z.id === op)) return false; d.debts.push({ id: op, name: v.name, kind: v.kind, open: v.open, openDate: v.openDate, monthly: v.monthly || 0, day: +v.day || 1, from: v.from, src: v.src, end: v.end || '', first: v.first || '', principal: v.principal || 0, note: v.note || '' }); }
      }, `${x ? 'عدّل' : 'سجّل'} دين ${v.name} ${fm(v.open)}`);
    },
    onDelete: x ? () => { const lf = debtLeft(sd(), x); if (lf > 0) return pick('تسكير ' + x.name, [['سجّل تسوية وسكّره', `باقي ${fm(lf)} د.ب. التسوية تصفّر الباقي (خصم أو إعفاء من الجهة) والسجل يبقى`, () => act(S.s, d => { const y = d.debts.find(z => z.id === x.id), l2 = debtLeft(d, y); if (l2 > 0) addTx(d, { id: 'dset' + Date.now(), type: 'adj', from: 'ext', to: 'debt:' + y.id, amount: l2, name: 'تسوية تسكير: ' + y.name, debtId: y.id }); y.closed = true; }, 'سكّر دين ' + x.name + ' بتسوية ' + fm(lf))], ['رجوع', 'سجّل السداد الأخير أول', () => { }]]); return act(S.s, d => { const y = d.debts.find(z => z.id === x.id); if (okTx(d).some(t => t.to === 'debt:' + x.id || t.from === 'debt:' + x.id)) y.closed = true; else y.deleted = true; }, 'سكّر دين ' + x.name); } : null,
    delLabel: 'تسكير الدين (السجل يبقى)'
  });
}
Object.assign(DO, {
  debtAdd: () => debtForm(), debtEdit: x => debtForm((sd().debts || []).find(y => y.id === x.id)),
  debtPay: x => {
    const db = (sd().debts || []).find(y => y.id === x.id), left = debtLeft(sd(), db);
    form({
      title: 'سداد: ' + db.name, note: `الباقي ${fm(left)} د.ب`,
      fields: [{ k: 'amount', label: 'المبلغ', type: 'money', req: true, value: Math.min(db.monthly || left, left) || '' },
        { k: 'src', label: 'من وين', type: 'seg', opts: srcOpts(true).concat([['gift', 'مبلغ من برا (بونص، هدية)']]), value: db.src || 'house' },
        { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'files', label: 'صورة الإيصال', type: 'photos', more: true }, { k: 'note', label: 'ملاحظة', more: true }],
      onSave: async (v, op, warned) => {
        if (v.amount > left && !warned) return { warn: `المبلغ أكبر من الباقي (${fm(left)}). متأكد؟` };
        if (v.src === 'house' && !warned) { const p = picture(sd(), workPer(sd())); if (v.amount > p.avail) return { warn: `المتاح في البيت ${fm(p.avail)} أقل من المبلغ. متأكد؟` }; }
        const files = await upPhotos(v.files);
        // a payment for this month's plan is linked to it, so the plan line shows as paid and is not counted twice
        const key = `db:${db.id}:${perOf(sd(), v.date) < workPer(sd()) ? workPer(sd()) : perOf(sd(), v.date)}`;
        return act(S.s, d => { if ((d.tx || []).some(t => t.id === op)) return false; const cur = (d.debts || []).find(y => y.id === db.id); if (!cur || cur.closed || cur.deleted) stop('هالدين تسكّر من جهاز ثاني. ما سجلت شي.'); const fresh = debtLeft(d, cur); if (fresh < left && v.amount > fresh) stop(`انسجل سداد من جهاز ثاني قبل شوي. الباقي الحين ${fm(fresh)}. ما سجلت شي، افتح السداد مرة ثانية.`); const plan = dues(d, key.split(':')[2]).find(y => y.key === key); const o = { id: op, type: 'pay', from: v.src, to: 'debt:' + db.id, debtId: db.id, amount: v.amount, date: v.date, name: 'سداد ' + db.name, note: v.note, inv: files }; if (plan && plan.left > 0) { o.dueKey = key; o.per = plan.per; } if (v.src === ROLE) o.paidBy = ROLE; addTx(d, o); }, `سدّد ${db.name} ${fm(v.amount)} من ${acctName(v.src)}`);
      }
    });
  },
  debtCharge: x => {
    const db = (sd().debts || []).find(y => y.id === x.id);
    form({ title: 'صرفت بالكارت: ' + db.name, note: 'المبلغ يزيد على الدين، ومحفظة البيت ما تتغير.', fields: [{ k: 'name', label: 'على شنو', req: true }, { k: 'amount', label: 'المبلغ', type: 'money', req: true }, { k: 'date', label: 'التاريخ', type: 'date', value: today(), req: true }, { k: 'note', label: 'ملاحظة', more: true }],
      onSave: (v, op) => act(S.s, d => { if ((d.tx || []).some(t => t.id === op)) return false; addTx(d, { id: op, type: 'exp', from: 'debt:' + db.id, to: 'ext', debtId: db.id, amount: v.amount, date: v.date, name: v.name, note: v.note }); }, `صرف بالكارت ${db.name}: ${v.name} ${fm(v.amount)}`) });
  },
  debtSync: x => {
    const db = (sd().debts || []).find(y => y.id === x.id), left = debtLeft(sd(), db);
    form({ title: 'طابق مع كشف البنك', note: `الباقي في التطبيق ${fm(left)} د.ب. اكتب الرقم اللي في الكشف، والفرق (فوائد أو رسوم أو مشتريات ناقصة) ينسجل تصحيح.`, fields: [{ k: 'amount', label: 'الرصيد في الكشف', type: 'money', req: true }, { k: 'date', label: 'تاريخ الكشف', type: 'date', value: today(), req: true }, { k: 'note', label: 'شنو الفرق', value: 'فوائد ورسوم' }],
      onSave: (v, op) => { const diff = v.amount - left; if (!diff) stop('ما في فرق'); return act(S.s, d => { if ((d.tx || []).some(t => t.id === op)) return false; addTx(d, diff > 0 ? { id: op, type: 'exp', from: 'debt:' + db.id, to: 'ext', debtId: db.id, amount: diff, date: v.date, name: 'فرق الكشف: ' + (v.note || ''), adj: true } : { id: op, type: 'adj', from: 'ext', to: 'debt:' + db.id, debtId: db.id, amount: -diff, date: v.date, name: 'فرق الكشف: ' + (v.note || ''), adj: true }); }, `طابق ${db.name} مع الكشف: ${fm(v.amount)}`); } });
  },
  debtLog: x => {
    const d = sd(), db = (d.debts || []).find(y => y.id === x.id), I = debtInfo(d, db);
    pick('سجل ' + db.name, I.tx.map(t => [`${t.to === 'debt:' + db.id ? '−' : '+'} ${money(t.amount)}`, `${dmy(t.date)} · ${esc(t.to === 'debt:' + db.id ? 'سداد من ' + acctName(t.from) : t.name || 'صرف')}`, () => txOpenForm(t.id)]),
      `${kv('الرصيد الافتتاحي', money(db.open) + ` <span class="mut small">${dmy(db.openDate)}</span>`)}${kv('انسدد', money(I.paid))}${I.charges ? kv('مشتريات جديدة وفروقات', money(I.charges)) : ''}${kv('الباقي', money(I.left))}`);
  },
});
