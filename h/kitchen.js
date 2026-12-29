'use strict';
/* Home Needs: the house staff page. English only. It opens ONLY the kitchen document (its own repository and key):
   no money, no prices, no family data. Requests are lines in K.req; the family's purchases update them. */
const $ = s => document.querySelector(s);
let CFG, KEYS, ME, store, K, KK;
const V = { tab: 'list', sec: 'veg', q: '', hsec: 'veg' };
const UEN = { kg: 'kg', pcs: 'pcs', tray: 'tray', pack: 'pack', bunch: 'bunch', bag: 'bag', box: 'box', roll: 'roll' };
const ue = u => UEN[u] || u || '';
const r3 = n => Math.round(n * 1000) / 1000;
const SEC_EN = Object.fromEntries(SECTIONS.map(s => [s[0], s[2]]));
// ---------- draft: saved on this phone on every change, with one operation id so a send can never be stored twice
const DK = 'hm-kdraft';
let D = load();
function load() { try { const d = JSON.parse(localStorage.getItem(DK) || 'null'); if (d && d.op && d.lines) return d; } catch (e) { } return { op: uid(), lines: {}, notes: {} }; }
const saveD = () => localStorage.setItem(DK, JSON.stringify(D));
const dkey = (item, unit) => item + '|' + unit;
const draftN = () => Object.keys(D.lines).length;

async function boot() {
  CFG = await (await fetch('../config.json', { cache: 'no-store' })).json();
  KEYS = await (await fetch('../keys.json', { cache: 'no-store' })).json();
  localStorage.removeItem('hm-pw-c'); // V1 kept the password on the phone: removed
  try { const p = await DEV.load('c', KEYS.epoch); if (p) return await start(p); } catch (e) { if (e && e.net) { document.body.innerHTML = '<div class="login" dir="ltr"><h1 style="text-align:center">No connection</h1><button class="btn w" onclick="location.reload()">Try again</button></div>'; return; } await DEV.forget('c'); }
  showLogin();
}
function showLogin(err) {
  document.body.innerHTML = `<div class="login" dir="ltr"><div class="logo"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.4 11.2a1 1 0 0 1-1 .8H7.4a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg></div>
  <h1 style="text-align:center">Home Needs</h1><div class="fld"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password"></div>
  <label class="row" style="border:0"><input type="checkbox" id="rem" checked><span>Remember this phone</span></label>
  ${err ? `<div class="chip red" style="align-self:center">${esc(err)}</div>` : ''}<button class="btn w" id="go">Open</button></div>`;
  const go = async () => { $('#go').disabled = true; try { const p = await unlock(CFG, KEYS, 'c', $('#pw').value); if ($('#rem').checked) { try { await DEV.save('c', p, KEYS.epoch); } catch (e) { } } await start(p); } catch (e) { showLogin(e && e.badpw ? 'Wrong password' : 'Could not open: ' + ((e && (e.message || e.status)) || 'no connection') + '. Try again.'); } };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); };
}
async function start(p) {
  ME = p; store = makeKitchenStore(CFG, ME.token); KK = await CRYPTO.rawKey(ME.kitchen);
  K = new Doc(store, 'kitchen.json', KK, () => ({ v: 2, catalog: kitchenSeed().catalog, lists: { veg: {}, meat: {}, monthly: {}, other: {} }, req: {}, hist: [], applied: {}, reports: [], sends: {} }));
  document.body.innerHTML = '<div class="wrap" dir="ltr" id="app"><div class="empty">Loading…</div></div>';
  try { await K.load(); } catch (e) { if (e && e.nocache) { document.body.innerHTML = '<div class="login" dir="ltr"><h1 style="text-align:center">No connection</h1><div class="mut" style="text-align:center">Check the internet and try again.</div><button class="btn w" onclick="location.reload()">Try again</button></div>'; return; } throw e; }
  try { if (needMig4(K.data)) await K.update(k => migrateAll4(k)); if (!K.data.v || K.data.v < 2) await K.update(k => migrateKitchenV2(k)); } catch (e) { }
  K.on(() => { if (!document.querySelector('.ov')) { V.keep = true; render(); } });
  wire(); render();
  setInterval(() => { if (!document.hidden) K.load().catch(() => { }); }, 60000);
}
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2800); }
const kd = () => K.data;
const cat = id => (kd().catalog || []).find(c => c.id === id);
const nameOf = c => c ? c.en : '';
const unitsFor = c => { const u = c.unit || 'pcs'; return [...new Set([u, u === 'kg' ? 'pcs' : 'kg'])]; };
const sectionOf = c => c.sec || secOf(c);

// ---------- views
function render() {
  const app = $('#app'); if (!app) return; const sy = window.scrollY;
  const pend = Object.values(kd().req || {}).filter(r => r.by === 'staff').length;
  let h = `<div class="hdr"><div class="t"><h1>Home Needs</h1><div class="sub">Order what the house needs</div></div><button class="iconbtn" data-a="out" aria-label="Log out"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H5v16h4"/><path d="M14 8l4 4-4 4M18 12H8"/></svg></button></div>
  <div class="seg">${[['list', 'Shopping List' + (draftN() ? ` (${draftN()})` : '')], ['mine', 'My Requests' + (pend ? ` (${pend})` : '')], ['hist', 'History'], ['rep', 'Report a Problem']].map(([k, l]) => `<button data-t="${k}" class="${V.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  h += ({ list: vList, mine: vMine, hist: vHist, rep: vRep })[V.tab]();
  app.innerHTML = h; window.scrollTo(0, V.keep ? sy : 0); V.keep = false; loadImgs();
  const s = $('#q'); if (s) { s.value = V.q; s.oninput = () => { V.q = s.value; filterList(); }; filterList(); }
  const hs = $('#hs'); if (hs) wireSearch(hs, $('#hsum'), (n, q, p, us) => `Bought ${n} times · total ${+q.toFixed(3)} ${esc(us.map(ue).join(' / '))}`);
}
function itemRow(c) {
  const us = unitsFor(c), u = (D.units || {})[c.id] || us[0], k = dkey(c.id, u), q = D.lines[k] ? D.lines[k].qty : 0;
  return `<div class="row" data-item data-s="${esc((c.en + ' ' + (c.ar || '')).toLowerCase())}" style="gap:8px">
    ${c.photo ? `<img data-fid="${esc(c.photo)}" alt="" style="width:42px;height:42px;border-radius:10px;object-fit:cover">` : ''}
    <div class="f"><b>${esc(c.en)}</b>${(() => { const R = Object.values(kd().req || {}).filter(r => r.item === c.id); return R.length ? `<div class="small" style="color:var(--acc)">Already requested ${R.map(r => `${r3(r.qty - (r.bought || 0))} ${ue(r.unit)}`).join(' + ')}. Add more?</div>` : ''; })()}${us.length > 1 ? `<div style="display:flex;gap:4px;margin-top:4px">${us.map(x => `<button class="chip ${x === u ? 'acc' : 'gray'}" style="border:0" data-a="unit" data-id="${c.id}" data-u="${x}">${ue(x)}</button>`).join('')}</div>` : `<div class="mut small">${ue(u)}</div>`}</div>
    <button class="btn sm ghost" data-a="minus" data-id="${c.id}" aria-label="Less ${esc(c.en)}" style="min-width:40px">−</button>
    <input class="inp num" inputmode="decimal" data-qty="${c.id}" value="${q || ''}" placeholder="0" aria-label="Quantity of ${esc(c.en)}" style="width:62px;text-align:center;padding:8px 4px">
    <button class="btn sm" data-a="plus" data-id="${c.id}" aria-label="More ${esc(c.en)}" style="min-width:40px">+</button></div>`;
}
function vList() {
  const C = (kd().catalog || []).filter(c => !c.hidden), sec = V.sec;
  let h = `<div class="seg">${SECTIONS.map(([k, , en]) => `<button data-sec="${k}" class="${sec === k ? 'on' : ''}">${en}</button>`).join('')}</div>`;
  h += `<input class="inp" id="q" type="search" placeholder="Search all items" aria-label="Search items">`;
  const counts = {}; for (const e of kd().hist || []) if (e.id && e.sec === sec) counts[e.id] = (counts[e.id] || 0) + 1;
  const mine = C.filter(c => sectionOf(c) === sec), top = mine.filter(c => counts[c.id]).sort((a, b) => counts[b.id] - counts[a.id]).slice(0, 6);
  if (top.length) h += `<div class="sec" data-grp>Most requested</div><div class="card" data-grp>${top.map(itemRow).join('')}</div>`;
  h += `<div class="sec" data-grp>${SEC_EN[sec]}</div><div class="card" id="secl">${mine.filter(c => !top.includes(c)).sort((a, b) => a.en.localeCompare(b.en)).map(itemRow).join('') || '<div class="empty">No items yet. Add one below.</div>'}</div>`;
  h += `<div class="card" id="allres" hidden></div>`;
  h += `<button class="btn ghost w" data-a="new">+ Add an item that is not in the list</button>`;
  if (draftN()) h += `<div class="card dark" style="position:sticky;bottom:calc(env(safe-area-inset-bottom) + 10px);display:flex;align-items:center;gap:10px"><div style="flex:1"><b>${draftN()} items ready</b><div class="small">Saved on this phone</div></div><button class="btn" data-a="review">Review & Send</button></div>`;
  return h;
}
function filterList() {
  const q = V.q.trim().toLowerCase(), box = $('#allres'); if (!box) return;
  document.querySelectorAll('[data-grp],#secl').forEach(e => e.hidden = !!q);
  if (!q) { box.hidden = true; return; }
  const C = (kd().catalog || []).filter(c => !c.hidden && (c.en + ' ' + (c.ar || '')).toLowerCase().includes(q));
  box.hidden = false; box.innerHTML = C.length ? C.map(c => itemRow(c).replace('<b>', `<b>`).replace('</b>', `</b> <span class="mut small">${SEC_EN[sectionOf(c)] || ''}</span>`)).join('') : `<div class="empty">Not found. <button class="btn sm" data-a="new">Add "${esc(V.q)}"</button></div>`;
  loadImgs();
}
const ST = { pending: ['Waiting', 'gray'], partial: ['Partly bought', 'acc'] };
const lastSent = () => { const v = Object.values(kd().sends || {}); return v.length ? new Date(Math.max(...v)).toLocaleString('en-GB', { timeZone: 'Asia/Bahrain', dateStyle: 'medium', timeStyle: 'short' }) : ''; };
function vMine() {
  const R = Object.values(kd().req || {}).sort((a, b) => b.at - a.at), ls = lastSent();
  let h = ls ? `<div class="mut small" style="margin:4px 2px">Last sent: ${ls}</div>` : '';
  for (const [s, , en] of SECTIONS) {
    const L = R.filter(r => r.sec === s); if (!L.length) continue;
    h += `<div class="sec">${en}</div><div class="card">${L.map(r => `<div class="row"><div class="f"><b>${esc(r.en)}</b> ${r.qty} ${ue(r.unit)} <span class="chip ${ST[r.st || 'pending'][1]}">${ST[r.st || 'pending'][0]}</span>${r.st === 'partial' ? `<div class="small" style="color:var(--acc)">Bought ${r.bought} of ${r.qty}. Still needed: ${r3(r.qty - r.bought)} ${ue(r.unit)}</div>` : ''}<div class="mut small">${new Date(r.at).toLocaleString('en-GB', { timeZone: 'Asia/Bahrain', dateStyle: 'medium', timeStyle: 'short' })}${r.by !== 'staff' ? ' · added by family' : ''}${r.note ? ' · ' + esc(r.note) : ''}</div></div>${r.by === 'staff' ? `<button class="btn sm ghost" data-a="edit" data-line="${r.id}">Edit</button>` : ''}</div>`).join('')}</div>`;
  }
  return R.length ? h : h + '<div class="card empty">No open requests. Make a list in Shopping List.</div>';
}
const HST = { bought: ['Purchased', '#EEF6F2'], partial: ['Partially Purchased', '#EEF6F2'], no: ['Not Purchased', '#FBEDEA'], cancel: ['Cancelled', '#F2F1EE'], reopened: ['Reopened', '#F2F1EE'], returned: ['Returned', '#F2F1EE'] };
function vHist() {
  const H = (kd().hist || []).filter(e => e.sec === V.hsec);
  let h = `<div class="seg">${SECTIONS.map(([k, , en]) => `<button data-hsec="${k}" class="${V.hsec === k ? 'on' : ''}">${en}</button>`).join('')}</div><input class="inp" id="hs" type="search" placeholder="Search, e.g. tomato" aria-label="Search history"><div id="hsum" class="mut" style="padding:4px 2px"></div><div class="card">`;
  h += H.length ? H.slice(0, 400).map(e => { const s = HST[e.st] || [e.st, '#fff']; return `<div class="row" data-hrow data-s="${esc(((e.en || '') + ' ' + (e.ar || '')).toLowerCase())}" data-st="${e.st === 'partial' ? 'bought' : e.st}" data-q="${+e.qty || 0}" data-u="${esc(e.unit)}" style="background:${s[1]};border-radius:10px;padding:9px 10px;margin:3px 0"><div class="f"><b>${esc(e.en || e.ar)}</b> ${e.qty} ${ue(e.unit)}<div class="mut small">${s[0]} · ${new Date(e.t).toLocaleString('en-GB', { timeZone: 'Asia/Bahrain', dateStyle: 'medium', timeStyle: 'short' })}</div></div></div>`; }).join('') : '<div class="empty">Nothing here yet</div>';
  return h + '</div>';
}
function vRep() {
  const M = (kd().reports || []).slice().sort((a, b) => b.t - a.t);
  let h = `<div class="card" style="display:flex;flex-direction:column;gap:10px"><b>Something broken in the house?</b><div class="mut small">The family will see it. No costs are shown here.</div>
    <div class="fld"><label for="rd">What is the problem? *</label><textarea id="rd" placeholder="e.g. Kitchen sink is leaking"></textarea></div>
    <div class="fld"><label for="rw">Where?</label><input id="rw" class="inp" placeholder="e.g. Kitchen"></div>
    <div class="fld"><label for="rp">Photo</label><input id="rp" type="file" accept="image/*"></div>
    <button class="btn w" data-a="report">Send to family</button></div>`;
  if (M.length) h += `<div class="sec">My reports</div><div class="card">${M.map(r => `<div class="row"><div class="f"><b>${esc(r.desc)}</b><div class="mut small">${esc(r.where || '')} · ${new Date(r.t).toLocaleString('en-GB', { timeZone: 'Asia/Bahrain', dateStyle: 'medium', timeStyle: 'short' })}</div></div><span class="chip ${r.st === 'new' ? 'gray' : ''}">${r.st === 'new' ? 'Sent' : 'Seen by family'}</span></div>`).join('')}</div>`;
  return h;
}

// ---------- sheets
function sheet(html) { const ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = `<div class="sheet" dir="ltr"><div class="grab"></div>${html}</div>`; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) { ov.remove(); render(); } }); return ov; }
function reviewSheet() {
  const L = Object.entries(D.lines);
  const ov = sheet(`<h2>Review your list</h2><div class="mut small">Check the quantities, then send.</div>
    ${SECTIONS.map(([s, , en]) => { const x = L.filter(([, l]) => l.sec === s); return x.length ? `<div class="sec">${en}</div><div class="card">${x.map(([k, l]) => `<div class="row"><div class="f"><b>${esc(l.en)}</b> ${l.qty} ${ue(l.unit)}<input class="inp" data-note="${esc(k)}" value="${esc(l.note || '')}" placeholder="Note (optional)" style="margin-top:6px"></div><button class="btn sm red" data-rm="${esc(k)}">Remove</button></div>`).join('')}</div>` : ''; }).join('')}
    <div id="serr"></div><div class="btns"><button class="btn" id="send">Send to family</button><button class="btn ghost" data-x>Back</button></div>`);
  ov.addEventListener('input', e => { const k = e.target.dataset.note; if (k && D.lines[k]) { D.lines[k].note = e.target.value; saveD(); } });
  ov.addEventListener('click', e => { const k = e.target.dataset.rm; if (k) { delete D.lines[k]; saveD(); ov.remove(); draftN() ? reviewSheet() : render(); } });
  ov.querySelector('#send').onclick = async () => {
    const b = ov.querySelector('#send'); b.disabled = true; b.textContent = 'Sending…';
    try { await send(); ov.remove(); toast('Sent. You can follow it in My Requests.'); V.tab = 'mine'; render(); }
    catch (e) { b.disabled = false; b.textContent = 'Send again'; ov.querySelector('#serr').innerHTML = `<div class="alert red"><div>${esc((e && e.msg) || 'Not sent. Check the internet and press Send again. Your list is still saved.')}</div></div>`; }
  };
}
// one send = one operation id. Same item and unit as an open request → quantities are added; another unit → its own line.
async function send() {
  const op = D.op, lines = JSON.parse(JSON.stringify(D.lines)), now = Date.now();
  await K.update(k => {
    k.sends = k.sends || {}; if (k.sends[op]) return false; // already stored (double tap, reload, second phone)
    k.req = k.req || {}; let n = 0;
    for (const l of Object.values(lines)) {
      const nm = x => String(x || '').trim().toLowerCase();
      const same = Object.values(k.req).find(r => r.by === 'staff' && r.unit === l.unit && !(r.bought > 0) && (l.item ? r.item === l.item : (!r.item && r.sec === l.sec && nm(r.en) === nm(l.en))));
      if (same) { same.qty = r3(same.qty + l.qty); if (l.note) same.note = [same.note, l.note].filter(Boolean).join(' · '); same.at = now; continue; }
      const id = op + '_' + (n++);
      k.req[id] = { id, item: l.item || '', sec: l.sec, en: l.en, ar: l.ar || trEN(l.en) || '', qty: l.qty, unit: l.unit, note: l.note || '', photo: l.photo || '', by: 'staff', at: now, bought: 0, st: 'pending' };
    }
    k.sends[op] = now; const ks = Object.keys(k.sends); if (ks.length > 300) for (const x of ks.sort((a, b) => k.sends[a] - k.sends[b]).slice(0, ks.length - 300)) delete k.sends[x];
  });
  D = { op: uid(), lines: {}, units: D.units || {} }; saveD();
}
function editSheet(id) {
  const r = kd().req[id]; if (!r) return;
  const min = r.bought || 0;
  const ov = sheet(`<h2>${esc(r.en)}</h2>${min ? `<div class="mut">${min} ${ue(r.unit)} already bought.</div>` : ''}<div class="fld"><label for="eq">Quantity (${ue(r.unit)})</label><input id="eq" class="inp" inputmode="decimal" value="${r.qty}"></div><div class="fld"><label for="en">Note</label><input id="en" class="inp" value="${esc(r.note || '')}"></div><div id="eerr"></div>
    <div class="btns"><button class="btn" id="esave">Save</button><button class="btn ghost" data-x>Back</button></div><button class="btn red w" id="ecan">${min ? 'Cancel the rest' : 'Cancel this request'}</button>`);
  ov.querySelector('#esave').onclick = async () => {
    const p = parseQty(ov.querySelector('#eq').value); if (!p.ok || p.q <= min) { ov.querySelector('#eerr').innerHTML = `<div class="alert red"><div>Enter a number${min ? ' bigger than ' + min : ''}.</div></div>`; return; }
    try { await K.update(k => { const x = k.req[id]; if (!x) throw { msg: 'This request was already closed.' }; x.qty = p.q; x.note = ov.querySelector('#en').value.trim(); }); ov.remove(); render(); } catch (e) { ov.querySelector('#eerr').innerHTML = `<div class="alert red"><div>${esc((e && e.msg) || 'Not saved. Try again.')}</div></div>`; }
  };
  ov.querySelector('#ecan').onclick = async e => {
    const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Tap again'; return; }
    try { await K.update(k => { const x = k.req[id]; if (!x) return false; k.hist.unshift({ t: Date.now(), line: x.id, sec: x.sec, id: x.item, en: x.en, ar: x.ar, qty: r3(x.qty - (x.bought || 0)), unit: x.unit, st: 'cancel', by: 'staff' }); delete k.req[id]; }); ov.remove(); render(); } catch (err) { toast('Not saved. Try again.'); }
  };
}
function newSheet() {
  const ov = sheet(`<h2>Add an item</h2><div class="fld"><label for="nn">Name (English) *</label><input id="nn" class="inp" value="${esc(V.q)}"></div>
    <div class="fld"><label>Section</label><div class="seg" id="ns">${SECTIONS.map(([k, , en]) => `<button data-v="${k}" class="${k === V.sec ? 'on' : ''}">${en}</button>`).join('')}</div></div>
    <div class="fld"><label>Unit</label><div class="seg" id="nu">${['pcs', 'kg', 'pack'].map(u => `<button data-v="${u}" class="${u === 'pcs' ? 'on' : ''}">${ue(u)}</button>`).join('')}</div></div>
    <div class="fld"><label for="nq">Quantity *</label><input id="nq" class="inp" inputmode="decimal" value="1"></div>
    <div class="fld"><label for="np">Photo (optional)</label><input id="np" type="file" accept="image/*"></div>
    <label class="row" style="border:0"><input type="checkbox" id="nk" checked><span>Keep it in the list for next time</span></label><div id="nerr"></div>
    <div class="btns"><button class="btn" id="nadd">Add to my list</button><button class="btn ghost" data-x>Back</button></div>`);
  ov.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (b) { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } });
  ov.querySelector('#nadd').onclick = async () => {
    const name = ov.querySelector('#nn').value.trim(), q = parseQty(ov.querySelector('#nq').value), sec = ov.querySelector('#ns .on').dataset.v, unit = ov.querySelector('#nu .on').dataset.v;
    if (!name || !q.ok) { ov.querySelector('#nerr').innerHTML = '<div class="alert red"><div>Write the name and a quantity.</div></div>'; return; }
    const b = ov.querySelector('#nadd'); b.disabled = true;
    try {
      const f = ov.querySelector('#np').files[0], photo = f ? await putFile(store, KK, f) : '';
      let item = ((kd().catalog || []).find(c => c.en.toLowerCase() === name.toLowerCase()) || {}).id;
      if (!item && ov.querySelector('#nk').checked) { item = 'S' + uid(); const c = { id: item, en: name, ar: trEN(name) || '', unit, sec, list: sec === 'monthly' ? 'monthly' : 'weekly', group: sec === 'meat' ? 'protein' : 'veg', photo, by: 'staff' }; await K.update(k => { if (k.catalog.some(x => x.id === item)) return false; k.catalog.push(c); }); }
      const key = dkey(item || 'N:' + sec + ':' + name.toLowerCase(), unit), had = D.lines[key];
      D.lines[key] = { item: item || '', sec, en: name, ar: trEN(name) || '', unit, qty: r3((had ? had.qty : 0) + q.q), photo: photo || (had && had.photo) || '' }; saveD(); ov.remove(); V.q = ''; render();
    } catch (e) { b.disabled = false; ov.querySelector('#nerr').innerHTML = '<div class="alert red"><div>Not saved. Try again.</div></div>'; }
  };
}
function setQty(id, q) {
  const c = cat(id); if (!c) return; const u = (D.units || {})[id] || unitsFor(c)[0], k = dkey(id, u);
  if (!(q > 0)) delete D.lines[k]; else D.lines[k] = { item: id, sec: sectionOf(c), en: c.en, ar: c.ar || '', unit: u, qty: r3(q), note: (D.lines[k] || {}).note || '' };
  saveD();
}
function wire() {
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-t],[data-sec],[data-hsec],[data-a]'); if (!t || t.closest('.ov')) return;
    if (t.dataset.t) { V.tab = t.dataset.t; return render(); }
    if (t.dataset.sec) { V.sec = t.dataset.sec; V.keep = true; return render(); }
    if (t.dataset.hsec) { V.hsec = t.dataset.hsec; V.keep = true; return render(); }
    const a = t.dataset.a, id = t.dataset.id;
    if (a === 'plus' || a === 'minus') { const c = cat(id), u = (D.units || {})[id] || unitsFor(c)[0], k = dkey(id, u), cur = D.lines[k] ? D.lines[k].qty : 0, step = u === 'kg' ? 0.5 : 1; setQty(id, Math.max(0, cur + (a === 'plus' ? step : -step))); V.keep = true; return V.q ? (filterList(), refreshBar()) : render(); }
    if (a === 'unit') { D.units = D.units || {}; D.units[id] = t.dataset.u; saveD(); V.keep = true; return V.q ? filterList() : render(); }
    if (a === 'new') return newSheet();
    if (a === 'review') return reviewSheet();
    if (a === 'edit') return editSheet(t.dataset.line);
    if (a === 'out') { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Log out?'; return; } await DEV.forget('c'); location.reload(); }
    if (a === 'report') {
      const desc = $('#rd').value.trim(); if (!desc) return toast('Write the problem first');
      t.disabled = true; const op = t.dataset.op || (t.dataset.op = uid());
      try { const f = $('#rp').files[0], photo = f ? await putFile(store, KK, f) : ''; await K.update(k => { k.reports = k.reports || []; if (k.reports.some(r => r.id === op)) return false; k.reports.push({ id: op, desc, where: $('#rw').value.trim(), photo, t: Date.now(), st: 'new' }); }); toast('Sent to the family'); render(); }
      catch (err) { t.disabled = false; toast('Not sent. Press again.'); }
    }
  });
  document.addEventListener('change', e => { const id = e.target.dataset.qty; if (!id) return; const p = parseQty(e.target.value); if (e.target.value.trim() && !p.ok) { toast('Write a number, e.g. 2 or 1.5'); e.target.value = ''; setQty(id, 0); } else setQty(id, p.ok ? p.q : 0); V.keep = true; V.q ? refreshBar() : render(); });
}
function refreshBar() { /* search results stay in place; the counter on the tab updates on next render */ const b = document.querySelector('[data-t="list"]'); if (b) b.textContent = 'Shopping List' + (draftN() ? ` (${draftN()})` : ''); }
const imgs = {};
function loadImgs() { for (const el of document.querySelectorAll('img[data-fid]')) { const f = el.dataset.fid; if (el.src) continue; if (!imgs[f]) imgs[f] = getFileURL(store, KK, f).catch(() => null); imgs[f].then(u => { if (u) el.src = u; }); } }
boot();
