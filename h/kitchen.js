'use strict';
/* Kitchen list for the house staff. English only. Sees the kitchen lists and nothing else. */
const $ = s => document.querySelector(s);
let CFG, KEYS, ME, store, K, tab = 'weekly', draft = null;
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
  K = new Doc(store, 'kitchen.json', await CRYPTO.rawKey(ME.kitchen), kitchenSeed);
  await K.load(); try { if (!K.data.v_lulu) await K.update(migrateKitchen); } catch (e) { } render();
  setInterval(() => { if (document.visibilityState === 'visible' && !draftDirty()) K.load().then(render); }, 60000);
}
function draftDirty() { return draft && draft.dirty; }
function cur() {
  if (!draft || draft.tab !== tab) { const L = K.data[tab]; draft = { tab, req: JSON.parse(JSON.stringify(L.req || {})), comment: L.comment || '', dirty: false }; }
  return draft;
}
function render() {
  const L = K.data[tab], d = cur(), sent = L.state === 'sent';
  const items = K.data.catalog.filter(c => c.list === tab && !c.hide);
  let h = `<div class="hdr"><div class="t"><h1>Kitchen list</h1><div class="sub">${tab === 'weekly' ? 'Weekly list: fill it every Thursday' : 'Monthly list: cleaning and home items'}</div></div></div>
  <div class="seg"><button data-tab="weekly" class="${tab === 'weekly' ? 'on' : ''}">Weekly (Thursday)</button><button data-tab="monthly" class="${tab === 'monthly' ? 'on' : ''}">Monthly</button></div>`;
  if (sent) h += `<div class="alert pri"><div style="flex:1"><b>Sent ${L.at ? new Date(L.at).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : ''}</b><div class="mut">You can still change it and send again.</div></div></div>`;
  for (const [g, , en] of GROUPS) {
    const its = items.filter(c => c.group === g); if (!its.length) continue;
    h += `<div class="sec">${en}</div><div class="card" style="padding-top:2px;padding-bottom:2px">` + its.map(c => { const q = d.req[c.id] ? d.req[c.id].qty : 0; return `<div class="row"><div class="f"><b style="font-size:16.5px">${esc(c.en)}</b><div class="mut small">${esc(c.unit)}</div></div><button class="iconbtn" data-q="${c.id}:-1" aria-label="less">−</button><b class="num" style="min-width:34px;text-align:center;font-size:18px;color:${q ? 'var(--pri)' : 'var(--mut)'}">${q || 0}</b><button class="iconbtn" data-q="${c.id}:1" aria-label="more">+</button></div>`; }).join('') + '</div>';
  }
  const extra = Object.entries(d.req).filter(([id]) => id.startsWith('x'));
  if (extra.length) h += `<div class="sec">Other things</div><div class="card">` + extra.map(([id, r]) => `<div class="row"><div class="f"><b>${esc(r.name)}</b></div><b class="num">${r.qty || ''}</b><button class="iconbtn" data-del="${id}" aria-label="remove">×</button></div>`).join('') + '</div>';
  h += `<button class="btn ghost w" id="addx">+ Something not on the list</button>
  <div class="fld"><label for="cm">Comments</label><textarea id="cm" class="inp" placeholder="Anything we should know">${esc(d.comment)}</textarea></div>
  <button class="btn w" id="send" style="min-height:54px;font-size:17px">Approve and send</button>
  <div class="mut" style="text-align:center;padding-bottom:20px">Only the kitchen lists are here.</div>`;
  document.body.innerHTML = `<div class="wrap" dir="ltr" style="padding-bottom:30px">${h}</div>`;
  $('#cm').oninput = e => { d.comment = e.target.value; d.dirty = true; };
  $('#addx').onclick = () => { const n = prompt('What do you need?'); if (!n) return; const q = prompt('How many / how much?', '1') || ''; d.req['x' + Date.now().toString(36)] = { name: n, qty: q }; d.dirty = true; render(); };
  $('#send').onclick = async () => {
    $('#send').disabled = true; $('#send').textContent = 'Sending…';
    try {
      await K.update(k => { const req = {}; for (const [id, r] of Object.entries(d.req)) if ((id.startsWith('x') ? r.name : r.qty > 0)) req[id] = r; k[tab].req = req; k[tab].comment = d.comment; k[tab].state = Object.keys(req).length ? 'sent' : 'open'; k[tab].at = Date.now(); });
      draft = null; render(); window.scrollTo(0, 0);
    } catch (e) { $('#send').disabled = false; $('#send').textContent = 'Not sent. Try again'; }
  };
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-q],[data-del]'); if (!t) return;
  if (t.dataset.tab) { if (draftDirty() && !confirm('You did not send this list. Leave it?')) return; tab = t.dataset.tab; draft = null; return render(); }
  const d = cur();
  if (t.dataset.del) { delete d.req[t.dataset.del]; d.dirty = true; return render(); }
  const [id, k] = t.dataset.q.split(':'); const c = K.data.catalog.find(x => x.id === id);
  const step = ['kg'].includes(c.unit) ? 0.5 : 1;
  const q = Math.max(0, ((d.req[id] && d.req[id].qty) || 0) + step * (+k));
  if (q) d.req[id] = { qty: q }; else delete d.req[id]; d.dirty = true;
  const sy = window.scrollY; render(); window.scrollTo(0, sy);
});
boot();
