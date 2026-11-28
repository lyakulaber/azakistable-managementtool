/* Azakï's Table – Management
 * Single-Page-App ohne Build-Schritt. Daten liegen im Browser (IndexedDB),
 * Backup per JSON unter „Daten & Backup“.
 */
(() => {
  'use strict';

  // ====================================================================
  // Konstanten
  // ====================================================================
  const EVENT_STATUS = ['Idee', 'In Planung', 'Bestätigt', 'Abgeschlossen', 'Abgesagt'];
  const EVENT_STATUS_CLS = { 'Idee': '', 'In Planung': 'sand', 'Bestätigt': 'sage', 'Abgeschlossen': 'sky', 'Abgesagt': 'strike' };
  const EVENT_TYPES = ['Community Event', 'Supper Club', 'Dinner', 'Workshop', 'Pop-up', 'Coffee Tasting', 'Catering', 'Private Feier', 'Sonstiges'];
  const RSVP = ['offen', 'zugesagt', 'abgesagt'];
  const RSVP_CLS = { offen: 'sand', zugesagt: 'sage', abgesagt: 'strike' };
  const LOC_STATUS = ['In Prüfung', 'Favorit', 'Gebucht', 'Verworfen'];
  const LOC_STATUS_CLS = { 'In Prüfung': 'sand', 'Favorit': 'rose', 'Gebucht': 'sage', 'Verworfen': 'strike' };
  const PARTNER_CATS = ['Catering', 'Blumen', 'Deko', 'Getränke', 'Kaffee & Matcha', 'Fotografie', 'Video', 'Musik / DJ', 'Technik', 'Möbel & Verleih', 'Druck', 'Sonstiges'];
  const POST_FORMATS = ['Post', 'Karussell', 'Reel', 'Story'];
  const POST_STATUS = ['Idee', 'Entwurf', 'Geplant', 'Veröffentlicht'];
  const POST_STATUS_CLS = { 'Idee': '', 'Entwurf': 'sand', 'Geplant': 'rose', 'Veröffentlicht': 'sage' };
  const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  // ====================================================================
  // Helfer
  // ====================================================================
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const eur = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n || 0);
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoDate(new Date());
  const parseIso = (s) => { const [y, m, d] = (s || '').split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return isoDate(d); };
  const daysUntil = (iso) => Math.round((parseIso(iso) - parseIso(today())) / 86400000);
  const fmtLong = (s) => s ? parseIso(s).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : 'Kein Datum';
  const fmtShort = (s) => s ? parseIso(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : '';
  const opts = (list, sel) => list.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');
  const badge = (text, cls = '') => `<span class="badge ${cls}">${esc(text)}</span>`;
  const safeUrl = (u) => {
    if (!u) return '';
    const s = String(u).trim();
    if (/^(https?:)?\/\//i.test(s) || /^data:image\//i.test(s)) return s;
    if (/^[\w.-]+\.[a-z]{2,}/i.test(s)) return 'https://' + s;
    return '';
  };
  const instaUrl = (h) => h ? 'https://instagram.com/' + String(h).replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '') : '';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // Bild verkleinern und als Data-URL speichern
  function fileToDataUrl(file, max = 1400, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ====================================================================
  // Speicher (IndexedDB, Fallback localStorage)
  // ====================================================================
  const DB_NAME = 'azakistable';
  const LS_KEY = 'azakistable.state.v2';
  let state;

  function idb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbGet(key) {
    const db = await idb();
    return new Promise((res, rej) => {
      const r = db.transaction('kv').objectStore('kv').get(key);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function idbSet(key, val) {
    const db = await idb();
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
  }

  async function loadState() {
    let s = null;
    try { s = await idbGet('state'); } catch (e) { console.warn('IndexedDB nicht verfügbar', e); }
    if (!s) { try { s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch {} }
    if (!s) {
      s = defaultState();
      // Übernahme aus der ersten Version
      try {
        const old = JSON.parse(localStorage.getItem('azakistable.events.v1') || 'null');
        if (Array.isArray(old) && old.length) s.events = old.map(migrateV1);
      } catch {}
    }
    return normalizeState(s);
  }
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await idbSet('state', state); }
      catch (e) {
        try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
        catch { toast('Speichern fehlgeschlagen – bitte Backup exportieren!'); }
      }
    }, 250);
  }
  window.addEventListener('beforeunload', () => { if (saveTimer) { clearTimeout(saveTimer); idbSet('state', state).catch(() => {}); } });

  function migrateV1(e) {
    return {
      id: e.id, title: e.title, date: e.date, start: e.start, end: e.end, type: e.type,
      status: e.status === 'Planung' ? 'In Planung' : e.status,
      locationNote: e.location, capacity: e.capacity, participants: e.capacity, price: e.price, budget: e.budget,
      notes: e.notes, guests: e.guests, tasks: e.tasks,
      costs: (e.costs || []).map((c) => ({ id: c.id, label: c.label, planned: c.amount, actual: '', paid: c.paid, partnerId: '' })),
    };
  }

  function normalizeEvent(e) {
    return {
      id: e.id || uid(), title: e.title || 'Neues Event', date: e.date || '', start: e.start || '', end: e.end || '',
      status: EVENT_STATUS.includes(e.status) ? e.status : 'Idee', type: e.type || 'Community Event',
      locationId: e.locationId || '', locationNote: e.locationNote || '',
      participants: e.participants ?? '', capacity: e.capacity ?? '', price: e.price ?? '', budget: e.budget ?? '',
      description: e.description || '', notes: e.notes || '',
      ideas: Array.isArray(e.ideas) ? e.ideas : [], mood: Array.isArray(e.mood) ? e.mood : [],
      tasks: Array.isArray(e.tasks) ? e.tasks : [], costs: Array.isArray(e.costs) ? e.costs : [],
      guests: Array.isArray(e.guests) ? e.guests : [],
      createdAt: e.createdAt || new Date().toISOString(),
    };
  }
  function normalizeState(s) {
    const d = defaultState();
    return {
      version: 2,
      events: (s.events || []).map(normalizeEvent),
      locations: Array.isArray(s.locations) ? s.locations : [],
      partners: Array.isArray(s.partners) ? s.partners : [],
      brand: { ...d.brand, ...(s.brand || {}) },
      social: { ...d.social, ...(s.social || {}), posts: Array.isArray(s.social?.posts) ? s.social.posts : [] },
    };
  }

  function defaultState() {
    const inTwoWeeks = addDays(today(), 16);
    const locId = uid(), partnerId = uid();
    return {
      version: 2,
      events: [normalizeEvent({
        title: 'Community Event Vibe', date: inTwoWeeks, start: '18:00', end: '22:00', status: 'In Planung',
        type: 'Community Event', locationId: locId, participants: 30, capacity: 40, price: 25, budget: 600,
        description: 'Beispiel-Event – kannst du jederzeit löschen oder umbenennen.',
        ideas: [{ id: uid(), text: 'Lange Tafel mit Leinen & Kerzen' }, { id: uid(), text: 'Matcha-Bar als Welcome Drink' }],
        notes: '',
        tasks: [
          { id: uid(), text: 'Location besichtigen', due: addDays(today(), 3), done: false },
          { id: uid(), text: 'Moodboard finalisieren', due: addDays(today(), 5), done: false },
        ],
        costs: [
          { id: uid(), label: 'Catering', partnerId, planned: 350, actual: '', paid: false },
          { id: uid(), label: 'Blumen & Deko', partnerId: '', planned: 120, actual: '', paid: false },
        ],
      })],
      locations: [{ id: locId, name: 'Beispiel-Loft', address: 'Musterstraße 1, Berlin', capacity: 40, priceInfo: '400 € / Abend', contact: '', phone: '', email: '', website: '', instagram: '', status: 'In Prüfung', notes: 'Viel Tageslicht, große Tafel möglich.' }],
      partners: [{ id: partnerId, name: 'Beispiel Catering', category: 'Catering', contact: '', phone: '', email: '', website: '', instagram: '', priceInfo: 'ab 12 € p. P.', rating: 4, notes: '' }],
      brand: {
        claim: 'Azakï community goods bringing together tasteful foods and drinks and the creative community.',
        story: 'Serving specialty coffee, matcha, and a selection of healthy snacks, Azakï offers a place to work, meet, and connect. The space is designed for creative and anyone interested in exchanging ideas, building relationships, and becoming part of a local community.',
        vision: '', mission: '', usp: '', audience: '', tone: '', values: '', dos: '', donts: '', hashtags: '#azakistable', notes: '',
        colors: [
          { id: uid(), name: 'Background', hex: '#FFFDF3', usage: 'Hintergrund' },
          { id: uid(), name: 'Button', hex: '#2B2B2B', usage: 'Buttons & Text' },
        ],
        fonts: [
          { id: uid(), name: 'Logo-Schrift (handgeschrieben)', usage: 'Nur Logo & große Headlines' },
          { id: uid(), name: 'Inter', usage: 'Fließtext, UI, Social Captions' },
        ],
      },
      social: { handle: '', posts: [] },
    };
  }

  // Abfragen
  const eventById = (id) => state.events.find((e) => e.id === id);
  const locById = (id) => state.locations.find((l) => l.id === id);
  const partnerById = (id) => state.partners.find((p) => p.id === id);
  const isActive = (e) => e.status !== 'Abgesagt' && e.status !== 'Abgeschlossen';
  const byDate = (a, b) => ((a.date || '9999') + a.start).localeCompare((b.date || '9999') + b.start);
  const plannedCosts = (e) => e.costs.reduce((s, c) => s + num(c.planned), 0);
  const actualCosts = (e) => e.costs.reduce((s, c) => s + num(c.actual), 0);
  const openTasks = (e) => e.tasks.filter((t) => !t.done).length;
  const guestsYes = (e) => e.guests.filter((g) => g.rsvp === 'zugesagt').reduce((s, g) => s + (num(g.count) || 1), 0);
  const expectedGuests = (e) => num(e.participants) || guestsYes(e);
  const locationName = (e) => locById(e.locationId)?.name || e.locationNote || '';

  // ====================================================================
  // Router
  // ====================================================================
  const ui = { eventTab: 'overview', lastEvent: null, eventFilter: 'aktiv', eventSearch: '', stammTab: 'locations', partnerCat: 'alle', stammSearch: '', socialView: 'liste' };

  function route() {
    const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
    const current = page || 'dashboard';
    $$('#sidebar a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === current || (current === 'event' && a.dataset.route === 'events')));
    document.body.classList.remove('menu-open');
    if (current === 'event' && id) {
      if (id !== ui.lastEvent) { ui.eventTab = 'overview'; ui.lastEvent = id; }
      return renderEvent(id);
    }
    ui.lastEvent = null;
    const views = { dashboard: renderDashboard, events: renderEvents, stammdaten: renderStammdaten, ci: renderCI, social: renderSocial, daten: renderData };
    (views[current] || renderDashboard)();
  }
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  $('#menuBtn').addEventListener('click', () => document.body.classList.add('menu-open'));
  // Menü ein-/ausklappen (Desktop), Zustand merken
  try { if (localStorage.getItem('azakistable.collapsed') === '1') document.body.classList.add('collapsed'); } catch {}
  $('#collapseBtn').addEventListener('click', () => {
    if (window.matchMedia('(max-width: 860px)').matches) { document.body.classList.remove('menu-open'); return; }
    const c = document.body.classList.toggle('collapsed');
    try { localStorage.setItem('azakistable.collapsed', c ? '1' : '0'); } catch {}
    $('#collapseBtn').blur(); // sonst bleibt das Symbol statt des Logos sichtbar
  });
  $('#scrim').addEventListener('click', () => document.body.classList.remove('menu-open'));

  // Felder mit data-bind automatisch in ein Objekt speichern
  function bind(root, obj, onChange) {
    $$('[data-bind]', root).forEach((el) => {
      const key = el.dataset.bind;
      const evt = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date' || el.type === 'color' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        obj[key] = el.type === 'checkbox' ? el.checked : el.value;
        save();
        onChange && onChange(key, el);
      });
    });
  }

  // ====================================================================
  // Modal-Formular
  // ====================================================================
  const modal = $('#modal');
  function openForm({ title, fields, values = {}, onSave, onDelete, saveLabel = 'Speichern' }) {
    const v = { ...values };
    const field = (f) => {
      const val = v[f.name] ?? '';
      const cls = f.full ? 'field full' : 'field';
      let input;
      if (f.type === 'textarea') input = `<textarea name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>`;
      else if (f.type === 'select') input = `<select name="${f.name}">${opts(f.options, val)}</select>`;
      else if (f.type === 'image') input = `<div class="img-pick"><div class="post-thumb" data-preview style="${val ? `background-image:url('${esc(safeUrl(val))}')` : ''}"></div><div class="stack" style="gap:.4rem;flex:1"><input type="file" accept="image/*" data-file="${f.name}"><input type="hidden" name="${f.name}" value="${esc(val)}"><button type="button" class="btn sm" data-clear-img="${f.name}">Bild entfernen</button></div></div>`;
      else input = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.required ? 'required' : ''} ${f.step ? `step="${f.step}"` : ''} ${f.min !== undefined ? `min="${f.min}"` : ''}>`;
      return `<label class="${cls}">${esc(f.label)}${input}</label>`;
    };
    modal.innerHTML = `
      <form class="modal-form" method="dialog">
        <h2>${esc(title)}</h2>
        <div class="form-grid">${fields.map(field).join('')}</div>
        <div class="actions">
          ${onDelete ? '<button type="button" class="btn danger left" data-m="delete">Löschen</button>' : ''}
          <button type="button" class="btn" data-m="cancel">Abbrechen</button>
          <button type="submit" class="btn primary">${esc(saveLabel)}</button>
        </div>
      </form>`;
    const form = $('form', modal);
    $$('[data-file]', form).forEach((inp) => inp.addEventListener('change', async () => {
      const file = inp.files[0]; if (!file) return;
      const data = await fileToDataUrl(file, 1200);
      form.elements[inp.dataset.file].value = data;
      $('[data-preview]', inp.closest('.img-pick')).style.backgroundImage = `url('${data}')`;
    }));
    $$('[data-clear-img]', form).forEach((b) => b.addEventListener('click', () => {
      form.elements[b.dataset.clearImg].value = '';
      $('[data-preview]', b.closest('.img-pick')).style.backgroundImage = '';
    }));
    $('[data-m=cancel]', form).addEventListener('click', () => modal.close());
    const del = $('[data-m=delete]', form);
    if (del) del.addEventListener('click', () => { if (confirm('Wirklich löschen?')) { modal.close(); onDelete(); } });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const data = {};
      fields.forEach((f) => { data[f.name] = form.elements[f.name].value; });
      modal.close();
      onSave(data);
    });
    modal.showModal();
    const first = $('input:not([type=hidden]):not([type=file]), textarea, select', form);
    if (first) first.focus();
  }

  const lightbox = $('#lightbox');
  function openImage(src) { $('img', lightbox).src = src; lightbox.showModal(); }
  lightbox.addEventListener('click', () => lightbox.close());

  // ====================================================================
  // Dashboard
  // ====================================================================
  function renderDashboard() {
    const t = today();
    const active = state.events.filter(isActive);
    const upcoming = active.filter((e) => e.date && e.date >= t).sort(byDate);
    const next = upcoming[0] || [...active].sort(byDate)[0];
    const after = upcoming[1];
    const tasks = [];
    active.forEach((e) => e.tasks.forEach((k) => { if (!k.done) tasks.push({ e, k }); }));
    tasks.sort((a, b) => (a.k.due || '9999').localeCompare(b.k.due || '9999'));
    const posts = state.social.posts.filter((p) => p.status !== 'Veröffentlicht' && (!p.date || p.date >= t)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    const posts14 = posts.filter((p) => p.date && p.date <= addDays(t, 14)).length;
    const hour = new Date().getHours();
    const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';
    const budget = active.reduce((s, e) => s + num(e.budget), 0);
    const planned = active.reduce((s, e) => s + plannedCosts(e), 0);
    const bg = (src) => src ? `background-image:url('${esc(safeUrl(src))}')` : '';

    // Fortschritt des nächsten Events (erledigte Aufgaben)
    const nTotal = next ? next.tasks.length : 0;
    const nDone = next ? nTotal - openTasks(next) : 0;
    const pct = nTotal ? Math.round((nDone / nTotal) * 100) : 0;
    const C = 2 * Math.PI * 54;
    const days = next?.date ? daysUntil(next.date) : null;
    const when = days === null ? 'Datum offen' : days === 0 ? 'Heute' : days < 0 ? 'vorbei' : days === 1 ? 'Morgen' : `in ${days} Tagen`;

    const lead = [
      `${active.length} ${active.length === 1 ? 'Event' : 'Events'} in Planung`,
      `${tasks.length} offene ${tasks.length === 1 ? 'Aufgabe' : 'Aufgaben'}`,
      posts14 ? `${posts14} ${posts14 === 1 ? 'Post' : 'Posts'} in den nächsten 14 Tagen` : '',
    ].filter(Boolean);

    app.innerHTML = `
      <div class="bento">
        <section class="tile hero">
          <div class="hero-top">
            <span class="pill">${fmtLong(t)}</span>
            <button class="round" data-a="new-post" title="Post planen" aria-label="Post planen">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>
            </button>
          </div>
          <h1 class="display">${hello}.</h1>
          <p class="lead">${lead.slice(0, -1).join(', ')}${lead.length > 1 ? ' und ' : ''}${lead[lead.length - 1]}.</p>
          <div class="chips">
            <a class="pill" href="#/events">Eventplanung</a>
            <a class="pill" href="#/stammdaten">Stammdaten</a>
            <a class="pill" href="#/ci">CI & Brand</a>
            <a class="pill" href="#/social">Social Media</a>
          </div>
          <div class="hero-bottom">
            ${after ? `<a class="mini" href="#/event/${after.id}" style="${bg(after.mood[0]?.src)}">
                <span class="pill">Danach</span>
                <span class="mini-foot"><span><strong>${esc(after.title)}</strong><br>${fmtShort(after.date)}${after.start ? ' · ' + esc(after.start) : ''}</span><span class="round sm">↗</span></span>
              </a>`
              : `<button class="mini" data-a="new-event">
                <span class="pill">Idee?</span>
                <span class="mini-foot"><span><strong>Nächstes Event planen</strong></span><span class="round sm">+</span></span>
              </button>`}
            <div class="cta"><span>neues<br>Event</span><button class="round dark big" data-a="new-event" aria-label="Neues Event">+</button></div>
          </div>
        </section>

        ${next ? `<a class="tile photo" href="#/event/${next.id}" style="${bg(next.mood[0]?.src)}">
            <div class="photo-top"><span class="glass">Nächstes Event.</span><span class="glass round-glass">↗</span></div>
            <div class="photo-bottom">
              <div class="photo-info">
                <div class="small">${esc(when)}</div>
                <div class="photo-title">${esc(next.title)}</div>
                <div class="small">${[next.date ? fmtLong(next.date) : '', next.start ? next.start + ' Uhr' : '', locationName(next)].filter(Boolean).map(esc).join(' · ')}</div>
              </div>
              <div class="ring" title="${nDone} von ${nTotal} Aufgaben erledigt">
                <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="track"/><circle cx="60" cy="60" r="54" class="bar" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg>
                <div class="val"><b>${pct}%</b><span>vorbereitet</span></div>
              </div>
            </div>
          </a>`
          : `<button class="tile photo" data-a="new-event">
            <div class="photo-top"><span class="glass">Nächstes Event.</span></div>
            <div class="photo-bottom"><div class="photo-info"><div class="photo-title">Noch nichts geplant.</div><div class="small">Klick hier, um dein nächstes Event anzulegen.</div></div></div>
          </button>`}

        <section class="tile tasks">
          <div class="tile-head"><h2 class="tile-title">Aufgaben.</h2><span class="pill">${tasks.length} offen</span></div>
          ${tasks.length ? `<ul class="list compact">${tasks.slice(0, 5).map(({ e, k }) => `
            <li><input type="checkbox" data-a="done-task" data-e="${e.id}" data-t="${k.id}" aria-label="Erledigt">
              <div class="grow"><div class="ellipsis">${esc(k.text)}</div>
              <div class="small muted ellipsis">${k.due ? `<span class="${k.due < t ? 'overdue' : ''}">${fmtShort(k.due)}</span> · ` : ''}${esc(e.title)}</div></div></li>`).join('')}</ul>`
            : '<p class="muted">Alles erledigt ✓</p>'}
        </section>

        <section class="tile posts">
          <div class="tile-head"><a class="round" href="#/social" aria-label="Social Media">↗</a><button class="round" data-a="new-post" aria-label="Post planen">+</button></div>
          <div class="thumbs">${[0, 1, 2, 3, 4, 5].map((i) => {
            const p = posts[i];
            return p ? `<button class="thumb" data-a="edit-post" data-id="${p.id}" style="${bg(p.image)}" title="${esc((p.date ? fmtShort(p.date) + ' · ' : '') + (p.caption || p.format))}"></button>` : '<span class="thumb empty"></span>';
          }).join('')}</div>
          <div class="posts-foot">
            <div class="big-text">${posts.length} ${posts.length === 1 ? 'Post' : 'Posts'}.</div>
            <div class="small muted">${posts[0] ? 'Nächster: ' + (posts[0].date ? fmtShort(posts[0].date) : 'ohne Datum') + ' · ' + esc(posts[0].format) : 'Noch nichts geplant'}</div>
          </div>
        </section>

        <section class="tile upcoming">
          <div class="tile-head"><h2 class="tile-title">Kommende Events.</h2><a class="pill" href="#/events">Alle ansehen</a></div>
          ${upcoming.length ? `<ul class="list">${upcoming.slice(0, 5).map((e) => {
            const d = parseIso(e.date);
            return `<li><div class="date"><b>${d.getDate()}</b><span>${MONTHS[d.getMonth()]}</span></div>
              <a class="grow" href="#/event/${e.id}"><div class="ellipsis"><strong>${esc(e.title)}</strong></div>
              <div class="small muted ellipsis">${[e.start && e.start + ' Uhr', locationName(e), expectedGuests(e) ? expectedGuests(e) + ' Gäste' : ''].filter(Boolean).map(esc).join(' · ')}</div></a>
              ${badge(e.status, EVENT_STATUS_CLS[e.status])}</li>`;
          }).join('')}</ul>` : '<p class="muted">Noch keine Events mit Datum.</p>'}
        </section>

        <section class="tile budget">
          <h2 class="tile-title">Budget.</h2>
          <div class="big-text ${budget && planned > budget ? 'neg' : ''}">${eur(planned)}</div>
          <div class="small muted">verplant von ${eur(budget)} (aktive Events)</div>
          <div class="progress ${budget && planned > budget ? 'over' : ''}" style="flex:none;margin-top:auto"><div style="width:${budget ? Math.min(100, (planned / budget) * 100) : 0}%"></div></div>
        </section>
      </div>`;
  }

  // ====================================================================
  // Eventplanung – Übersicht
  // ====================================================================
  function renderEvents() {
    const t = today();
    const q = ui.eventSearch.trim().toLowerCase();
    const list = state.events.filter((e) => {
      if (ui.eventFilter === 'aktiv' && !isActive(e)) return false;
      if (ui.eventFilter === 'archiv' && isActive(e)) return false;
      if (q && !`${e.title} ${e.type} ${locationName(e)} ${e.description}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort(byDate);
    if (ui.eventFilter === 'archiv') list.reverse();

    app.innerHTML = `
      <div class="page-head">
        <div><h1>Eventplanung</h1><p>Alle Events, die du planst – klick auf eine Karte zum Bearbeiten.</p></div>
        <div class="actions"><button class="btn primary" data-a="new-event">+ Neues Event</button></div>
      </div>
      <div class="toolbar">
        <div class="segmented">${[['aktiv', 'Aktiv'], ['archiv', 'Abgeschlossen & abgesagt'], ['alle', 'Alle']].map(([k, l]) => `<button data-a="event-filter" data-f="${k}" class="${ui.eventFilter === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <input type="search" id="eventSearch" placeholder="Suchen…" value="${esc(ui.eventSearch)}">
      </div>
      <div class="event-grid">
        ${list.map((e) => {
          const cover = e.mood[0]?.src;
          const total = e.tasks.length, done = total - openTasks(e);
          const days = e.date ? daysUntil(e.date) : null;
          return `<a class="card event-card" href="#/event/${e.id}">
            <div class="cover ${cover ? '' : 'empty'}" style="${cover ? `background-image:url('${esc(safeUrl(cover))}')` : ''}">${cover ? '' : esc(e.type)}</div>
            <div class="body">
              <div style="display:flex;gap:.4rem;flex-wrap:wrap">${badge(e.status, EVENT_STATUS_CLS[e.status])}${days !== null && days >= 0 && isActive(e) ? badge(days === 0 ? 'heute' : 'in ' + days + ' Tagen') : ''}</div>
              <h3>${esc(e.title)}</h3>
              <div class="meta"><span>${e.date ? fmtLong(e.date) : 'Datum offen'}</span>${locationName(e) ? `<span>${esc(locationName(e))}</span>` : ''}${expectedGuests(e) ? `<span>${expectedGuests(e)} Gäste</span>` : ''}</div>
              <div class="foot">${total ? `<div class="progress"><div style="width:${(done / total) * 100}%"></div></div><span class="small muted">${done}/${total}</span>` : '<span class="small muted">Keine Aufgaben</span>'}</div>
            </div>
          </a>`;
        }).join('')}
        <button class="add-card" data-a="new-event">+ Neues Event planen</button>
      </div>`;
    const s = $('#eventSearch');
    s.addEventListener('input', () => {
      ui.eventSearch = s.value;
      const pos = s.selectionStart;
      renderEvents();
      const n = $('#eventSearch'); n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  function newEvent(preset = {}) {
    openForm({
      title: 'Neues Event',
      saveLabel: 'Anlegen',
      fields: [
        { name: 'title', label: 'Name des Events', required: true, full: true, placeholder: 'z. B. Matcha Morning Club' },
        { name: 'date', label: 'Datum (optional)', type: 'date' },
        { name: 'type', label: 'Art', type: 'select', options: EVENT_TYPES },
      ],
      values: { type: 'Community Event', ...preset },
      onSave: (d) => {
        const e = normalizeEvent({ ...d, status: 'Idee' });
        state.events.push(e); save();
        location.hash = '#/event/' + e.id;
      },
    });
  }

  // ====================================================================
  // Event bearbeiten
  // ====================================================================
  function renderEvent(id) {
    const e = eventById(id);
    if (!e) { app.innerHTML = `<div class="card empty">Event nicht gefunden.<br><br><a class="btn" href="#/events">Zur Eventplanung</a></div>`; return; }
    const tabs = [
      ['overview', 'Überblick'],
      ['ideas', `Ideen & Moodboard${e.mood.length ? ' · ' + e.mood.length : ''}`],
      ['budget', 'Budget'],
      ['tasks', `Aufgaben${openTasks(e) ? ' · ' + openTasks(e) : ''}`],
      ['guests', `Gäste${e.guests.length ? ' · ' + guestsYes(e) : ''}`],
    ];
    app.innerHTML = `
      <a class="back" href="#/events">← Eventplanung</a>
      <div class="page-head" style="margin-bottom:0">
        <div style="flex:1;min-width:240px">
          <input class="title-input" id="evTitle" value="${esc(e.title)}" aria-label="Titel">
          <p>${e.date ? fmtLong(e.date) : 'Datum offen'}${locationName(e) ? ' · ' + esc(locationName(e)) : ''}</p>
        </div>
        <div class="actions">
          <select id="evStatus" style="width:auto" aria-label="Status">${opts(EVENT_STATUS, e.status)}</select>
          <button class="btn" data-a="dup-event" data-id="${e.id}">Duplizieren</button>
          <button class="btn danger" data-a="del-event" data-id="${e.id}">Löschen</button>
        </div>
      </div>
      <div class="tabs">${tabs.map(([k, l]) => `<button data-a="event-tab" data-tab="${k}" class="${ui.eventTab === k ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div id="tab"></div>`;

    $('#evTitle').addEventListener('input', (ev) => { e.title = ev.target.value; save(); });
    $('#evStatus').addEventListener('change', (ev) => { e.status = ev.target.value; save(); toast('Status: ' + e.status); });
    const body = $('#tab');
    ({ overview: tabOverview, ideas: tabIdeas, budget: tabBudget, tasks: tabTasks, guests: tabGuests }[ui.eventTab] || tabOverview)(e, body);
  }

  function tabOverview(e, body) {
    const loc = locById(e.locationId);
    const partners = [...new Set(e.costs.map((c) => c.partnerId).filter(Boolean))].map(partnerById).filter(Boolean);
    body.innerHTML = `
      <div class="grid main-side">
        <div class="stack">
          <section class="card">
            <h2>Eckdaten</h2>
            <div class="form-grid">
              <label class="field">Datum<input type="date" data-bind="date" value="${esc(e.date)}"></label>
              <label class="field">Art<select data-bind="type">${opts(EVENT_TYPES.includes(e.type) ? EVENT_TYPES : [...EVENT_TYPES, e.type], e.type)}</select></label>
              <label class="field">Beginn<input type="time" data-bind="start" value="${esc(e.start)}"></label>
              <label class="field">Ende<input type="time" data-bind="end" value="${esc(e.end)}"></label>
              <label class="field">Teilnehmer (geplant)<input type="number" min="0" data-bind="participants" value="${esc(e.participants)}"></label>
              <label class="field">Max. Plätze<input type="number" min="0" data-bind="capacity" value="${esc(e.capacity)}"></label>
              <label class="field">Preis pro Person (€)<input type="number" min="0" step="0.5" data-bind="price" value="${esc(e.price)}"></label>
              <label class="field">Budget gesamt (€)<input type="number" min="0" step="10" data-bind="budget" value="${esc(e.budget)}"></label>
            </div>
          </section>
          <section class="card">
            <h2>Wo findet es statt?</h2>
            <div class="form-grid">
              <label class="field full">Location aus Stammdaten
                <select data-bind="locationId"><option value="">– noch offen / andere –</option>${opts(state.locations.map((l) => [l.id, l.name]), e.locationId)}</select>
              </label>
              <label class="field full">Oder freie Angabe / Notiz zum Ort<input data-bind="locationNote" value="${esc(e.locationNote)}" placeholder="z. B. Garten von Freunden, Adresse folgt"></label>
            </div>
            <div class="add-row"><button class="btn sm" data-a="new-location-for" data-id="${e.id}">+ Neue Location anlegen</button></div>
          </section>
          <section class="card">
            <h2>Beschreibung</h2>
            <textarea data-bind="description" rows="5" placeholder="Worum geht es? Konzept, Ablauf, Zielgruppe …">${esc(e.description)}</textarea>
          </section>
        </div>
        <div class="stack">
          <section class="card" id="evSummary"></section>
          ${loc ? `<section class="card">
            <div class="card-head"><h2>${esc(loc.name)}</h2>${badge(loc.status, LOC_STATUS_CLS[loc.status])}</div>
            <div class="small muted stack" style="gap:.2rem">
              ${loc.address ? `<div>📍 ${esc(loc.address)}</div>` : ''}
              ${loc.capacity ? `<div>👥 bis ${esc(loc.capacity)} Personen</div>` : ''}
              ${loc.priceInfo ? `<div>💶 ${esc(loc.priceInfo)}</div>` : ''}
              ${loc.contact || loc.phone ? `<div>☎ ${esc([loc.contact, loc.phone].filter(Boolean).join(' · '))}</div>` : ''}
            </div>
            ${num(loc.capacity) && expectedGuests(e) > num(loc.capacity) ? '<p class="overdue small" style="margin:.6rem 0 0">Mehr Gäste geplant als die Location fasst!</p>' : ''}
            <div class="add-row"><button class="btn sm" data-a="edit-location" data-id="${loc.id}">Location bearbeiten</button></div>
          </section>` : ''}
          <section class="card">
            <h2>Partner</h2>
            ${partners.length ? `<ul class="list">${partners.map((p) => `<li><span class="grow">${esc(p.name)}</span>${badge(p.category)}</li>`).join('')}</ul>`
              : '<p class="muted small">Partner verknüpfst du im Tab „Budget“ mit den Kostenposten.</p>'}
          </section>
        </div>
      </div>`;
    const summary = () => {
      const exp = expectedGuests(e), rev = exp * num(e.price), cost = plannedCosts(e);
      $('#evSummary').innerHTML = `
        <h2>Auf einen Blick</h2>
        <ul class="list">
          <li><span class="grow muted">Gäste geplant</span><strong>${exp || '–'}${num(e.capacity) ? ' / ' + num(e.capacity) : ''}</strong></li>
          <li><span class="grow muted">Zusagen</span><strong>${guestsYes(e)}</strong></li>
          <li><span class="grow muted">Einnahmen erwartet</span><strong>${eur(rev)}</strong></li>
          <li><span class="grow muted">Kosten geplant</span><strong class="${num(e.budget) && cost > num(e.budget) ? 'neg' : ''}">${eur(cost)}${num(e.budget) ? ' / ' + eur(num(e.budget)) : ''}</strong></li>
          <li><span class="grow muted">Ergebnis</span><strong class="${rev - cost < 0 ? 'neg' : ''}">${eur(rev - cost)}</strong></li>
          <li><span class="grow muted">Offene Aufgaben</span><strong>${openTasks(e)}</strong></li>
        </ul>`;
    };
    summary();
    bind(body, e, (key) => {
      if (key === 'locationId') return renderEvent(e.id);
      summary();
    });
  }

  function tabIdeas(e, body) {
    body.innerHTML = `
      <div class="grid cols-2">
        <section class="card">
          <h2>Ideen</h2>
          <div class="idea-list">${e.ideas.map((i) => `<div class="idea"><span class="text">${esc(i.text)}</span><button class="x" data-a="del-idea" data-id="${i.id}" title="Entfernen">✕</button></div>`).join('') || '<p class="muted small">Sammle hier spontane Ideen – Deko, Menü, Ablauf, Musik …</p>'}</div>
          <form class="add-row" id="ideaForm"><input name="text" placeholder="Neue Idee …" required><button class="btn primary">Hinzufügen</button></form>
        </section>
        <section class="card">
          <h2>Notizen</h2>
          <textarea data-bind="notes" rows="9" placeholder="Freie Notizen, Menü, Ablaufplan …">${esc(e.notes)}</textarea>
          <div class="autosave-note">Wird automatisch gespeichert.</div>
        </section>
      </div>
      <section class="card" style="margin-top:1rem">
        <div class="card-head"><h2>Moodboard</h2><span class="small muted">${e.mood.length} Bilder</span></div>
        <div class="dropzone" id="drop">
          <div>Bilder hierher ziehen oder</div>
          <div class="row">
            <label class="btn primary">Bilder auswählen<input type="file" accept="image/*" multiple id="moodFile" class="hidden"></label>
          </div>
          <form class="row" id="moodUrl"><input name="url" type="url" placeholder="… oder Bild-Link einfügen (https://…)"><button class="btn">Link hinzufügen</button></form>
        </div>
        ${e.mood.length ? `<div class="mood">${e.mood.map((m) => `
          <figure><img src="${esc(safeUrl(m.src))}" alt="${esc(m.caption)}" data-a="zoom" loading="lazy">
          <button class="x" data-a="del-mood" data-id="${m.id}" title="Entfernen">✕</button>
          <figcaption><input data-mood-caption="${m.id}" value="${esc(m.caption)}" placeholder="Beschriftung …"></figcaption></figure>`).join('')}</div>` : ''}
      </section>`;

    bind(body, e);
    $('#ideaForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const text = ev.target.text.value.trim(); if (!text) return;
      e.ideas.push({ id: uid(), text }); save(); renderEvent(e.id);
      $('#ideaForm input').focus();
    });
    const addFiles = async (files) => {
      const imgs = [...files].filter((f) => f.type.startsWith('image/'));
      if (!imgs.length) return;
      toast('Bilder werden hinzugefügt …');
      for (const f of imgs) e.mood.push({ id: uid(), src: await fileToDataUrl(f), caption: '' });
      save(); renderEvent(e.id); toast(`${imgs.length} Bild(er) hinzugefügt`);
    };
    $('#moodFile').addEventListener('change', (ev) => addFiles(ev.target.files));
    const drop = $('#drop');
    drop.addEventListener('dragover', (ev) => { ev.preventDefault(); drop.classList.add('drag'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
    drop.addEventListener('drop', (ev) => { ev.preventDefault(); drop.classList.remove('drag'); addFiles(ev.dataTransfer.files); });
    $('#moodUrl').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const src = safeUrl(ev.target.url.value);
      if (!src) return toast('Bitte einen gültigen Bild-Link einfügen');
      e.mood.push({ id: uid(), src, caption: '' }); save(); renderEvent(e.id);
    });
    $$('[data-mood-caption]', body).forEach((inp) => inp.addEventListener('input', () => {
      const m = e.mood.find((x) => x.id === inp.dataset.moodCaption); if (m) { m.caption = inp.value; save(); }
    }));
  }

  function tabBudget(e, body) {
    const planned = plannedCosts(e), actual = actualCosts(e), budget = num(e.budget);
    const exp = expectedGuests(e), rev = exp * num(e.price);
    const partnerOpts = [['', '–'], ...state.partners.map((p) => [p.id, p.name])];
    body.innerHTML = `
      <div class="kv">
        <div class="card"><div class="v">${budget ? eur(budget) : '–'}</div><div class="k">Budget</div></div>
        <div class="card"><div class="v ${budget && planned > budget ? 'neg' : ''}">${eur(planned)}</div><div class="k">Geplant${budget ? ` · ${Math.round((planned / budget) * 100)} %` : ''}</div></div>
        <div class="card"><div class="v">${eur(actual)}</div><div class="k">Tatsächlich</div></div>
        <div class="card"><div class="v">${eur(rev)}</div><div class="k">Einnahmen (${exp} × ${eur(num(e.price))})</div></div>
        <div class="card"><div class="v ${rev - Math.max(planned, actual) < 0 ? 'neg' : ''}">${eur(rev - Math.max(planned, actual))}</div><div class="k">Ergebnis</div></div>
      </div>
      ${budget ? `<div class="progress ${planned > budget ? 'over' : ''}" style="margin-bottom:1rem"><div style="width:${Math.min(100, (planned / budget) * 100)}%"></div></div>` : ''}
      <section class="card">
        ${e.costs.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Posten</th><th>Partner</th><th class="num">Geplant €</th><th class="num">Tatsächlich €</th><th>Bezahlt</th><th></th></tr></thead>
          <tbody>${e.costs.map((c) => `<tr data-cid="${c.id}">
            <td style="min-width:160px"><input data-f="label" value="${esc(c.label)}" aria-label="Posten"></td>
            <td style="min-width:150px"><select data-f="partnerId" aria-label="Partner">${opts(partnerOpts, c.partnerId)}</select></td>
            <td style="width:130px"><input data-f="planned" type="number" step="0.01" value="${esc(c.planned)}" style="text-align:right" aria-label="Geplant"></td>
            <td style="width:130px"><input data-f="actual" type="number" step="0.01" value="${esc(c.actual)}" style="text-align:right" aria-label="Tatsächlich"></td>
            <td style="width:70px;text-align:center"><input type="checkbox" data-f="paid" ${c.paid ? 'checked' : ''} aria-label="Bezahlt"></td>
            <td style="width:40px"><button class="x" data-a="del-cost" data-id="${c.id}" title="Entfernen">✕</button></td>
          </tr>`).join('')}</tbody>
          <tfoot><tr><td colspan="2">Summe</td><td class="num">${eur(planned)}</td><td class="num">${eur(actual)}</td><td colspan="2"></td></tr></tfoot>
        </table></div>` : '<div class="empty">Noch keine Kosten geplant.</div>'}
        <form class="add-row" id="costForm">
          <input name="label" placeholder="Posten, z. B. Blumen" required>
          <select name="partnerId" aria-label="Partner">${opts(partnerOpts, '')}</select>
          <input name="planned" type="number" step="0.01" class="narrow" placeholder="Geplant €" aria-label="Geplant">
          <button class="btn primary">+ Posten</button>
        </form>
        ${e.costs.length === 0 ? `<div class="add-row"><button class="btn sm" data-a="cost-template" data-id="${e.id}">Typische Posten einfügen</button></div>` : ''}
      </section>`;

    $$('tr[data-cid] [data-f]', body).forEach((el) => el.addEventListener('change', () => {
      const c = e.costs.find((x) => x.id === el.closest('tr').dataset.cid); if (!c) return;
      c[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value;
      save(); renderEvent(e.id);
    }));
    $('#costForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = ev.target;
      e.costs.push({ id: uid(), label: f.label.value.trim(), partnerId: f.partnerId.value, planned: f.planned.value, actual: '', paid: false });
      save(); renderEvent(e.id); $('#costForm input').focus();
    });
  }

  function tabTasks(e, body) {
    const t = today();
    const sorted = [...e.tasks].sort((a, b) => (a.done - b.done) || (a.due || '9999').localeCompare(b.due || '9999'));
    body.innerHTML = `
      <section class="card">
        ${sorted.map((k) => `<div class="task ${k.done ? 'done' : ''}" data-tid="${k.id}">
          <input type="checkbox" data-f="done" ${k.done ? 'checked' : ''} aria-label="Erledigt">
          <input class="text" data-f="text" value="${esc(k.text)}" aria-label="Aufgabe">
          <input type="date" data-f="due" value="${esc(k.due)}" class="${!k.done && k.due && k.due < t ? 'overdue' : ''}" aria-label="Fällig am">
          <button class="x" data-a="del-task" data-id="${k.id}" title="Entfernen">✕</button></div>`).join('') || '<div class="empty">Noch keine Aufgaben.</div>'}
        <form class="add-row" id="taskForm">
          <input name="text" placeholder="Neue Aufgabe …" required>
          <input name="due" type="date" class="narrow" style="flex-basis:160px" aria-label="Fällig am">
          <button class="btn primary">+ Aufgabe</button>
        </form>
        ${e.tasks.length === 0 ? `<div class="add-row"><button class="btn sm" data-a="task-template" data-id="${e.id}">Standard-Checkliste einfügen${e.date ? '' : ' (erst Datum setzen für Fälligkeiten)'}</button></div>` : ''}
      </section>`;
    $$('.task [data-f]', body).forEach((el) => el.addEventListener('change', () => {
      const k = e.tasks.find((x) => x.id === el.closest('.task').dataset.tid); if (!k) return;
      k[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value;
      save(); renderEvent(e.id);
    }));
    $('#taskForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      e.tasks.push({ id: uid(), text: ev.target.text.value.trim(), due: ev.target.due.value, done: false });
      save(); renderEvent(e.id); $('#taskForm input').focus();
    });
  }

  function tabGuests(e, body) {
    const sum = (r) => e.guests.filter((g) => g.rsvp === r).reduce((s, g) => s + (num(g.count) || 1), 0);
    const diets = e.guests.filter((g) => g.rsvp !== 'abgesagt' && g.diet);
    body.innerHTML = `
      <div class="toolbar">${badge(sum('zugesagt') + ' zugesagt', 'sage')}${badge(sum('offen') + ' offen', 'sand')}${badge(sum('abgesagt') + ' abgesagt')}${num(e.capacity) ? badge(Math.max(0, num(e.capacity) - sum('zugesagt')) + ' Plätze frei', 'rose') : ''}</div>
      <section class="card">
        ${e.guests.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Kontakt</th><th>Pers.</th><th>Rückmeldung</th><th>Ernährung / Allergien</th><th></th></tr></thead>
          <tbody>${e.guests.map((g) => `<tr data-gid="${g.id}">
            <td style="min-width:140px"><input data-f="name" value="${esc(g.name)}" aria-label="Name"></td>
            <td style="min-width:150px"><input data-f="contact" value="${esc(g.contact)}" placeholder="Insta / Tel. / Mail" aria-label="Kontakt"></td>
            <td style="width:80px"><input data-f="count" type="number" min="1" value="${esc(g.count || 1)}" aria-label="Personen"></td>
            <td style="width:140px"><select data-f="rsvp" aria-label="Rückmeldung">${opts(RSVP, g.rsvp)}</select></td>
            <td style="min-width:160px"><input data-f="diet" value="${esc(g.diet)}" placeholder="z. B. vegan" aria-label="Ernährung"></td>
            <td style="width:40px"><button class="x" data-a="del-guest" data-id="${g.id}" title="Entfernen">✕</button></td></tr>`).join('')}</tbody></table></div>`
          : '<div class="empty">Noch keine Gäste eingetragen.</div>'}
        <form class="add-row" id="guestForm"><input name="name" placeholder="Name" required><input name="count" type="number" min="1" value="1" class="narrow" aria-label="Personen"><button class="btn primary">+ Gast</button></form>
      </section>
      ${diets.length ? `<section class="card" style="margin-top:1rem"><h2>Für die Küche</h2><ul class="list">${diets.map((g) => `<li><span class="grow">${esc(g.name)}</span>${esc(g.diet)}</li>`).join('')}</ul></section>` : ''}`;
    $$('tr[data-gid] [data-f]', body).forEach((el) => el.addEventListener('change', () => {
      const g = e.guests.find((x) => x.id === el.closest('tr').dataset.gid); if (!g) return;
      g[el.dataset.f] = el.value; save(); renderEvent(e.id);
    }));
    $('#guestForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      e.guests.push({ id: uid(), name: ev.target.name.value.trim(), contact: '', count: Math.max(1, num(ev.target.count.value)), rsvp: 'offen', diet: '' });
      save(); renderEvent(e.id); $('#guestForm input').focus();
    });
  }

  // ====================================================================
  // Stammdaten
  // ====================================================================
  const LOC_FIELDS = [
    { name: 'name', label: 'Name', required: true, full: true },
    { name: 'address', label: 'Adresse', full: true },
    { name: 'capacity', label: 'Kapazität (Personen)', type: 'number', min: 0 },
    { name: 'priceInfo', label: 'Preis / Konditionen', placeholder: 'z. B. 400 € pro Abend' },
    { name: 'status', label: 'Status', type: 'select', options: LOC_STATUS },
    { name: 'contact', label: 'Ansprechpartner:in' },
    { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'email', label: 'E-Mail', type: 'email' },
    { name: 'website', label: 'Website' },
    { name: 'instagram', label: 'Instagram', placeholder: '@…' },
    { name: 'image', label: 'Foto', type: 'image', full: true },
    { name: 'notes', label: 'Notizen', type: 'textarea', full: true, placeholder: 'Licht, Küche, Ausstattung, Vor- & Nachteile …' },
  ];
  const PARTNER_FIELDS = [
    { name: 'name', label: 'Unternehmen', required: true, full: true },
    { name: 'category', label: 'Kategorie', type: 'select', options: PARTNER_CATS },
    { name: 'rating', label: 'Bewertung', type: 'select', options: [['0', '–'], ['1', '★'], ['2', '★★'], ['3', '★★★'], ['4', '★★★★'], ['5', '★★★★★']] },
    { name: 'contact', label: 'Ansprechpartner:in' },
    { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'email', label: 'E-Mail', type: 'email' },
    { name: 'website', label: 'Website' },
    { name: 'instagram', label: 'Instagram', placeholder: '@…' },
    { name: 'priceInfo', label: 'Preise / Konditionen' },
    { name: 'notes', label: 'Notizen', type: 'textarea', full: true },
  ];

  function editLocation(id, after) {
    const l = id ? locById(id) : null;
    openForm({
      title: l ? 'Location bearbeiten' : 'Neue Location', fields: LOC_FIELDS, values: l || { status: 'In Prüfung' },
      onSave: (d) => {
        if (l) Object.assign(l, d); else { const n = { id: uid(), ...d }; state.locations.push(n); after && after(n); }
        save(); route(); toast('Location gespeichert');
      },
      onDelete: l ? () => {
        state.locations = state.locations.filter((x) => x.id !== l.id);
        state.events.forEach((e) => { if (e.locationId === l.id) { e.locationId = ''; e.locationNote = e.locationNote || l.name; } });
        save(); route(); toast('Location gelöscht');
      } : null,
    });
  }
  function editPartner(id) {
    const p = id ? partnerById(id) : null;
    openForm({
      title: p ? 'Partner bearbeiten' : 'Neuer Partner', fields: PARTNER_FIELDS,
      values: p || { category: ui.partnerCat !== 'alle' ? ui.partnerCat : 'Catering', rating: '0' },
      onSave: (d) => {
        if (p) Object.assign(p, d); else state.partners.push({ id: uid(), ...d });
        save(); route(); toast('Partner gespeichert');
      },
      onDelete: p ? () => {
        state.partners = state.partners.filter((x) => x.id !== p.id);
        state.events.forEach((e) => e.costs.forEach((c) => { if (c.partnerId === p.id) c.partnerId = ''; }));
        save(); route(); toast('Partner gelöscht');
      } : null,
    });
  }

  const contactLines = (x) => [
    x.contact && `<div>${esc(x.contact)}</div>`,
    x.phone && `<div><a href="tel:${esc(x.phone)}" data-stop>${esc(x.phone)}</a></div>`,
    x.email && `<div><a href="mailto:${esc(x.email)}" data-stop>${esc(x.email)}</a></div>`,
    safeUrl(x.website) && `<div><a href="${esc(safeUrl(x.website))}" target="_blank" rel="noopener" data-stop>Website ↗</a></div>`,
    x.instagram && `<div><a href="${esc(instaUrl(x.instagram))}" target="_blank" rel="noopener" data-stop>${esc(x.instagram.startsWith('@') ? x.instagram : '@' + x.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, ''))} ↗</a></div>`,
  ].filter(Boolean).join('');

  function renderStammdaten() {
    const q = ui.stammSearch.trim().toLowerCase();
    const match = (x) => !q || Object.values(x).some((v) => typeof v === 'string' && !v.startsWith('data:') && v.toLowerCase().includes(q));
    const isLoc = ui.stammTab === 'locations';
    let content;
    if (isLoc) {
      const list = state.locations.filter(match).sort((a, b) => LOC_STATUS.indexOf(a.status) - LOC_STATUS.indexOf(b.status) || a.name.localeCompare(b.name));
      content = `<div class="entity-grid">${list.map((l) => {
        const used = state.events.filter((e) => e.locationId === l.id);
        return `<div class="card entity" data-a="edit-location" data-id="${l.id}" tabindex="0">
          ${l.image ? `<div class="post-thumb" style="width:100%;height:140px;border-radius:10px;background-image:url('${esc(safeUrl(l.image))}')"></div>` : ''}
          <div class="top"><h3>${esc(l.name)}</h3>${badge(l.status, LOC_STATUS_CLS[l.status])}</div>
          <div class="lines">
            ${l.address ? `<div>📍 ${esc(l.address)}</div>` : ''}
            ${l.capacity ? `<div>👥 bis ${esc(l.capacity)} Personen</div>` : ''}
            ${l.priceInfo ? `<div>💶 ${esc(l.priceInfo)}</div>` : ''}
            ${contactLines(l)}
          </div>
          ${used.length ? `<div class="small muted">Genutzt für: ${used.map((e) => esc(e.title)).join(', ')}</div>` : ''}
        </div>`;
      }).join('')}<button class="add-card" style="min-height:160px" data-a="new-location">+ Location hinzufügen</button></div>`;
    } else {
      const list = state.partners.filter((p) => (ui.partnerCat === 'alle' || p.category === ui.partnerCat) && match(p)).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
      const cats = [...new Set(state.partners.map((p) => p.category))];
      content = `
        <div class="toolbar"><div class="segmented">${['alle', ...PARTNER_CATS.filter((c) => cats.includes(c))].map((c) => `<button data-a="partner-cat" data-c="${esc(c)}" class="${ui.partnerCat === c ? 'active' : ''}">${c === 'alle' ? 'Alle' : esc(c)}</button>`).join('')}</div></div>
        <div class="entity-grid">${list.map((p) => {
          const used = state.events.filter((e) => e.costs.some((c) => c.partnerId === p.id));
          return `<div class="card entity" data-a="edit-partner" data-id="${p.id}" tabindex="0">
            <div class="top"><h3>${esc(p.name)}</h3>${badge(p.category, 'rose')}</div>
            ${num(p.rating) ? `<div class="stars">${'★'.repeat(num(p.rating))}<span class="muted">${'★'.repeat(5 - num(p.rating))}</span></div>` : ''}
            <div class="lines">${p.priceInfo ? `<div>💶 ${esc(p.priceInfo)}</div>` : ''}${contactLines(p)}</div>
            ${p.notes ? `<div class="small muted ellipsis">${esc(p.notes)}</div>` : ''}
            ${used.length ? `<div class="small muted">Gebucht für: ${used.map((e) => esc(e.title)).join(', ')}</div>` : ''}
          </div>`;
        }).join('')}<button class="add-card" style="min-height:160px" data-a="new-partner">+ Partner hinzufügen</button></div>`;
    }
    app.innerHTML = `
      <div class="page-head">
        <div><h1>Stammdaten</h1><p>Locations und Unternehmen, mit denen du planst.</p></div>
        <div class="actions"><button class="btn primary" data-a="${isLoc ? 'new-location' : 'new-partner'}">+ ${isLoc ? 'Location' : 'Partner'}</button></div>
      </div>
      <div class="tabs" style="margin-top:0">
        <button data-a="stamm-tab" data-tab="locations" class="${isLoc ? 'active' : ''}">Locations · ${state.locations.length}</button>
        <button data-a="stamm-tab" data-tab="partners" class="${!isLoc ? 'active' : ''}">Partner & Dienstleister · ${state.partners.length}</button>
      </div>
      <div class="toolbar"><input type="search" id="stammSearch" placeholder="Suchen…" value="${esc(ui.stammSearch)}"></div>
      ${content}`;
    const s = $('#stammSearch');
    s.addEventListener('input', () => {
      ui.stammSearch = s.value; const pos = s.selectionStart;
      renderStammdaten(); const n = $('#stammSearch'); n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  // ====================================================================
  // CI & Brand
  // ====================================================================
  function renderCI() {
    const b = state.brand;
    const area = (key, label, ph, rows = 3) => `<label class="field">${label}<textarea data-bind="${key}" rows="${rows}" placeholder="${esc(ph)}">${esc(b[key])}</textarea></label>`;
    app.innerHTML = `
      <div class="page-head">
        <div><h1>CI & Brand</h1><p>Alles, was Azakï's Table ausmacht – an einem Ort. Wird automatisch gespeichert.</p></div>
      </div>
      <div class="grid main-side">
        <div class="stack">
          <section class="card stack">
            <h2>Markenkern</h2>
            ${area('claim', 'Claim / Kurzbeschreibung', 'Ein Satz, der beschreibt, wer ihr seid', 2)}
            ${area('story', 'Über uns / Story', 'Die längere Beschreibung', 5)}
            ${area('vision', 'Vision', 'Wo soll Azakï\'s Table hin?')}
            ${area('mission', 'Mission', 'Was tut ihr jeden Tag dafür?')}
          </section>
          <section class="card stack">
            <h2>Positionierung</h2>
            ${area('usp', 'USP – was macht uns einzigartig?', 'z. B. Community statt Café, kuratierte Partner, …', 4)}
            ${area('audience', 'Zielgruppe', 'Wen sprechen wir an?')}
            ${area('values', 'Werte', 'z. B. clean, ehrlich, gemeinschaftlich')}
          </section>
          <section class="card stack">
            <h2>Sprache & Tonalität</h2>
            ${area('tone', 'Tonalität', 'Wie klingen wir? Du/Sie, Sprache, Emojis …')}
            <div class="grid cols-2">${area('dos', 'Do’s', 'Was passt zu uns', 4)}${area('donts', 'Don’ts', 'Was passt nicht', 4)}</div>
            ${area('hashtags', 'Standard-Hashtags', '#azakistable …', 2)}
          </section>
        </div>
        <div class="stack">
          <section class="card">
            <h2>Logo</h2>
            <div class="ci-logo"><img src="assets/logo.png" alt="Azakï's Table Logo"></div>
            <div class="add-row"><a class="btn sm" href="assets/logo.png" download="azakis-table-logo.png">Logo herunterladen</a></div>
          </section>
          <section class="card">
            <div class="card-head"><h2>Farben</h2><button class="btn sm" data-a="add-color">+ Farbe</button></div>
            <div class="swatches">${b.colors.map((c) => `
              <div class="swatch" data-cid="${c.id}">
                <div class="chip" style="background:${esc(c.hex)}"><input type="color" data-c="hex" value="${esc(/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000000')}" aria-label="Farbe wählen"></div>
                <div class="info">
                  <div class="row"><input data-c="name" value="${esc(c.name)}" aria-label="Name"><button class="x" data-a="del-color" data-id="${c.id}" title="Entfernen">✕</button></div>
                  <input class="hex" data-c="hexText" value="${esc(c.hex.toUpperCase())}" aria-label="Hex-Code">
                  <input data-c="usage" value="${esc(c.usage || '')}" placeholder="Verwendung" aria-label="Verwendung" style="font-size:.78rem;color:var(--muted)">
                </div>
              </div>`).join('')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h2>Schriften</h2><button class="btn sm" data-a="add-font">+ Schrift</button></div>
            <ul class="list">${b.fonts.map((f) => `<li data-fid="${f.id}"><div class="grow stack" style="gap:.2rem">
              <input data-fn="name" value="${esc(f.name)}" aria-label="Schriftname" style="font-weight:600">
              <input data-fn="usage" value="${esc(f.usage)}" placeholder="Wofür?" aria-label="Verwendung" class="small"></div>
              <button class="x" data-a="del-font" data-id="${f.id}" title="Entfernen">✕</button></li>`).join('')}</ul>
            <p class="font-sample" style="margin:.75rem 0 0">Aa Bb Cc – Inter</p>
          </section>
          <section class="card">
            <h2>Weitere Notizen</h2>
            <textarea data-bind="notes" rows="5" placeholder="Bildsprache, Fotostil, Verpackung, Partner-Richtlinien …">${esc(b.notes)}</textarea>
          </section>
        </div>
      </div>`;
    bind(app, b);
    $$('.swatch', app).forEach((sw) => {
      const c = b.colors.find((x) => x.id === sw.dataset.cid);
      const chip = $('.chip', sw), hexText = $('[data-c=hexText]', sw), picker = $('[data-c=hex]', sw);
      picker.addEventListener('input', () => { c.hex = picker.value.toUpperCase(); chip.style.background = c.hex; hexText.value = c.hex; save(); });
      hexText.addEventListener('change', () => {
        let v = hexText.value.trim(); if (!v.startsWith('#')) v = '#' + v;
        if (/^#[0-9a-f]{6}$/i.test(v)) { c.hex = v.toUpperCase(); chip.style.background = c.hex; picker.value = c.hex; hexText.value = c.hex; save(); }
        else { hexText.value = c.hex; toast('Bitte Hex-Code wie #FFFDF3 eingeben'); }
      });
      $('[data-c=name]', sw).addEventListener('input', (ev) => { c.name = ev.target.value; save(); });
      $('[data-c=usage]', sw).addEventListener('input', (ev) => { c.usage = ev.target.value; save(); });
    });
    $$('[data-fid]', app).forEach((li) => {
      const f = b.fonts.find((x) => x.id === li.dataset.fid);
      $$('[data-fn]', li).forEach((inp) => inp.addEventListener('input', () => { f[inp.dataset.fn] = inp.value; save(); }));
    });
  }

  // ====================================================================
  // Social Media
  // ====================================================================
  function editPost(id, preset = {}) {
    const p = id ? state.social.posts.find((x) => x.id === id) : null;
    openForm({
      title: p ? 'Post bearbeiten' : 'Neuen Post planen',
      fields: [
        { name: 'date', label: 'Datum', type: 'date' },
        { name: 'time', label: 'Uhrzeit', type: 'time' },
        { name: 'format', label: 'Format', type: 'select', options: POST_FORMATS },
        { name: 'status', label: 'Status', type: 'select', options: POST_STATUS },
        { name: 'eventId', label: 'Zu Event (optional)', type: 'select', options: [['', '–'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], full: true },
        { name: 'image', label: 'Bild / Cover', type: 'image', full: true },
        { name: 'caption', label: 'Caption', type: 'textarea', rows: 5, full: true },
        { name: 'hashtags', label: 'Hashtags', type: 'textarea', rows: 2, full: true },
        { name: 'notes', label: 'Interne Notizen', type: 'textarea', rows: 2, full: true, placeholder: 'Shotlist, Musik, Kooperation …' },
      ],
      values: p || { format: 'Post', status: 'Idee', date: today(), time: '18:00', hashtags: state.brand.hashtags, ...preset },
      onSave: (d) => {
        if (p) Object.assign(p, d); else state.social.posts.push({ id: uid(), ...d });
        save(); route(); toast('Post gespeichert');
      },
      onDelete: p ? () => { state.social.posts = state.social.posts.filter((x) => x.id !== p.id); save(); route(); toast('Post gelöscht'); } : null,
    });
  }

  function renderSocial() {
    const s = state.social, t = today();
    const handle = s.handle.replace(/^@/, '');
    const upcoming = s.posts.filter((p) => p.status !== 'Veröffentlicht').sort((a, b) => ((a.date || '9999') + (a.time || '')).localeCompare((b.date || '9999') + (b.time || '')));
    const published = s.posts.filter((p) => p.status === 'Veröffentlicht').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const feed = [...s.posts].filter((p) => p.format !== 'Story').sort((a, b) => ((b.date || '9999') + (b.time || '')).localeCompare((a.date || '9999') + (a.time || '')));
    const row = (p) => {
      const ev = eventById(p.eventId);
      return `<li class="post-row" data-a="edit-post" data-id="${p.id}">
        <div class="post-thumb" style="${p.image ? `background-image:url('${esc(safeUrl(p.image))}')` : ''}"></div>
        <div class="grow"><div class="ellipsis"><strong>${esc(p.caption?.split('\n')[0] || 'Ohne Text')}</strong></div>
        <div class="small muted">${p.date ? `<span class="${p.date < t && p.status !== 'Veröffentlicht' ? 'overdue' : ''}">${fmtLong(p.date)}</span>` : 'Ohne Datum'}${p.time ? ' · ' + esc(p.time) : ''} · ${esc(p.format)}${ev ? ' · ' + esc(ev.title) : ''}</div></div>
        ${badge(p.status, POST_STATUS_CLS[p.status])}</li>`;
    };

    app.innerHTML = `
      <div class="page-head">
        <div><h1>Social Media</h1><p>Instagram-Profil und Redaktionsplan.</p></div>
        <div class="actions"><button class="btn primary" data-a="new-post">+ Post planen</button></div>
      </div>
      <section class="card" style="margin-bottom:1rem">
        <div class="insta-head">
          <div class="insta-avatar"><img src="assets/logo.png" alt=""></div>
          <div class="grow" style="flex:1;min-width:200px">
            <label class="field">Instagram-Account<input id="instaHandle" value="${esc(s.handle)}" placeholder="@azakistable"></label>
          </div>
          ${handle ? `<a class="btn" href="${esc(instaUrl(handle))}" target="_blank" rel="noopener">Profil öffnen ↗</a>` : ''}
        </div>
        <p class="small muted" style="margin:.75rem 0 0">Hinweis: Das automatische Einlesen von Posts oder Statistiken aus Instagram braucht eine Meta-App mit Server – das geht mit GitHub Pages allein nicht. Hier verknüpfst du dein Profil und planst die Inhalte; veröffentlicht wird weiterhin in der Instagram-App.</p>
      </section>
      <div class="toolbar">
        <div class="segmented">${[['liste', 'Redaktionsplan'], ['feed', 'Feed-Vorschau']].map(([k, l]) => `<button data-a="social-view" data-v="${k}" class="${ui.socialView === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <span class="small muted">${upcoming.length} geplant · ${published.length} veröffentlicht</span>
      </div>
      ${ui.socialView === 'feed' ? `
        <section class="card" style="max-width:560px">
          <div class="card-head"><h2>Feed-Vorschau</h2><span class="small muted">neueste zuerst</span></div>
          ${feed.length ? `<div class="feed">${feed.map((p) => `<div class="tile" data-a="edit-post" data-id="${p.id}" style="${p.image ? `background-image:url('${esc(safeUrl(p.image))}')` : ''}">
            ${badge(p.status, POST_STATUS_CLS[p.status])}${p.image ? '' : esc((p.caption || p.format).slice(0, 60))}${p.date ? `<span class="d">${fmtShort(p.date)}</span>` : ''}</div>`).join('')}</div>`
            : '<div class="empty">Noch keine Posts.</div>'}
        </section>` : `
        <div class="grid main-side">
          <section class="card"><div class="card-head"><h2>Als Nächstes</h2></div>
            ${upcoming.length ? `<ul class="list">${upcoming.map(row).join('')}</ul>` : '<div class="empty">Noch nichts geplant.<br><br><button class="btn primary" data-a="new-post">+ Ersten Post planen</button></div>'}
          </section>
          <section class="card"><div class="card-head"><h2>Veröffentlicht</h2></div>
            ${published.length ? `<ul class="list">${published.slice(0, 10).map(row).join('')}</ul>` : '<p class="muted small">Setze einen Post auf „Veröffentlicht“, sobald er online ist.</p>'}
          </section>
        </div>`}`;
    const h = $('#instaHandle');
    h.addEventListener('change', () => { s.handle = h.value.trim(); save(); renderSocial(); });
  }

  // ====================================================================
  // Daten & Backup
  // ====================================================================
  function renderData() {
    const size = new Blob([JSON.stringify(state)]).size;
    app.innerHTML = `
      <div class="page-head"><div><h1>Daten & Backup</h1><p>Deine Daten liegen nur in diesem Browser (${(size / 1024 / 1024).toFixed(1)} MB inkl. Bilder).</p></div></div>
      <div class="grid cols-2">
        <section class="card">
          <h2>Backup exportieren</h2>
          <p class="muted">Lädt alles (Events, Moodboards, Stammdaten, CI, Posts) als eine Datei herunter. Damit kannst du die Daten auch auf einem anderen Gerät importieren.</p>
          <button class="btn primary" data-a="export">Backup herunterladen</button>
        </section>
        <section class="card">
          <h2>Backup importieren</h2>
          <p class="muted">Ersetzt den aktuellen Stand in diesem Browser durch die Datei.</p>
          <input type="file" id="importFile" accept="application/json,.json">
          <div class="add-row"><button class="btn danger" data-a="import">Importieren & ersetzen</button></div>
        </section>
      </div>
      <section class="card" style="margin-top:1rem">
        <h2>Neu starten</h2>
        <p class="muted">Löscht alle Daten in diesem Browser. Vorher exportieren!</p>
        <button class="btn danger" data-a="wipe">Alles löschen</button>
      </section>`;
  }

  // ====================================================================
  // Zentrale Klick-Aktionen
  // ====================================================================
  const currentEvent = () => eventById((location.hash.match(/^#\/event\/([^/]+)/) || [])[1]);

  const actions = {
    'new-event': () => newEvent(),
    'event-filter': (d) => { ui.eventFilter = d.f; renderEvents(); },
    'event-tab': (d) => { ui.eventTab = d.tab; route(); },
    'dup-event': (d) => {
      const src = eventById(d.id);
      const c = normalizeEvent(JSON.parse(JSON.stringify(src)));
      Object.assign(c, { id: uid(), title: src.title + ' (Kopie)', status: 'Idee', date: '', guests: [], createdAt: new Date().toISOString() });
      c.tasks = c.tasks.map((k) => ({ ...k, id: uid(), done: false, due: '' }));
      c.costs = c.costs.map((k) => ({ ...k, id: uid(), actual: '', paid: false }));
      state.events.push(c); save(); toast('Event dupliziert (ohne Gäste & Datum)');
      location.hash = '#/event/' + c.id;
    },
    'del-event': (d) => {
      const e = eventById(d.id);
      if (!confirm(`„${e.title}“ wirklich löschen? Moodboard, Budget und Aufgaben gehen verloren.`)) return;
      state.events = state.events.filter((x) => x.id !== d.id);
      state.social.posts.forEach((p) => { if (p.eventId === d.id) p.eventId = ''; });
      save(); toast('Event gelöscht'); location.hash = '#/events';
    },
    'done-task': (d) => {
      const k = eventById(d.e)?.tasks.find((x) => x.id === d.t);
      if (k) { k.done = true; save(); toast('Erledigt ✓'); setTimeout(route, 300); }
    },
    'del-idea': (d) => { const e = currentEvent(); e.ideas = e.ideas.filter((x) => x.id !== d.id); save(); route(); },
    'del-mood': (d) => { const e = currentEvent(); if (!confirm('Bild entfernen?')) return; e.mood = e.mood.filter((x) => x.id !== d.id); save(); route(); },
    'zoom': (d, el) => openImage(el.src),
    'del-cost': (d) => { const e = currentEvent(); e.costs = e.costs.filter((x) => x.id !== d.id); save(); route(); },
    'del-task': (d) => { const e = currentEvent(); e.tasks = e.tasks.filter((x) => x.id !== d.id); save(); route(); },
    'del-guest': (d) => { const e = currentEvent(); e.guests = e.guests.filter((x) => x.id !== d.id); save(); route(); },
    'cost-template': (d) => {
      const e = eventById(d.id);
      ['Location', 'Catering / Essen', 'Getränke', 'Blumen & Deko', 'Geschirr & Verleih', 'Fotografie', 'Druck & Goodies'].forEach((label) => e.costs.push({ id: uid(), label, partnerId: '', planned: '', actual: '', paid: false }));
      save(); route();
    },
    'task-template': (d) => {
      const e = eventById(d.id);
      const items = [['Konzept & Moodboard festlegen', 28], ['Location fixieren', 24], ['Partner anfragen (Catering, Blumen …)', 21], ['Einladung / Ticketlink erstellen', 18], ['Ankündigungs-Post planen', 16], ['Zusagen & Allergien abfragen', 7], ['Einkaufs- & Packliste', 3], ['Aufbau & Mise en place', 0], ['Fotos teilen & Danke-Post', -2], ['Abrechnung & Feedback', -5]];
      items.forEach(([text, days]) => e.tasks.push({ id: uid(), text, due: e.date ? addDays(e.date, -days) : '', done: false }));
      save(); route();
    },
    'new-location-for': (d) => editLocation(null, (loc) => { const e = eventById(d.id); if (e) e.locationId = loc.id; }),
    'new-location': () => editLocation(null),
    'edit-location': (d) => editLocation(d.id),
    'new-partner': () => editPartner(null),
    'edit-partner': (d) => editPartner(d.id),
    'stamm-tab': (d) => { ui.stammTab = d.tab; ui.stammSearch = ''; if (location.hash !== '#/stammdaten') location.hash = '#/stammdaten'; else renderStammdaten(); },
    'partner-cat': (d) => { ui.partnerCat = d.c; renderStammdaten(); },
    'add-color': () => { state.brand.colors.push({ id: uid(), name: 'Neue Farbe', hex: '#CCCCCC', usage: '' }); save(); renderCI(); },
    'del-color': (d) => { state.brand.colors = state.brand.colors.filter((x) => x.id !== d.id); save(); renderCI(); },
    'add-font': () => { state.brand.fonts.push({ id: uid(), name: 'Neue Schrift', usage: '' }); save(); renderCI(); },
    'del-font': (d) => { state.brand.fonts = state.brand.fonts.filter((x) => x.id !== d.id); save(); renderCI(); },
    'new-post': () => editPost(null),
    'edit-post': (d) => editPost(d.id),
    'social-view': (d) => { ui.socialView = d.v; renderSocial(); },
    'export': () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'azakistable', exportedAt: new Date().toISOString(), ...state })], { type: 'application/json' }));
      a.download = `azakistable-backup-${today()}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Backup heruntergeladen');
    },
    'import': async () => {
      const file = $('#importFile').files[0];
      if (!file) return toast('Bitte zuerst eine Datei wählen');
      try {
        const data = JSON.parse(await file.text());
        const next = Array.isArray(data) ? normalizeState({ events: data.map(migrateV1) })
          : data.version === 2 || data.app === 'azakistable' ? normalizeState(data)
          : Array.isArray(data.events) ? normalizeState({ ...defaultState(), events: data.events.map(migrateV1), locations: [], partners: [] }) : null;
        if (!next) throw new Error('Format');
        if (!confirm('Aktuellen Stand durch das Backup ersetzen?')) return;
        state = next; save(); toast('Backup importiert'); renderData();
      } catch { toast('Datei konnte nicht gelesen werden'); }
    },
    'wipe': () => {
      if (!confirm('Wirklich ALLE Daten in diesem Browser löschen? Das kann nicht rückgängig gemacht werden.')) return;
      state = normalizeState({ ...defaultState(), events: [], locations: [], partners: [] }); save(); toast('Alles gelöscht'); renderData();
    },
  };

  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-stop]')) return; // Links in Karten
    const el = ev.target.closest('[data-a]');
    if (!el || !actions[el.dataset.a]) return;
    if (el.tagName === 'A' && el.dataset.a !== 'stamm-tab') return;
    if (el.tagName === 'A') ev.preventDefault();
    actions[el.dataset.a](el.dataset, el);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('.entity[data-a]')) ev.target.click();
  });

  // ====================================================================
  // Start
  // ====================================================================
  loadState().then((s) => { state = s; save(); route(); });
})();
