// Shared core: crypto, storage, synced documents. No data in plain text leaves the device.
'use strict';
const TE = new TextEncoder(), TD = new TextDecoder();
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function ub64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const CRYPTO = {
  async pwKey(pw, saltB64, iter) {
    const base = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub64(saltB64), iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async rawKey(b) { return crypto.subtle.importKey('raw', ub64(b), 'AES-GCM', false, ['encrypt', 'decrypt']); },
  async enc(key, u8) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, u8)); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out; },
  async dec(key, u8) { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(0, 12) }, key, u8.subarray(12))); },
  async encJSON(key, obj) { return b64(await this.enc(key, TE.encode(JSON.stringify(obj)))); },
  async decJSON(key, s) { return JSON.parse(TD.decode(await this.dec(key, ub64(s)))); },
};

// ---- storage backends: get(name) -> {text, sha} | null ; put(name, text, sha) -> newSha (throws {conflict:true})
class LocalStore {
  constructor(prefix) { this.p = prefix || 'hm:'; }
  async get(n) { const v = localStorage.getItem(this.p + n); return v ? JSON.parse(v) : null; }
  async put(n, text, sha) { const cur = await this.get(n); if ((cur && cur.sha) !== (sha || undefined) && !(cur == null && sha == null)) throw { conflict: true }; const ns = Math.random().toString(36).slice(2); localStorage.setItem(this.p + n, JSON.stringify({ text, sha: ns })); return ns; }
}
class GitHubStore {
  constructor(repo, token, dir, branch, api) { this.repo = repo; this.t = token; this.dir = dir || 'data'; this.br = branch || 'main'; this.api = api || 'https://api.github.com'; }
  url(n) { return `${this.api}/repos/${this.repo}/contents/${this.dir}/${n}`; }
  h() { return { Authorization: 'Bearer ' + this.t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }; }
  async get(n) {
    const r = await fetch(this.url(n) + '?ref=' + this.br + '&_=' + Date.now(), { headers: this.h(), cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw { net: true, status: r.status };
    const j = await r.json();
    let text;
    if (j.content && j.encoding === 'base64') text = TD.decode(ub64(j.content.replace(/\n/g, '')));
    else { const rr = await fetch(j.git_url, { headers: this.h(), cache: 'no-store' }); const jj = await rr.json(); text = TD.decode(ub64(jj.content.replace(/\n/g, ''))); }
    return { text, sha: j.sha };
  }
  async put(n, text, sha) {
    const body = { message: 'u', content: b64(TE.encode(text)), branch: this.br }; if (sha) body.sha = sha;
    const r = await fetch(this.url(n), { method: 'PUT', headers: { ...this.h(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) throw { conflict: true };
    if (!r.ok) throw { net: true, status: r.status };
    return (await r.json()).content.sha;
  }
}

// ---- an encrypted, synced JSON document
class Doc {
  constructor(store, name, key, seed) { this.s = store; this.n = name; this.k = key; this.seed = seed; this.data = null; this.sha = null; this.listeners = []; }
  cacheKey() { return 'hmc:' + this.n; }
  async load(force) {
    let got = null;
    try { got = await this.s.get(this.n); this.online = true; this.syncedAt = Date.now(); }
    catch (e) { got = undefined; }
    // right after our own write GitHub can briefly serve the older copy: keep ours
    if (!force && got && this.data && got.sha !== this.sha && Date.now() - (this.wrote || 0) < 20000) { this.emit(); return this.data; }
    if (got === undefined) {
      this.online = false; got = null; const c = localStorage.getItem(this.cacheKey()); if (c) got = JSON.parse(c);
      // no connection and nothing saved on this phone: never show an empty (zero) copy as if it were the real data
      if (!got && !this.data) throw { net: true, nocache: true };
      if (got && got.none) { this.syncedAt = got.at || 0; got = null; } // the server had no such file yet: empty is the truth
      if (got) { this.syncedAt = got.at || 0; if (this.data) { this.emit(); return this.data; } }
    }
    if (got) {
      this.data = await CRYPTO.decJSON(this.k, got.text); this.sha = got.sha;
      if (this.online) try { localStorage.setItem(this.cacheKey(), JSON.stringify({ text: got.text, sha: got.sha, at: this.syncedAt })); } catch (e) { }
    } else if (!this.data) { this.data = this.seed ? this.seed() : {}; this.sha = null; if (this.online) try { localStorage.setItem(this.cacheKey(), JSON.stringify({ none: 1, at: this.syncedAt })); } catch (e) { } }
    this.emit(); return this.data;
  }
  async update(fn) {
    for (let i = 0; i < 4; i++) {
      const draft = JSON.parse(JSON.stringify(this.data));
      if (fn(draft) === false) return false;
      const text = await CRYPTO.encJSON(this.k, draft);
      try {
        this.sha = await this.s.put(this.n, text, this.sha);
        this.data = draft; this.wrote = Date.now(); this.online = true; this.syncedAt = Date.now();
        try { localStorage.setItem(this.cacheKey(), JSON.stringify({ text, sha: this.sha, at: this.syncedAt })); } catch (e) { }
        this.emit(); return true;
      } catch (e) {
        if (e && e.conflict) { await this.load(true); continue; }
        if (e && e.net) { this.online = false; this.emit(); }
        throw e;
      }
    }
    throw new Error('conflict');
  }
  on(f) { this.listeners.push(f); }
  emit() { this.listeners.forEach(f => f(this.data)); }
}

// ---- files (photos), encrypted as separate blobs
async function putFile(store, key, file) {
  const buf = new Uint8Array(await shrinkImage(file));
  const ct = await CRYPTO.enc(key, buf);
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await store.put('files/' + id, b64(ct), null);
  return id;
}
async function getFileURL(store, key, id) {
  const got = await store.get('files/' + id); if (!got) return null;
  const pt = await CRYPTO.dec(key, ub64(got.text));
  return URL.createObjectURL(new Blob([pt], { type: 'image/jpeg' }));
}
function shrinkImage(file, max = 1600) {
  return new Promise((res, rej) => {
    const img = new Image(); const u = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b.arrayBuffer().then(res), 'image/jpeg', 0.82); URL.revokeObjectURL(u);
    };
    img.onerror = rej; img.src = u;
  });
}

// ---- unlock: keys.json holds per-person wrapped keys; returns the payload {name, shared?, priv?, kitchen, token, ktoken?}
async function unlock(cfg, keys, who, pw) {
  const u = keys.users[who];
  // forgive a stray space or the phone's auto-capital letter
  const t = String(pw).trim(), cands = [...new Set([pw, t, t.charAt(0).toUpperCase() + t.slice(1), t.charAt(0).toLowerCase() + t.slice(1)])];
  for (const c of cands) { try { const k = await CRYPTO.pwKey(c, u.salt, keys.iter); return await CRYPTO.decJSON(k, u.wrap); } catch (e) { } }
  throw { badpw: true };
}
// ---- "remember this phone" without keeping the password: the unlocked payload is sealed with a
// non-extractable device key that lives in IndexedDB. Logging out deletes both. keys.json carries an
// epoch: bumping it (new build) makes every remembered phone ask for the password again.
const DEV = {
  db() { return new Promise((res, rej) => { const r = indexedDB.open('bayti', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async op(mode, f) { const db = await this.db(); return new Promise((res, rej) => { const tx = db.transaction('k', mode), st = tx.objectStore('k'); const r = f(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }); },
  // with a PIN the payload is sealed twice: device key (outer) and a key from the PIN (inner)
  async save(role, payload, epoch, pin) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await this.op('readwrite', st => st.put(key, role));
    let inner = JSON.stringify(payload), s = null;
    if (pin) { s = b64(crypto.getRandomValues(new Uint8Array(16))); inner = await CRYPTO.encJSON(await CRYPTO.pwKey(String(pin), s, 200000), payload); }
    localStorage.setItem('hm-dev-' + role, JSON.stringify({ e: epoch || 0, c: b64(await CRYPTO.enc(key, TE.encode(inner))), s, pin: pin ? 1 : 0 }));
    localStorage.removeItem('hm-pinfail-' + role);
  },
  info(role) { try { const j = JSON.parse(localStorage.getItem('hm-dev-' + role) || 'null'); return j ? { pin: !!j.pin } : null; } catch (e) { return null; } },
  async load(role, epoch, pin) {
    const raw = localStorage.getItem('hm-dev-' + role); if (!raw) return null;
    const j = JSON.parse(raw); if ((j.e || 0) !== (epoch || 0)) { await this.forget(role); return null; }
    const key = await this.op('readonly', st => st.get(role)); if (!key) return null;
    const inner = TD.decode(await CRYPTO.dec(key, ub64(j.c)));
    if (!j.pin) return JSON.parse(inner);
    if (pin == null) throw { needPin: true };
    try { const p = await CRYPTO.decJSON(await CRYPTO.pwKey(String(pin), j.s, 200000), inner); localStorage.removeItem('hm-pinfail-' + role); return p; }
    catch (e) { const n = (+localStorage.getItem('hm-pinfail-' + role) || 0) + 1; localStorage.setItem('hm-pinfail-' + role, n); if (n >= 5) { await this.forget(role); throw { pinLocked: true }; } throw { badPin: true, left: 5 - n }; }
  },
  async forget(role) { localStorage.removeItem('hm-dev-' + role); localStorage.removeItem('hm-pw-' + role); localStorage.removeItem('hm-pinfail-' + role); try { await this.op('readwrite', st => st.delete(role)); } catch (e) { } },
};
// two stores: family data (repo) and the staff requests (kitchenRepo). Staff only ever get the second.
function makeStore(cfg, token) { return cfg.store === 'github' ? new GitHubStore(cfg.repo, token, cfg.dir, cfg.branch, cfg.api) : new LocalStore(); }
function makeKitchenStore(cfg, token) { return cfg.store === 'github' ? new GitHubStore(cfg.kitchenRepo || cfg.repo, token, cfg.dir, cfg.branch, cfg.api) : new LocalStore(); }

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
