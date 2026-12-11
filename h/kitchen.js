'use strict';
/* Kitchen list for the house staff. English only. Sees the kitchen lists and nothing else. */
const $ = s => document.querySelector(s);
let CFG, KEYS, ME, store, K, tab = 'veg';
async function boot() {
  CFG = await (await fetch('../config.json', { cache: 'no-store' })).json();
  KEYS = await (await fetch('../keys.json', { cache: 'no-store' })).json();
  const saved = localStorage.getItem('hm-pw-c');
  if (saved) { try { return await login(saved); } catch (e) { localStorage.removeItem('hm-pw-c'); } }
  showLogin();
}
function showLogin(err) {
  document.body.innerHTML = `<div class="login" dir="ltr"><div class="logo"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.4 11.2a1 1 0 0 1-1 .8H7.4a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg></div>
  <h1 style="text-align:center">Home Needs</h1><div class="fld"><label for="pw">Password</label><input id="pw" type="password"></div>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}<button class="btn w" id="go">Open</button></div>`;
  const go = async () => { try { await login($('#pw').value); } catch (e) { showLogin(e && e.badpw ? 'Wrong password' : 'Could not open: ' + esc((e && (e.message || e.status)) || 'no connection') + '. Try again.'); } };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); };
}
async function login(pw) {
  ME = await unlock(CFG, KEYS, 'c', pw); localStorage.setItem('hm-pw-c', pw);
  store = makeStore(CFG, ME.token);
  KK = await CRYPTO.rawKey(ME.kitchen);
  K = new Doc(store, 'kitchen.json', KK, kitchenSeed);
  await K.load(); try { if (needMig4(K.data)) await K.update(migrateAll4); } catch (e) { } render();
  setInterval(() => { if (document.visibilityState === 'visible' && !draftDirty()) K.load().then(() => { for (const k in drafts) delete drafts[k]; render(); }); }, 60000);
}
const UEN = { kg: 'Kilo', pcs: 'Pieces', tray: 'Tray', pack: 'Pack', bunch: 'Bunch', bag: 'Bag', box: 'Box', roll: 'Roll' };
const ue = u => UEN[u] || u || '';
const listOf = t => t;
const drafts = {};
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2800); }
function draftDirty() { return Object.values(drafts).some(d => d.dirty); }
function cur() {
  const L = tab;
  if (!drafts[L]) drafts[L] = { req: {}, comment: '', dirty: false }; // each send is a fresh order
  return drafts[L];
}
const unitsFor = c => secOf(c) === 'monthly' ? [c.unit] : [c.unit || 'pcs', (c.unit === 'kg' ? 'pcs' : 'kg')];
const imgs = {};
async function loadImgs() {
  for (const el of document.querySelectorAll('img[data-fid]')) {
    const f = el.dataset.fid; if (el.src) continue;
    if (!imgs[f]) imgs[f] = getFileURL(store, KK, f).catch(() => null);
    imgs[f].then(u => { if (u) el.src = u; });
  }
}
let KK;
let hsec = null;
function renderHist() {
  let h = `<div class="hdr"><div class="t"><h1>Home Needs</h1><div class="sub">History: what was bought and when</div></div></div>${tabsHTML()}`;
  h += `<div class="seg">${SECTIONS.map(([k, , en]) => `<button data-hsec="${k}" class="${hsec === k ? 'on' : ''}">${en}</button>`).join('')}</div>`;
  if (!hsec) h += '<div class="card empty">Choose Fruits & Vegetables, Meat, Chicken & Fish, or Monthly</div>';
  else h += `<input class="inp" id="hs" type="search" placeholder="Search, e.g. tomato" aria-label="Search history"><div id="hsum" class="mut" style="padding:4px 2px"></div><div class="card">${histHTML(hsec)}</div>`;
  document.body.innerHTML = `<div class="wrap" dir="ltr" style="padding-bottom:30px">${h}</div>`;
  if (hsec) wireSearch($('#hs'), $('#hsum'), (n, q, p, us) => `Bought ${n} times · total ${+q.toFixed(3)} ${esc(us.map(ue).join(' / '))}`);
}
const tabsHTML = () => `<div class="seg">${SECTIONS.map(([k, , en]) => { const st = K.data.lists[k].state; return `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${en}${st === 'done' ? ' ✓' : st === 'sent' ? ' •' : ''}${drafts[k] && drafts[k].dirty ? ' *' : ''}</button>`; }).join('')}<button data-tab="hist" class="${tab === 'hist' ? 'on' : ''}">History</button></div>`;
function render() {
  if (tab === 'hist') return renderHist();
  const Ln = tab, L = K.data.lists[Ln], d = cur(), sent = L.state === 'sent';
  const items = K.data.catalog.filter(c => secOf(c) === tab && !c.hide);
  const secName = SECTIONS.find(x => x[0] === tab)[2];
  const when = t => t ? new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  let h = `<div class="hdr"><div class="t"><h1>Home Needs</h1><div class="sub">${tab === 'monthly' ? 'Monthly: cleaning, pantry and home items' : 'Weekly: fill it every Thursday'}</div></div></div>
  ${tabsHTML()}`;
  if (L.state === 'done' && !d.dirty) h += `<div class="alert pri"><div style="flex:1"><b>Completed ✓</b><div class="mut">${esc(secName)} shopping is finished${L.doneAt ? ' · ' + when(L.doneAt) : ''}. You can start the next list any time.</div></div></div>`;
  if (sent) h += `<div class="alert pri"><div style="flex:1"><b>Last sent ${when(L.at)}</b><div class="mut">${Object.keys(L.req).length} things pending. See them in History. You can send more any time.</div></div></div>`;
  for (const [g, , en] of GROUPS) {
    const its = items.filter(c => c.group === g); if (!its.length) continue;
    h += `<div class="sec">${en}</div><div class="card" style="padding-top:2px;padding-bottom:2px">` + its.map(c => {
      const r = d.req[c.id], q = r ? r.qty : 0, u = (r && r.unit) || c.unit, us = unitsFor(c);
      return `<div class="row" style="flex-wrap:wrap"><div class="f"><b style="font-size:16.5px">${esc(c.en)}</b><div class="mut small">${esc(ue(u))}</div></div><button class="iconbtn" data-q="${c.id}:-1" aria-label="less">−</button><b class="num" data-type="${c.id}" style="min-width:38px;text-align:center;font-size:18px;cursor:pointer;color:${q ? 'var(--pri)' : 'var(--mut)'}">${q || 0}</b><button class="iconbtn" data-q="${c.id}:1" aria-label="more">+</button>${q && us.length > 1 ? `<div class="seg" style="width:100%;margin:6px 0 2px">${us.map(x => `<button data-u="${c.id}:${x}" class="${u === x ? 'on' : ''}">${x === 'kg' ? 'By weight (kg)' : 'By quantity (' + ue(x).toLowerCase() + ')'}</button>`).join('')}</div>` : ''}</div>`;
    }).join('') + '</div>';
  }
  const extra = Object.entries(d.req).filter(([id]) => id.startsWith('x'));
  if (extra.length) h += `<div class="sec">Added by you</div><div class="card">` + extra.map(([id, r]) => `<div class="row">${r.photo ? `<img data-fid="${r.photo}" alt="" style="width:46px;height:46px;border-radius:10px;object-fit:cover">` : ''}<div class="f"><b>${esc(r.name)}</b><div class="mut small">${r.qty ? esc(r.qty) + ' ' + esc(ue(r.unit)) : ''}</div></div><button class="iconbtn" data-del="${id}" aria-label="remove">×</button></div>`).join('') + '</div>';
  h += `<button class="btn ghost w" id="addx">+ Add something (${esc(secName)})</button>
  <div class="fld"><label for="cm">Comments</label><textarea id="cm" class="inp" placeholder="Anything we should know">${esc(d.comment)}</textarea></div>
  <button class="btn w" id="send" style="min-height:54px;font-size:17px">Approve and send ${esc(secName)}</button>
`;
  document.body.innerHTML = `<div class="wrap" dir="ltr" style="padding-bottom:30px">${h}</div>`;
  loadImgs();
  $('#cm').oninput = e => { d.comment = e.target.value; d.dirty = true; };
  $('#addx').onclick = () => addSheet();
  $('#send').onclick = async () => {
    $('#send').disabled = true; $('#send').textContent = 'Sending…';
    try {
      const n = Object.entries(d.req).filter(([id, r]) => id.startsWith('x') ? r.name : r.qty > 0).length;
      if (!n && !d.comment.trim()) { $('#send').disabled = false; $('#send').textContent = 'Choose something first'; return; }
      await K.update(k => { const x = k.lists[Ln], now = Date.now();
        for (const [id, r] of Object.entries(d.req)) { if (!(id.startsWith('x') ? r.name : r.qty > 0)) continue;
          const old = x.req[id]; if (old && !id.startsWith('x') && (old.unit || '') === (r.unit || '')) old.qty = (+old.qty || 0) + (+r.qty || 0); else x.req[id] = { ...r, at: now }; }
        if (d.comment.trim()) x.comment = d.comment.trim(); if (Object.keys(x.req).length) { x.state = 'sent'; x.at = now; } });
      delete drafts[Ln]; render(); window.scrollTo(0, 0); toast('Sent ✓ You can see it in History as Pending');
    } catch (e) { $('#send').disabled = false; $('#send').textContent = 'Not sent. Try again'; }
  };
}
function histHTML(sec) {
  const P = Object.entries(K.data.lists[sec].req || {}).map(([id, r]) => { const c = K.data.catalog.find(x => x.id === id); return { t: r.at || K.data.lists[sec].at, en: c ? c.en : r.name, ar: c ? c.ar : (r.ar || r.name), qty: r.qty, unit: r.unit || (c && c.unit) || '', st: 'pending' }; });
  const H = P.concat((K.data.hist || []).filter(e => e.sec === sec)), when = t => new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  return H.map(e => `<div class="row" data-hrow data-s="${esc((e.en + ' ' + e.ar).toLowerCase())}" data-st="${e.st}" data-q="${+e.qty || 0}" data-u="${esc(e.unit)}" style="background:${e.st === 'bought' ? '#EEF6F2' : e.st === 'pending' ? '#FDF4E7' : '#FBEDEC'}"><div class="f"><b>${esc(e.en)}</b><div class="mut small">${e.st === 'pending' ? 'Sent ' : ''}${when(e.t)}</div></div><span class="num">${e.qty || ''} ${esc(ue(e.unit))}</span>${e.st === 'bought' ? '<span class="chip">Bought ✓</span>' : e.st === 'pending' ? '<span class="chip acc">Pending</span>' : '<span class="chip red">Not bought</span>'}</div>`).join('') || '<div class="empty">Nothing yet</div>';
}
function addSheet() {
  const d0 = tab; let unit = tab === 'monthly' ? 'pcs' : 'kg';
  const ov = document.createElement('div'); ov.className = 'ov'; ov.dir = 'ltr';
  ov.innerHTML = `<div class="sheet" role="dialog" aria-label="Add something" style="text-align:left"><div class="grab"></div><h2>Add something</h2>
  <div class="fld"><label for="xn">What do you need?</label><input id="xn" placeholder="e.g. Vine leaves"></div>
  <div class="fld"><label for="xs">Section</label><select id="xs">${SECTIONS.map(([k, , en]) => `<option value="${k}" ${k === d0 ? 'selected' : ''}>${en}</option>`).join('')}</select></div>
  <div class="fld"><label>Quantity or weight?</label><div class="seg" id="xu"><button data-uu="pcs">Quantity (pieces)</button><button data-uu="kg">Weight (kg)</button></div></div>
  <div class="fld"><label for="xq">How many / how much?</label><input id="xq" inputmode="decimal" value="1"></div>
  <div class="fld"><label for="xp">Photo (optional)</label><input id="xp" type="file" accept="image/*"></div>
  <div class="btns"><button class="btn" id="xok">Add</button><button class="btn ghost" id="xno">Cancel</button></div></div>`;
  document.body.appendChild(ov);
  const setU = () => ov.querySelectorAll('[data-uu]').forEach(b => b.classList.toggle('on', b.dataset.uu === unit)); setU();
  ov.querySelector('#xu').onclick = e => { const b = e.target.closest('[data-uu]'); if (b) { unit = b.dataset.uu; setU(); } };
  ov.querySelector('#xno').onclick = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  setTimeout(() => ov.querySelector('#xn').focus(), 50);
  ov.querySelector('#xok').onclick = async () => {
    const name = ov.querySelector('#xn').value.trim(); if (!name) return ov.querySelector('#xn').focus();
    const btn = ov.querySelector('#xok'); btn.disabled = true; btn.textContent = 'Adding…';
    let photo = null; const f = ov.querySelector('#xp').files[0];
    try { if (f) photo = await putFile(store, KK, f); } catch (e) { btn.disabled = false; btn.textContent = 'Photo failed. Try again'; return; }
    const sec = ov.querySelector('#xs').value; tab = sec;
    const d = cur(); d.req['x' + Date.now().toString(36)] = { name, qty: ov.querySelector('#xq').value.trim(), unit, photo, ar: trEN(name) }; d.dirty = true;
    ov.remove(); render();
  };
}
document.addEventListener('click', e => {
  if (document.querySelector('.ov')) return;
  const t = e.target.closest('[data-tab],[data-q],[data-del],[data-u],[data-type],[data-hsec]'); if (!t) return;
  if (t.dataset.hsec) { hsec = t.dataset.hsec; return renderHist(); }
  const sy = window.scrollY;
  if (t.dataset.tab) { tab = t.dataset.tab; render(); return window.scrollTo(0, 0); }
  const d = cur();
  if (t.dataset.del) { delete d.req[t.dataset.del]; d.dirty = true; render(); return window.scrollTo(0, sy); }
  if (t.dataset.u) { const [id, u] = t.dataset.u.split(':'); if (d.req[id]) { d.req[id].unit = u; if (u !== 'kg') d.req[id].qty = Math.max(1, Math.round(d.req[id].qty)); } d.dirty = true; render(); return window.scrollTo(0, sy); }
  if (t.dataset.type) { const id = t.dataset.type, c = K.data.catalog.find(x => x.id === id); const v = prompt('How many / how much? (' + ue((d.req[id] && d.req[id].unit) || c.unit) + ')', d.req[id] ? d.req[id].qty : ''); if (v == null) return; const q = parseFloat(v) || 0; if (q > 0) d.req[id] = { ...(d.req[id] || {}), qty: q }; else delete d.req[id]; d.dirty = true; render(); return window.scrollTo(0, sy); }
  const [id, k] = t.dataset.q.split(':'); const c = K.data.catalog.find(x => x.id === id);
  const u = (d.req[id] && d.req[id].unit) || c.unit, step = u === 'kg' ? 0.5 : 1;
  const q = Math.max(0, ((d.req[id] && d.req[id].qty) || 0) + step * (+k));
  if (q) d.req[id] = { ...(d.req[id] || {}), qty: q }; else delete d.req[id]; d.dirty = true;
  render(); window.scrollTo(0, sy);
});
boot();
