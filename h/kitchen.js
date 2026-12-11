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
  <h1 style="text-align:center">Kitchen list</h1><div class="fld"><label for="pw">Password</label><input id="pw" type="password"></div>
  ${err ? `<div class="chip red" style="align-self:center">${err}</div>` : ''}<button class="btn w" id="go">Open</button></div>`;
  const go = async () => { try { await login($('#pw').value); } catch (e) { showLogin('Wrong password'); } };
  $('#go').onclick = go; $('#pw').onkeydown = e => { if (e.key === 'Enter') go(); };
}
async function login(pw) {
  ME = await unlock(CFG, KEYS, 'c', pw); localStorage.setItem('hm-pw-c', pw);
  store = makeStore(CFG, ME.token);
  KK = await CRYPTO.rawKey(ME.kitchen);
  K = new Doc(store, 'kitchen.json', KK, kitchenSeed);
  await K.load(); try { if (!K.data.v_lulu || !K.data.v_sec) await K.update(k => { migrateKitchen(k); migrateKitchen2(k); }); } catch (e) { } render();
  setInterval(() => { if (document.visibilityState === 'visible' && !draftDirty()) K.load().then(() => { for (const k in drafts) delete drafts[k]; render(); }); }, 60000);
}
const UEN = { kg: 'Kilo', pcs: 'Pieces', tray: 'Tray', pack: 'Pack', bunch: 'Bunch', bag: 'Bag', box: 'Box', roll: 'Roll' };
const ue = u => UEN[u] || u || '';
const listOf = t => t === 'monthly' ? 'monthly' : 'weekly';
const drafts = {};
function draftDirty() { return Object.values(drafts).some(d => d.dirty); }
function cur() {
  const L = listOf(tab);
  if (!drafts[L]) { const x = K.data[L]; drafts[L] = { req: JSON.parse(JSON.stringify(x.req || {})), comment: x.comment || '', dirty: false }; }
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
function render() {
  const Ln = listOf(tab), L = K.data[Ln], d = cur(), sent = L.state === 'sent';
  const items = K.data.catalog.filter(c => secOf(c) === tab && !c.hide);
  const secName = SECTIONS.find(x => x[0] === tab)[2];
  let h = `<div class="hdr"><div class="t"><h1>Kitchen list</h1><div class="sub">${tab === 'monthly' ? 'Monthly: cleaning, pantry and home items' : 'Weekly: fill it every Thursday'}</div></div></div>
  <div class="seg">${SECTIONS.map(([k, , en]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${en}</button>`).join('')}</div>`;
  if (sent) h += `<div class="alert pri"><div style="flex:1"><b>Sent ${L.at ? new Date(L.at).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : ''}</b><div class="mut">You can still change it and send again.</div></div></div>`;
  for (const [g, , en] of GROUPS) {
    const its = items.filter(c => c.group === g); if (!its.length) continue;
    h += `<div class="sec">${en}</div><div class="card" style="padding-top:2px;padding-bottom:2px">` + its.map(c => {
      const r = d.req[c.id], q = r ? r.qty : 0, u = (r && r.unit) || c.unit, us = unitsFor(c);
      return `<div class="row" style="flex-wrap:wrap"><div class="f"><b style="font-size:16.5px">${esc(c.en)}</b><div class="mut small">${esc(ue(u))}</div></div><button class="iconbtn" data-q="${c.id}:-1" aria-label="less">−</button><b class="num" data-type="${c.id}" style="min-width:38px;text-align:center;font-size:18px;cursor:pointer;color:${q ? 'var(--pri)' : 'var(--mut)'}">${q || 0}</b><button class="iconbtn" data-q="${c.id}:1" aria-label="more">+</button>${q && us.length > 1 ? `<div class="seg" style="width:100%;margin:6px 0 2px">${us.map(x => `<button data-u="${c.id}:${x}" class="${u === x ? 'on' : ''}">${x === 'kg' ? 'By weight (kg)' : 'By quantity (' + ue(x).toLowerCase() + ')'}</button>`).join('')}</div>` : ''}</div>`;
    }).join('') + '</div>';
  }
  const extra = Object.entries(d.req).filter(([id, r]) => id.startsWith('x') && (r.sec || 'veg') === tab);
  if (extra.length) h += `<div class="sec">Added by you</div><div class="card">` + extra.map(([id, r]) => `<div class="row">${r.photo ? `<img data-fid="${r.photo}" alt="" style="width:46px;height:46px;border-radius:10px;object-fit:cover">` : ''}<div class="f"><b>${esc(r.name)}</b><div class="mut small">${r.qty ? esc(r.qty) + ' ' + esc(ue(r.unit)) : ''}</div></div><button class="iconbtn" data-del="${id}" aria-label="remove">×</button></div>`).join('') + '</div>';
  h += `<button class="btn ghost w" id="addx">+ Add something (${esc(secName)})</button>
  <div class="fld"><label for="cm">Comments</label><textarea id="cm" class="inp" placeholder="Anything we should know">${esc(d.comment)}</textarea></div>
  <button class="btn w" id="send" style="min-height:54px;font-size:17px">Approve and send ${tab === 'monthly' ? 'monthly list' : 'weekly list'}</button>
  <div class="mut" style="text-align:center;padding-bottom:20px">${tab === 'monthly' ? '' : 'This sends Fruits & Vegetables and Meat, Chicken & Fish together.'}</div>`;
  document.body.innerHTML = `<div class="wrap" dir="ltr" style="padding-bottom:30px">${h}</div>`;
  loadImgs();
  $('#cm').oninput = e => { d.comment = e.target.value; d.dirty = true; };
  $('#addx').onclick = () => addSheet();
  $('#send').onclick = async () => {
    $('#send').disabled = true; $('#send').textContent = 'Sending…';
    try {
      await K.update(k => { const req = {}; for (const [id, r] of Object.entries(d.req)) if ((id.startsWith('x') ? r.name : r.qty > 0)) req[id] = r; k[Ln].req = req; k[Ln].comment = d.comment; k[Ln].state = Object.keys(req).length ? 'sent' : 'open'; k[Ln].at = Date.now(); });
      delete drafts[Ln]; render(); window.scrollTo(0, 0);
    } catch (e) { $('#send').disabled = false; $('#send').textContent = 'Not sent. Try again'; }
  };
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
    const d = cur(); d.req['x' + Date.now().toString(36)] = { name, qty: ov.querySelector('#xq').value.trim(), unit, sec, photo, ar: trEN(name) }; d.dirty = true;
    ov.remove(); render();
  };
}
document.addEventListener('click', e => {
  if (document.querySelector('.ov')) return;
  const t = e.target.closest('[data-tab],[data-q],[data-del],[data-u],[data-type]'); if (!t) return;
  const sy = window.scrollY;
  if (t.dataset.tab) { if (listOf(t.dataset.tab) !== listOf(tab) && drafts[listOf(tab)] && drafts[listOf(tab)].dirty && !confirm('You did not send this list yet. Leave it for now?')) return; tab = t.dataset.tab; render(); return window.scrollTo(0, 0); }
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
