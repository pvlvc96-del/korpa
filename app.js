import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG } from './config.js';
import { CATEGORIES, CATALOG } from './catalog.js';

// ======================================================================
//  Pomoćne funkcije
// ======================================================================
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// normalizacija: mala slova, bez kvačica (š→s, č/ć→c, ž→z, đ→dj)
const norm = (s) => String(s || '').toLowerCase().replace(/đ/g, 'dj').normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const cap = (s) => s.charAt(0).toLocaleUpperCase('sr') + s.slice(1);
const ls = {
  get: (k) => { try { return localStorage.getItem('korpa.' + k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('korpa.' + k, v); } catch {} },
};
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const catOf = (id) => CAT[id] || CAT.ostalo;
// Supabase upiti se izvršavaju tek na .then() – ovo ih pokreće "u pozadini"
const fire = (q) => q.then(({ error }) => { if (error) console.warn(error); });

// katalog → ravna lista bez duplikata
const CATALOG_LIST = [];
const CATALOG_BY_KEY = new Map();
for (const [category, names] of Object.entries(CATALOG)) {
  for (const name of names) {
    const key = norm(name);
    if (CATALOG_BY_KEY.has(key)) continue;
    const p = { name, key, category };
    CATALOG_BY_KEY.set(key, p);
    CATALOG_LIST.push(p);
  }
}

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const configOk = !CONFIG.SUPABASE_URL.includes('XXXX') && !CONFIG.SUPABASE_KEY.startsWith('OVDE');
const vapidOk = CONFIG.VAPID_PUBLIC_KEY && !CONFIG.VAPID_PUBLIC_KEY.startsWith('OVDE');

let sb = null;
const S = {
  user: null, lists: [], listId: null, list: null,
  items: new Map(), products: new Map(), members: [],
  channel: null, sugg: [], suggQty: '', sheetH: {},
};
const myName = () => S.lists.find((l) => l.id === S.listId)?.myName || ls.get('name') || 'Ja';

function toast(msg, ms = 2400) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
const errMsg = (e) => {
  const m = e?.message || String(e);
  if (/anonymous sign-ins are disabled/i.test(m)) return 'U Supabase-u nije uključen "Allow anonymous sign-ins" (vidi uputstvo).';
  if (/failed to fetch|network/i.test(m)) return 'Nema interneta ili server nije dostupan.';
  return m;
};

// ======================================================================
//  Pokretanje
// ======================================================================
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!configOk) return renderConfigMissing();
  sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return renderOnboarding();
    S.user = session.user;
    await loadMyLists();
    if (!S.lists.length) return renderOnboarding();
    const want = ls.get('listId');
    await openList(S.lists.find((l) => l.id === want)?.id || S.lists[0].id);
    syncPushSub();
  } catch (e) {
    app.innerHTML = `<div class="onb"><div class="logo">⚠️</div><h1>Greška</h1><p>${esc(errMsg(e))}</p>
      <button class="btn" onclick="location.reload()">Pokušaj ponovo</button></div>`;
  }
}

async function ensureAuth() {
  if (S.user) return;
  const { data, error } = await sb.auth.signInAnonymously();
  if (error) throw error;
  S.user = data.user;
}

async function loadMyLists() {
  const { data, error } = await sb.from('members').select('name, list_id, lists(id, name, code)').eq('user_id', S.user.id);
  if (error) throw error;
  S.lists = (data || []).filter((r) => r.lists).map((r) => ({ ...r.lists, myName: r.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'sr'));
}

async function openList(id) {
  flushNotify();
  S.listId = id; ls.set('listId', id);
  S.list = S.lists.find((l) => l.id === id);
  S.items.clear(); S.products.clear();
  renderShell();
  await Promise.all([loadItems(), loadProducts(), loadMembers()]);
  renderHeader(); renderList();
  subscribe();
}

async function loadItems() {
  const { data, error } = await sb.from('items').select('*').eq('list_id', S.listId);
  if (error) return toast(errMsg(error));
  S.items = new Map(data.map((i) => [i.id, i]));
}
async function loadProducts() {
  const { data } = await sb.from('products').select('*').eq('list_id', S.listId);
  S.products = new Map((data || []).map((p) => [p.key, p]));
}
async function loadMembers() {
  const { data } = await sb.from('members').select('user_id, name').eq('list_id', S.listId);
  S.members = (data || []).sort((a, b) => a.name.localeCompare(b.name, 'sr'));
}

// ---------- uživo sinhronizacija ----------
function subscribe() {
  if (S.channel) sb.removeChannel(S.channel);
  const id = S.listId;
  const f = `list_id=eq.${id}`;
  S.channel = sb.channel('lista-' + id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'items', filter: f }, (p) => onRemoteItem(p.new))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'items', filter: f }, (p) => onRemoteItem(p.new))
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'items' }, (p) => {
      if (S.items.delete(p.old?.id)) renderList();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products', filter: f }, (p) => {
      if (p.new?.key) S.products.set(p.new.key, p.new);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: f }, () => loadMembers().then(renderHeader))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'lists', filter: `id=eq.${id}` }, (p) => {
      Object.assign(S.list, p.new); renderHeader();
    })
    .subscribe();
}
function onRemoteItem(row) {
  if (row.list_id !== S.listId) return;
  const isNew = !S.items.has(row.id);
  S.items.set(row.id, row);
  renderList();
  if (isNew && row.added_by !== S.user?.id) {
    const el = document.querySelector(`[data-id="${row.id}"]`);
    el?.classList.add('flash');
  }
}

// kad se app vrati iz pozadine – osveži (iOS zna da prekine vezu)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && S.listId) {
    loadItems().then(renderList);
    loadMembers().then(renderHeader);
  } else if (document.visibilityState === 'hidden') {
    flushNotify();
  }
});
window.addEventListener('pagehide', () => flushNotify());

// ======================================================================
//  Ekrani
// ======================================================================
function renderConfigMissing() {
  app.innerHTML = `<div class="onb"><div class="logo">⚙️</div><h1>Još malo podešavanja</h1>
    <p>Otvori fajl <b>config.js</b> i upiši Supabase URL i ključ (vidi UPUTSTVO.md), pa ga ponovo pošalji na GitHub.</p></div>`;
}

function renderOnboarding() {
  const code = new URLSearchParams(location.search).get('kod') || '';
  app.innerHTML = `<div class="onb">
    <div class="logo">🛒</div><h1>Korpa</h1><p>Zajednička lista za kupovinu</p>
    <label class="field"><span>Tvoje ime (vide ga ostali članovi)</span>
      <input id="onName" value="${esc(ls.get('name') || '')}" placeholder="npr. Milan" autocomplete="given-name"></label>
    ${code ? '' : `<label class="field"><span>Naziv nove liste</span><input id="onList" value="Kupovina"></label>
      <button class="btn" data-act="onCreate">Napravi novu listu</button>
      <div class="or">— ili, ako ti je neko poslao kod —</div>`}
    <label class="field"><span>Kod liste</span>
      <input id="onCode" value="${esc(code)}" placeholder="npr. K7M2QX" autocapitalize="characters" autocomplete="off"
        style="text-transform:uppercase;letter-spacing:.12em"></label>
    <button class="btn ${code ? '' : 'sec'}" data-act="onJoin">Pridruži se listi</button>
    ${S.lists.length ? '<button class="btn danger" data-act="onBack">Nazad</button>' : ''}
  </div>`;
}

function renderShell() {
  app.innerHTML = `
    <header class="top">
      <div class="top-row">
        <button class="list-title" data-act="lists"><h1 id="hTitle"></h1><div class="sub" id="hSub"></div></button>
        <div class="avatars" id="hAv"></div>
        <button class="icon-btn" data-act="menu" aria-label="Meni">⋯</button>
      </div>
      <div class="addbar">
        <input id="q" placeholder="Dodaj namirnicu…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
        <button class="add" data-act="addq" aria-label="Dodaj">+</button>
      </div>
      <div id="suggest" class="suggest hidden"></div>
    </header>
    <main><div id="banners"></div><div id="list"></div></main>`;
  const q = $('#q');
  q.addEventListener('input', renderSuggest);
  q.addEventListener('focus', renderSuggest);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); actions.addq(); }
    if (e.key === 'Escape') hideSuggest();
  });
  renderHeader(); renderBanners();
}

function renderHeader() {
  if (!$('#hTitle') || !S.list) return;
  const open = [...S.items.values()].filter((i) => !i.checked).length;
  $('#hTitle').textContent = S.list.name;
  $('#hSub').textContent = `${open} za kupovinu${S.lists.length > 1 ? ' · ▾ promeni listu' : ''}`;
  $('#hAv').innerHTML = S.members.slice(0, 4).map((m) =>
    `<div class="av" title="${esc(m.name)}">${esc(m.name.slice(0, 1).toUpperCase())}</div>`).join('');
}

function renderBanners() {
  const el = $('#banners'); if (!el) return;
  let html = '';
  if (isIOS && !isStandalone && !ls.get('hideInstall')) {
    html += `<div class="banner"><div>📲</div><div><b>Dodaj Korpu na početni ekran</b>
      U Safariju: dugme Podeli ⬆︎ → „Dodaj na početni ekran”. Samo tako rade obaveštenja na iPhone-u.</div>
      <button class="x" data-act="hideBanner" data-k="hideInstall">✕</button></div>`;
  } else if (pushState() === 'default' && !ls.get('hidePush')) {
    html += `<div class="banner"><div>🔔</div><div><b>Uključi obaveštenja</b>
      Da znaš kad neko doda ili kupi nešto sa liste.</div>
      <button class="go" data-act="enablePush">Uključi</button></div>`;
  }
  el.innerHTML = html;
}

function itemHtml(i) {
  const meta = i.checked ? (i.checked_by_name ? `✓ ${esc(i.checked_by_name)}` : '')
    : (i.added_by_name ? `+ ${esc(i.added_by_name)}` : '');
  return `<div class="item ${i.checked ? 'done' : ''}" data-id="${i.id}">
    <button class="chk" data-act="toggle" aria-label="Kupljeno">${i.checked ? '✓' : ''}</button>
    <button class="body" data-act="edit">
      <div class="nm">${esc(i.name)}${i.qty ? `<span class="qty">${esc(i.qty)}</span>` : ''}</div>
      ${i.note ? `<div class="note">📝 ${esc(i.note)}</div>` : ''}
      ${meta ? `<div class="meta">${meta}</div>` : ''}
    </button></div>`;
}

function renderList() {
  const el = $('#list'); if (!el) return;
  const all = [...S.items.values()];
  const open = all.filter((i) => !i.checked);
  const done = all.filter((i) => i.checked).sort((a, b) => (b.checked_at || '').localeCompare(a.checked_at || ''));
  let html = '';
  if (!all.length) {
    html = `<div class="empty"><div class="big">🧺</div>Lista je prazna.<br>Upiši namirnicu gore – npr. „mleko”, „2 hleba” ili „sir 500g”.</div>`;
  } else if (!open.length) {
    html = `<div class="empty"><div class="big">🎉</div>Sve je kupljeno!</div>`;
  }
  for (const c of CATEGORIES) {
    const its = open.filter((i) => catOf(i.category).id === c.id).sort((a, b) => a.name.localeCompare(b.name, 'sr'));
    if (!its.length) continue;
    html += `<section class="cat"><div class="cat-h">${c.emoji} ${esc(c.name)}</div><div class="card">${its.map(itemHtml).join('')}</div></section>`;
  }
  if (done.length) {
    html += `<div class="done-h"><span>✓ U korpi (${done.length})</span>
      <button class="link-danger" data-act="clearDone">Obriši kupljeno</button></div>
      <div class="card">${done.map(itemHtml).join('')}</div>`;
  }
  el.innerHTML = html;
  renderHeader();
}

// ---------- predlozi dok kucaš ----------
function parseInput(raw) {
  let s = raw.trim().replace(/\s+/g, ' ');
  let qty = '';
  const unit = '(?:x|kom|komada?|kg|g|gr|dkg|l|lit|ml|dl|pak|pakovanja?|kutij[aeu]|fla[sš][aeu]|tegl[aeu])';
  let m = s.match(new RegExp(`^(\\d+(?:[.,]\\d+)?\\s*${unit}?)\\s+(.+)$`, 'i'));
  if (m && /[^\d\s]/.test(m[2])) { qty = m[1]; s = m[2]; }
  else {
    m = s.match(new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?\\s*${unit}?)$`, 'i'));
    if (m) { s = m[1]; qty = m[2]; }
  }
  return { name: s.trim(), qty: qty.replace(/\s+/g, ' ').trim() };
}

function suggestions(q) {
  const k = norm(q); if (!k) return [];
  const seen = new Set(); const out = [];
  const consider = (name, category, uses) => {
    const nk = norm(name); if (seen.has(nk)) return;
    let score = -1;
    if (nk === k) score = 1000;
    else if (nk.split(' ').includes(k)) score = 600;   // "sir" → "Beli sir", "Feta sir"
    else if (nk.startsWith(k)) score = 500;
    else if (nk.split(' ').some((w) => w.startsWith(k))) score = 300;
    else if (k.length >= 3 && nk.includes(k)) score = 100;
    if (score < 0) return;
    seen.add(nk);
    out.push({ name, category, score: score + Math.min(uses || 0, 50) * 3 - nk.length * 0.5 });
  };
  for (const p of S.products.values()) consider(p.name, p.category, (p.uses || 0) + 5);
  for (const c of CATALOG_LIST) consider(c.name, c.category, 0);
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

function guessCategory(name) {
  const k = norm(name);
  const hit = S.products.get(k) || CATALOG_BY_KEY.get(k);
  if (hit) return hit.category;
  for (const w of k.split(' ')) {             // npr. "mleko moja kravica" → mleko → mlečni
    if (w.length < 3) continue;
    const h = S.products.get(w) || CATALOG_BY_KEY.get(w);
    if (h) return h.category;
  }
  const s = suggestions(name)[0];
  return s && s.score >= 400 ? s.category : 'ostalo';
}

const openItemByName = (name) => [...S.items.values()].find((i) => norm(i.name) === norm(name));

function renderSuggest() {
  const box = $('#suggest'); const q = $('#q');
  if (!box || !q) return;
  const raw = q.value;
  if (!raw.trim()) {
    // prazno polje → "često kupujete"
    const freq = [...S.products.values()]
      .filter((p) => (p.uses || 0) > 0 && !(openItemByName(p.name) && !openItemByName(p.name).checked))
      .sort((a, b) => (b.uses - a.uses) || (b.last_used || '').localeCompare(a.last_used || ''))
      .slice(0, 16);
    if (!freq.length) return hideSuggest();
    S.sugg = freq.map((p) => ({ name: p.name, category: p.category })); S.suggQty = '';
    box.innerHTML = `<div class="chips-title">Često kupujete</div><div class="chips">${
      S.sugg.map((p, i) => `<button class="chip" data-act="pick" data-i="${i}">${catOf(p.category).emoji} ${esc(p.name)}</button>`).join('')}</div>`;
    box.classList.remove('hidden');
    return;
  }
  const { name, qty } = parseInput(raw);
  const list = suggestions(name);
  S.sugg = list; S.suggQty = qty;
  const exact = list.some((s) => norm(s.name) === norm(name));
  let html = list.map((s, i) => {
    const on = openItemByName(s.name);
    return `<button class="sg" data-act="pick" data-i="${i}"><span class="e">${catOf(s.category).emoji}</span>
      <span class="n">${esc(s.name)}${qty ? ` <b class="qty">${esc(qty)}</b>` : ''}<br><span class="c">${esc(catOf(s.category).name)}</span></span>
      ${on ? `<span class="on">${on.checked ? 'kupljeno' : 'na listi'}</span>` : ''}</button>`;
  }).join('');
  if (!exact && name) {
    html += `<button class="sg new" data-act="custom"><span class="e">➕</span><span class="n">Dodaj „${esc(cap(name))}”…</span></button>`;
  }
  box.innerHTML = html;
  box.classList.toggle('hidden', !html);
}
function hideSuggest() { $('#suggest')?.classList.add('hidden'); }

document.addEventListener('click', (e) => {
  if (!e.target.closest('.top')) hideSuggest();
});

// ======================================================================
//  Radnje nad stavkama
// ======================================================================
async function addItem(name, category, qty = '', note = '') {
  name = cap(name.trim()); if (!name) return;
  const key = norm(name);
  const existing = openItemByName(name);
  if (existing && !existing.checked) {
    if (qty && qty !== existing.qty) { await updateItem(existing, { qty }); toast(`${name}: količina → ${qty}`); }
    else toast(`${name} je već na listi`);
    return;
  }
  if (existing && existing.checked) {          // vrati kupljenu stavku na listu
    await updateItem(existing, { checked: false, checked_by_name: null, checked_at: null, qty: qty || null,
      note: note || existing.note, category, added_by_name: myName() });
    queueNotify('add', name);
    fire(sb.rpc('remember_product', { p_list: S.listId, p_key: key, p_name: name, p_category: category }));
    return;
  }
  const it = {
    id: crypto.randomUUID(), list_id: S.listId, name, category,
    qty: qty || null, note: note || null, checked: false,
    added_by: S.user.id, added_by_name: myName(), created_at: new Date().toISOString(),
  };
  S.items.set(it.id, it); renderList();
  const { error } = await sb.from('items').insert(it);
  if (error) { S.items.delete(it.id); renderList(); return toast('Greška: ' + errMsg(error)); }
  queueNotify('add', name);
  fire(sb.rpc('remember_product', { p_list: S.listId, p_key: key, p_name: name, p_category: category }));
  const p = S.products.get(key);
  S.products.set(key, { list_id: S.listId, key, name, category, uses: (p?.uses || 0) + 1, last_used: new Date().toISOString() });
}

async function updateItem(item, patch) {
  const before = { ...item };
  Object.assign(item, patch); renderList();
  const { error } = await sb.from('items').update(patch).eq('id', item.id);
  if (error) { Object.assign(item, before); renderList(); toast('Greška: ' + errMsg(error)); return false; }
  return true;
}

async function deleteItem(item) {
  S.items.delete(item.id); renderList();
  unqueueNotify(item.name);
  const { error } = await sb.from('items').delete().eq('id', item.id);
  if (error) { S.items.set(item.id, item); renderList(); toast('Greška: ' + errMsg(error)); }
}

// ======================================================================
//  Obaveštenja (grupisana: više izmena u kratkom roku = jedno obaveštenje)
// ======================================================================
const Q = { listId: null, add: [], check: [], first: 0, timer: null };

function queueNotify(type, name) {
  if (Q.listId && Q.listId !== S.listId) flushNotify();
  Q.listId = S.listId;
  if (type === 'check') Q.add = Q.add.filter((n) => n !== name);
  if (!Q[type].includes(name)) Q[type].push(name);
  if (!Q.first) Q.first = Date.now();
  clearTimeout(Q.timer);
  // čeka 8 s posle poslednje izmene (najviše 30 s ukupno), pa šalje jedno obaveštenje
  const wait = Math.max(0, Math.min(8000, 30000 - (Date.now() - Q.first)));
  Q.timer = setTimeout(flushNotify, wait);
}
function unqueueNotify(name) {
  Q.add = Q.add.filter((n) => n !== name);
  Q.check = Q.check.filter((n) => n !== name);
}
const fmtNames = (arr) => arr.length <= 6 ? arr.join(', ') : `${arr.slice(0, 6).join(', ')} i još ${arr.length - 6}`;

function flushNotify() {
  clearTimeout(Q.timer); Q.timer = null; Q.first = 0;
  const listId = Q.listId; const add = Q.add; const check = Q.check;
  Q.add = []; Q.check = [];
  if (!listId || !sb) return;
  const listName = S.lists.find((l) => l.id === listId)?.name || 'Lista';
  if (add.length) sendNotify(listId, `🛒 ${myName()} • dodato (${listName})`, fmtNames(add));
  if (check.length) sendNotify(listId, `✅ ${myName()} • kupljeno (${listName})`, fmtNames(check));
}

async function sendNotify(listId, title, body, extra = {}) {
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const r = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/notify`, {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: CONFIG.SUPABASE_KEY },
      body: JSON.stringify({ list_id: listId, title, body, ...extra }),
    });
    return await r.json().catch(() => ({ error: 'HTTP ' + r.status }));
  } catch (e) { console.warn('notify', e); return { error: errMsg(e) }; }
}

const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function pushState() {
  if (!vapidOk) return 'nokey';
  if (!pushSupported()) return isIOS && !isStandalone ? 'install' : 'unsupported';
  return Notification.permission; // granted | denied | default
}
const b64ToU8 = (b64) => {
  const p = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function subscribePush() {
  const reg = await navigator.serviceWorker.ready;
  const want = b64ToU8(CONFIG.VAPID_PUBLIC_KEY);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    // ako je VAPID ključ promenjen – stara pretplata više ne važi, napravi novu
    const raw = sub.options?.applicationServerKey;
    const have = raw ? new Uint8Array(raw) : null;
    const differs = have ? (have.length !== want.length || have.some((b, i) => b !== want[i]))
      : ls.get('vapid') !== CONFIG.VAPID_PUBLIC_KEY;
    if (differs) { await sub.unsubscribe().catch(() => {}); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  ls.set('vapid', CONFIG.VAPID_PUBLIC_KEY);
  const j = sub.toJSON();
  const { error } = await sb.rpc('save_push_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  if (error) throw error;
}

async function enablePush() {
  const st = pushState();
  if (st === 'nokey') return toast('Fali VAPID ključ u config.js');
  if (st === 'install') return toast('Prvo dodaj app na početni ekran (Podeli → Dodaj na početni ekran)', 4500);
  if (st === 'unsupported') return toast('Ovaj pretraživač ne podržava obaveštenja');
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Obaveštenja nisu dozvoljena'); renderBanners(); return; }
    await subscribePush();
    toast('Obaveštenja su uključena ✓');
  } catch (e) { toast('Greška: ' + errMsg(e), 4000); }
  renderBanners();
}

async function syncPushSub() {
  try { if (pushState() === 'granted') await subscribePush(); } catch (e) { console.warn('push sync', e); }
}

// ======================================================================
//  Donji panel (sheet)
// ======================================================================
let sheetOpen = false;
let ignorePop = false;
function openSheet(html, handlers = {}) {
  S.sheetH = handlers;
  const sh = $('#sheet');
  sh.innerHTML = `<div class="grab"></div><button class="sheet-x" data-act="__close" aria-label="Zatvori">✕</button>${html}`;
  sh.style.transform = ''; sh.scrollTop = 0;
  $('#sheetWrap').classList.remove('hidden');
  if (!sheetOpen) {
    sheetOpen = true;
    try { history.pushState({ sheet: 1 }, ''); } catch {}   // "nazad" gest zatvara panel
  }
}
function hideSheetUI() {
  sheetOpen = false;
  $('#sheetWrap').classList.add('hidden'); $('#sheet').innerHTML = ''; S.sheetH = {};
}
function closeSheet() {
  if (!sheetOpen) return;
  hideSheetUI();
  if (history.state?.sheet) { ignorePop = true; history.back(); }
}
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  if (sheetOpen) hideSheetUI();
});
$('#sheetWrap .sheet-bg').addEventListener('click', closeSheet);
$('#sheet').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === '__close') return closeSheet();
  S.sheetH[b.dataset.act]?.(b, e);
});

// prevlačenje panela nadole ili udesno → zatvaranje
(() => {
  const sh = $('#sheet');
  let x0 = 0, y0 = 0, dir = null, active = false;
  sh.addEventListener('touchstart', (e) => {
    if (e.target.closest('input, textarea')) { active = false; return; }
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dir = null; active = true;
    sh.style.transition = 'none';
  }, { passive: true });
  sh.addEventListener('touchmove', (e) => {
    if (!active) return;
    const t = e.touches[0]; const dx = t.clientX - x0; const dy = t.clientY - y0;
    if (!dir && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      if (Math.abs(dx) > Math.abs(dy) && dx > 0) dir = 'x';
      else if (dy > 0 && sh.scrollTop <= 0) dir = 'y';
      else { active = false; return; }
    }
    if (dir === 'x') sh.style.transform = `translateX(${Math.max(0, dx)}px)`;
    if (dir === 'y') sh.style.transform = `translateY(${Math.max(0, dy)}px)`;
    if (dir && e.cancelable) e.preventDefault();
  }, { passive: false });
  sh.addEventListener('touchend', (e) => {
    if (!active || !dir) { sh.style.transition = ''; return; }
    const t = e.changedTouches[0];
    const d = dir === 'x' ? t.clientX - x0 : t.clientY - y0;
    sh.style.transition = 'transform .2s ease-out';
    if (d > 90) {
      sh.style.transform = dir === 'x' ? 'translateX(100%)' : 'translateY(100%)';
      setTimeout(() => { sh.style.transition = ''; closeSheet(); }, 180);
    } else {
      sh.style.transform = '';
      setTimeout(() => { sh.style.transition = ''; }, 200);
    }
    active = false; dir = null;
  });
})();

function catGrid(sel) {
  return `<div class="cats">${CATEGORIES.map((c) =>
    `<button class="catbtn ${c.id === sel ? 'sel' : ''}" data-act="cat" data-c="${c.id}">${c.emoji} ${esc(c.name)}</button>`).join('')}</div>`;
}

function openItemSheet({ item = null, name = '', qty = '', category = null } = {}) {
  const isNew = !item;
  let cat = item?.category || category || guessCategory(name);
  openSheet(`
    <h2>${isNew ? 'Nova namirnica' : 'Izmeni'}</h2>
    <label class="field"><span>Naziv</span><input id="eName" value="${esc(item?.name ?? cap(name))}"></label>
    <div class="row2">
      <label class="field"><span>Količina</span><input id="eQty" value="${esc(item?.qty ?? qty)}" placeholder="npr. 2 kom, 1 kg"></label>
      <div></div>
    </div>
    <label class="field"><span>Napomena</span><textarea id="eNote" placeholder="npr. Moja kravica 2,8%, bez laktoze, ako nema – uzmi …">${esc(item?.note ?? '')}</textarea></label>
    <h3>Kategorija</h3>
    ${catGrid(cat)}
    <button class="btn" data-act="save">${isNew ? 'Dodaj na listu' : 'Sačuvaj'}</button>
    ${isNew ? '' : '<button class="btn danger" data-act="del">Obriši sa liste</button>'}
  `, {
    cat: (b) => {
      cat = b.dataset.c;
      document.querySelectorAll('.catbtn').forEach((x) => x.classList.toggle('sel', x.dataset.c === cat));
    },
    save: async () => {
      const n = $('#eName').value.trim(); if (!n) return toast('Upiši naziv');
      const q = $('#eQty').value.trim(); const note = $('#eNote').value.trim();
      closeSheet();
      if (isNew) {
        await addItem(n, cat, q, note);
        const qi = $('#q'); if (qi) { qi.value = ''; hideSuggest(); }
      } else {
        const catChanged = cat !== item.category || norm(n) !== norm(item.name);
        await updateItem(item, { name: cap(n), qty: q || null, note: note || null, category: cat });
        if (catChanged) {
          const key = norm(n);
          fire(sb.rpc('set_product_category', { p_list: S.listId, p_key: key, p_name: cap(n), p_category: cat }));
          S.products.set(key, { ...(S.products.get(key) || { uses: 0 }), key, name: cap(n), category: cat });
        }
      }
    },
    del: () => { closeSheet(); deleteItem(item); },
  });
}

function inputSheet(title, label, value, onSave) {
  openSheet(`<h2>${esc(title)}</h2>
    <label class="field"><span>${esc(label)}</span><input id="inV" value="${esc(value)}"></label>
    <button class="btn" data-act="ok">Sačuvaj</button>`, {
    ok: async () => { const v = $('#inV').value.trim(); if (!v) return; closeSheet(); await onSave(v); },
  });
  setTimeout(() => $('#inV')?.focus(), 250);
}

function confirmSheet(title, text, okLabel, onOk) {
  openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>
    <button class="btn" data-act="ok" style="background:var(--danger)">${esc(okLabel)}</button>
    <button class="btn sec" data-act="no">Otkaži</button>`, {
    ok: () => { closeSheet(); onOk(); }, no: closeSheet,
  });
}

function openMenu() {
  const st = pushState();
  const pushTxt = { granted: 'Uključena ✓', denied: 'Blokirana u podešavanjima telefona', default: 'Isključena',
    install: 'Prvo dodaj app na početni ekran', unsupported: 'Nije podržano', nokey: 'Fali VAPID ključ' }[st];
  openSheet(`
    <h2>${esc(S.list.name)}</h2>
    <h3>Podeli listu</h3>
    <div class="code">${esc(S.list.code)}</div>
    <p class="muted">Pošalji ovaj kod – druga osoba otvori Korpu, upiše ime i ovaj kod.</p>
    <button class="btn sec" data-act="share">📤 Pošalji poziv</button>
    <h3>Članovi (${S.members.length})</h3>
    ${S.members.map((m) => `<div class="menu-row"><div class="av" style="margin:0">${esc(m.name[0]?.toUpperCase() || '?')}</div>
      <div class="t">${esc(m.name)}${m.user_id === S.user.id ? ' <span class="muted">(ti)</span>' : ''}</div></div>`).join('')}
    <h3>Obaveštenja</h3>
    <div class="menu-row"><div class="t">🔔 Status</div><div class="r">${pushTxt}</div></div>
    ${st === 'default' ? '<button class="btn" data-act="push">Uključi obaveštenja</button>' : ''}
    ${st === 'granted' ? '<button class="btn sec" data-act="test">Pošalji probno obaveštenje (svima)</button>' : ''}
    ${st === 'denied' ? '<p class="muted">Podešavanja telefona → Obaveštenja → Korpa → Dozvoli.</p>' : ''}
    <h3>Podešavanja</h3>
    <button class="menu-row" data-act="myname"><div class="t">✏️ Moje ime</div><div class="r">${esc(myName())}</div></button>
    <button class="menu-row" data-act="rename"><div class="t">🏷️ Naziv liste</div><div class="r">${esc(S.list.name)}</div></button>
    <button class="menu-row" data-act="lists"><div class="t">📋 Moje liste</div><div class="r">${S.lists.length}</div></button>
    <button class="menu-row" data-act="leave"><div class="t" style="color:var(--danger)">🚪 Napusti ovu listu</div></button>
  `, {
    share: shareInvite,
    push: async () => { closeSheet(); await enablePush(); },
    test: async () => {
      const r = await sendNotify(S.listId, '🔔 Probno obaveštenje', `${myName()} testira obaveštenja – radi! 🎉`, { include_self: true });
      toast(r?.error ? 'Greška: ' + r.error : `Poslato na ${r?.sent ?? 0} uređaj(a)`, 3500);
    },
    myname: () => inputSheet('Moje ime', 'Ime koje vide ostali', myName(), async (v) => {
      const { error } = await sb.from('members').update({ name: v }).eq('user_id', S.user.id);
      if (error) return toast(errMsg(error));
      ls.set('name', v); await loadMyLists(); await loadMembers(); renderHeader(); toast('Sačuvano');
    }),
    rename: () => inputSheet('Naziv liste', 'Naziv', S.list.name, async (v) => {
      const { error } = await sb.from('lists').update({ name: v }).eq('id', S.listId);
      if (error) return toast(errMsg(error));
      S.list.name = v; renderHeader();
    }),
    lists: () => openListsSheet(),
    leave: () => confirmSheet('Napusti listu?', 'Lista ostaje ostalim članovima. Možeš se vratiti kodom.', 'Napusti', async () => {
      await sb.from('members').delete().eq('list_id', S.listId).eq('user_id', S.user.id);
      await loadMyLists();
      if (S.lists.length) openList(S.lists[0].id); else { S.listId = null; renderOnboarding(); }
    }),
  });
}

async function shareInvite() {
  const url = location.origin + location.pathname;
  const text = `Pridruži mi se na listi za kupovinu „${S.list.name}” 🛒\n\n1) Otvori: ${url}\n2) iPhone: Podeli → Dodaj na početni ekran\n3) Otvori Korpu sa početnog ekrana, upiši ime i kod: ${S.list.code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Korpa', text });
    else { await navigator.clipboard.writeText(text); toast('Poziv kopiran – nalepi ga u poruku'); }
  } catch {}
}

function openListsSheet() {
  openSheet(`<h2>Moje liste</h2>
    ${S.lists.map((l) => `<button class="menu-row ${l.id === S.listId ? 'sel' : ''}" data-act="go" data-id="${l.id}">
      <div class="t">${l.id === S.listId ? '● ' : ''}${esc(l.name)}</div><div class="r">${esc(l.code)}</div></button>`).join('')}
    <button class="btn sec" data-act="new">＋ Nova lista ili pridruživanje kodom</button>`, {
    go: (b) => { closeSheet(); if (b.dataset.id !== S.listId) openList(b.dataset.id); },
    new: () => { closeSheet(); if (S.channel) { sb.removeChannel(S.channel); S.channel = null; } renderOnboarding(); },
  });
}

// ======================================================================
//  Klikovi na glavnom ekranu
// ======================================================================
const actions = {
  addq() {
    const q = $('#q'); const { name, qty } = parseInput(q.value);
    if (!name) return;
    const exact = suggestions(name).find((s) => norm(s.name) === norm(name));
    if (exact) { addItem(exact.name, exact.category, qty); q.value = ''; renderSuggest(); q.focus(); }
    else openItemSheet({ name, qty });
  },
  pick(b) {
    const s = S.sugg[+b.dataset.i]; if (!s) return;
    addItem(s.name, s.category, S.suggQty);
    const q = $('#q'); q.value = ''; q.focus(); renderSuggest();
  },
  custom() { const { name, qty } = parseInput($('#q').value); hideSuggest(); openItemSheet({ name, qty }); },
  toggle(b, id) {
    const it = S.items.get(id); if (!it) return;
    const checked = !it.checked;
    updateItem(it, { checked, checked_by_name: checked ? myName() : null, checked_at: checked ? new Date().toISOString() : null });
    if (checked) queueNotify('check', it.name); else unqueueNotify(it.name);
  },
  edit(b, id) { const it = S.items.get(id); if (it) openItemSheet({ item: it }); },
  clearDone() {
    const n = [...S.items.values()].filter((i) => i.checked).length;
    confirmSheet('Obriši kupljeno?', `Uklanja ${n} kupljenih stavki sa liste za sve članove.`, 'Obriši', async () => {
      const done = [...S.items.values()].filter((i) => i.checked);
      done.forEach((i) => S.items.delete(i.id)); renderList();
      const { error } = await sb.from('items').delete().eq('list_id', S.listId).eq('checked', true);
      if (error) { done.forEach((i) => S.items.set(i.id, i)); renderList(); toast(errMsg(error)); }
    });
  },
  menu: openMenu,
  lists: openListsSheet,
  enablePush,
  hideBanner(b) { ls.set(b.dataset.k, '1'); renderBanners(); },

  // onboarding
  async onCreate(b) {
    const name = $('#onName').value.trim(); if (!name) return toast('Upiši svoje ime');
    ls.set('name', name); b.disabled = true;
    try {
      await ensureAuth();
      const { data, error } = await sb.rpc('create_list', { p_name: $('#onList').value.trim(), p_member_name: name });
      if (error) throw error;
      const list = Array.isArray(data) ? data[0] : data;
      await loadMyLists(); await openList(list.id);
      syncPushSub();
    } catch (e) { toast(errMsg(e), 4500); b.disabled = false; }
  },
  async onJoin(b) {
    const name = $('#onName').value.trim(); const code = $('#onCode').value.trim().toUpperCase();
    if (!name) return toast('Upiši svoje ime');
    if (code.length < 4) return toast('Upiši kod liste');
    ls.set('name', name); b.disabled = true;
    try {
      await ensureAuth();
      const { data, error } = await sb.rpc('join_list', { p_code: code, p_member_name: name });
      if (error) throw error;
      const list = Array.isArray(data) ? data[0] : data;
      history.replaceState(null, '', location.pathname);
      await loadMyLists(); await openList(list.id);
      syncPushSub();
      toast(`Dobrodošao/la na listu „${list.name}” 👋`);
    } catch (e) { toast(errMsg(e), 4500); b.disabled = false; }
  },
  onBack() { openList(S.lists.find((l) => l.id === ls.get('listId'))?.id || S.lists[0].id); },
};

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('[data-id]')?.dataset.id;
  actions[b.dataset.act]?.(b, id, e);
});

boot();
