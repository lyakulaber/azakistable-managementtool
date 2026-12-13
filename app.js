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
  const PARTNER_CATS = ['Floristik', 'Catering', 'Artists', 'DJ & Musik', 'Fotografie', 'Video', 'Getränke', 'Kaffee & Matcha', 'Deko', 'Keramik & Geschirr', 'Technik', 'Möbel & Verleih', 'Druck', 'Sonstiges'];
  const POST_FORMATS = ['Post', 'Karussell', 'Reel', 'Story'];
  const POST_STATUS = ['Idee', 'Entwurf', 'Geplant', 'Veröffentlicht'];
  const POST_STATUS_CLS = { 'Idee': '', 'Entwurf': 'sand', 'Geplant': 'rose', 'Veröffentlicht': 'sage' };
  const TASK_COLS = [['todo', 'To do'], ['doing', 'In Arbeit'], ['done', 'Erledigt']];
  const INVOICE_TYPES = [['in', 'Eingangsrechnung (Kosten)'], ['out', 'Ausgangsrechnung (an Kund:innen)']];
  const INCOME_SOURCES = ['Website-Tickets', 'Abendkasse', 'Sponsoring', 'Catering-Auftrag', 'Sonstiges'];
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
  // Kleine Linien-Icons (statt Emojis)
  const ICONS = {
    cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14.5c2.2.3 3.6 1.8 4 4.5"/>',
    euro: '<path d="M17 5.5A7 7 0 1 0 17 18.5"/><path d="M4 10h9M4 14h9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3"/><path d="M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.6-1.6"/>',
  };
  const icon = (name, size = 16) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const iconRow = (name, html) => html ? `<li><span class="ic">${icon(name)}</span><span class="ellipsis">${html}</span></li>` : '';
  const safeUrl = (u) => {
    if (!u) return '';
    const s = String(u).trim();
    if (/^(https?:)?\/\//i.test(s) || /^data:image\//i.test(s) || /^assets\/[\w./-]+$/.test(s)) return s;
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
    return seedMembers(seedFlowerMood(seedNewsletter(seedVenue(seedPosts(seedFlower(seedBielefeld(normalizeState(s))))))));
  }

  // Einmalig: Moodboard-Bilder für „Flower & Connect Event“ (erstes Bild = Titelbild)
  function seedFlowerMood(st) {
    if (st.seeds.flowerMood1) return st;
    st.seeds.flowerMood1 = true;
    const ev = st.events.find((e) => /flower\s*&\s*connect/i.test(e.title));
    if (!ev) return st;
    const imgs = [1, 2, 3, 4, 5, 6].map((n) => `assets/brand/flower-0${n}.jpg`).filter((src) => !ev.mood.some((m) => m.src === src));
    ev.mood = [...imgs.map((src) => ({ id: uid(), src, caption: '' })), ...ev.mood];
    return st;
  }

// Einmalig: Beispiel-Mitglieder (erfundene Daten, @example.com) für die Community-Übersicht
function seedMembers(st) {
    const JOBS = { Lena: 'Grafikdesignerin', Mira: 'Architektin', Sofia: 'Studium Kommunikationsdesign', Jonas: 'Fotograf',
      Aylin: 'Studium BWL', Clara: 'Lehrerin', Nora: 'Product Managerin', Elif: 'Studium Medizin' };
    if (!st.seeds.jobs1) {
      st.members.forEach((m) => { if (!m.job && /Beispiel-Person/.test(m.notes || '') && JOBS[m.first]) m.job = JOBS[m.first]; });
      st.seeds.jobs1 = true;
    }
    // Einmalig: Beispiel-Personen und Test-Anmeldungen (@example.com) entfernen, nur echte Mitglieder bleiben
    if (!st.seeds.cleanFakeMembers1) {
      st.members = st.members.filter((m) => !/Beispiel-Person/.test(m.notes || "") && !/@example\.com$/i.test(String(m.email || "").trim()));
      st.seeds.cleanFakeMembers1 = true;
    }
    if (st.seeds.members1) return st;
  st.seeds.members1 = true;
  return st; // keine Beispiel-Personen mehr anlegen
}

  // Einmalig: Beispiel-Newsletter (Event-Einladung), damit der Baukasten gefüllt ist
  function seedNewsletter(st) {
    if (st.seeds.nl1) return st;
    st.seeds.nl1 = true;
    const ev = st.events.find((e) => /flower/i.test(e.title)) || st.events[0];
    st.newsletters.push({
      id: uid(), subject: 'Du bist eingeladen: Flower & Connect', preheader: 'Blumen binden, Matcha trinken, neue Leute kennenlernen.',
      status: 'Entwurf', date: addDays(today(), 3), time: '09:00', audience: 'Alle', notes: 'Beispiel-Newsletter – kannst du bearbeiten oder löschen.',
      blocks: [
        { id: uid(), type: 'hero', image: 'assets/brand/plan-event.jpg', title: 'Du bist eingeladen.' },
        { id: uid(), type: 'text', text: 'Liebe Community,\n\nzu unserem nächsten Abend laden wir dich herzlich ein: Wir binden gemeinsam Blumen, trinken Matcha und lernen neue Menschen kennen.' },
        { id: uid(), type: 'event', eventId: ev ? ev.id : '', label: 'Platz sichern', url: '' },
        { id: uid(), type: 'image', image: 'assets/brand/vibe-04.jpg', caption: 'So schön war unser letzter Community-Abend.' },
        { id: uid(), type: 'text', text: 'Die Plätze sind begrenzt – sichere dir deinen gleich.\n\nWir freuen uns auf dich!\nFulya & das Azakï Team' },
      ],
    });
    return st;
  }

  // Einmalig: Venue Café + neue Partner-Kategorien
  function seedVenue(st) {
    if (!st.seeds.cats1) {
      const map = { 'Blumen': 'Floristik', 'Musik / DJ': 'DJ & Musik' };
      st.partners.forEach((p) => { if (map[p.category]) p.category = map[p.category]; });
      st.seeds.cats1 = true;
    }
    if (!st.seeds.favs1) { st.locations.forEach((l) => { if (l.status === 'Favorit') l.fav = true; }); st.seeds.favs1 = true; }
// Venue vervollständigen (nur leere Felder füllen, nichts überschreiben)
if (!st.seeds.venue2) {
  const v = st.locations.find((l) => /^venue\b/i.test(l.name));
  if (v) {
    const fill = (k, val) => { if (!v[k]) v[k] = val; };
    fill('name', 'Venue'); v.name = v.name === 'Venue' ? 'Venue – Café & Healthy Food' : v.name;
    fill('city', 'Bielefeld');
    fill('website', 'https://venue-coffee.de');
    fill('instagram', '@venuecffee');
    fill('priceInfo', 'Auf Anfrage (Event-Buchung außerhalb der Öffnungszeiten)');
    fill('contact', 'Team Venue – über Instagram/Website anfragen');
    v.fav = true;
    v.notes = [
      'Glutenfreies Café mit Healthy Food in Bielefeld-Mitte.',
      'Öffnungszeiten: Mo–Fr 8–17, Sa 9–17, So 10–17 Uhr (Quellen weichen teils ab – bitte prüfen).',
      'Telefon laut einem Verzeichnis: +49 176 74112344 – nicht offiziell bestätigt, bitte prüfen.',
      'Kapazität & Preise für private Events: direkt anfragen.',
      'Quellen: Apple Maps, neotaste.com, METRO Stories (Bild extern verlinkt).',
    ].join('\n');
  }
  st.seeds.venue2 = true;
}
// Venue: eigenes Foto als Titelbild (vorhandene Bilder bleiben in der Galerie)
if (!st.seeds.venue3) {
  const v = st.locations.find((l) => /^venue\b/i.test(l.name));
  if (v) {
    const own = { type: 'image', src: 'assets/brand/venue-01.jpg' };
    const rest = (Array.isArray(v.photos) && v.photos.length ? v.photos : (v.image ? [{ type: 'image', src: v.image }] : [])).filter((m) => m.src !== own.src);
    v.photos = [own, ...rest]; v.image = own.src;
    st.seeds.venue3 = true;
  }
}
if (st.seeds.venue1) return st;
    st.seeds.venue1 = true;
    if (st.locations.some((l) => /^venue\b/i.test(l.name))) return st;
    st.locations.push({
      id: uid(), name: 'Venue', address: 'Klosterplatz 5, 33602 Bielefeld', capacity: '', priceInfo: '',
      contact: '', phone: '', email: '', website: '', instagram: '', status: 'Favorit', fav: true,
      image: 'https://assets.neotaste.com/restaurants/ead86361-7825-4414-83ee-38e3c428ec09/images/1d646f15-3b68-4512-a5d9-ea79619ca4f1.jpeg?format=auto&width=0&height=800',
      notes: 'Café & Healthy Food in Bielefeld-Mitte. Öffnungszeiten: Mo–Fr 8–17, Sa 9–17, So 10–17 Uhr. Für Events außerhalb der Öffnungszeiten anfragen. Quelle: neotaste.com (Bild extern verlinkt).',
    });
    return st;
  }

  // Einmalig: Beispiel-Posts, damit Redaktionsplan & Feed-Vorschau gefüllt sind
  function seedPosts(st) {
    if (st.seeds.posts1) return st;
    st.seeds.posts1 = true;
    if (st.social.posts.length > 2) return st;
    const ev = st.events.find((e) => /flower/i.test(e.title));
    const img = (n) => `assets/brand/vibe-${String(n).padStart(2, '0')}.jpg`;
    const tags = '#azakistable #communityevent #bielefeld';
    const note = 'Beispiel-Post – kannst du bearbeiten oder löschen.';
    [
      { d: 1, time: '12:00', format: 'Story', status: 'Geplant', image: img(6), caption: 'Countdown: nur noch wenige Plätze frei.' },
      { d: 2, time: '18:00', format: 'Reel', status: 'Geplant', image: img(1), caption: 'Save the date: Flower & Connect Event\nBlumen binden, Matcha trinken, neue Leute kennenlernen.' },
      { d: 5, time: '09:00', format: 'Karussell', status: 'Entwurf', image: img(3), caption: 'Behind the scenes: So entsteht unsere lange Tafel.' },
      { d: 9, time: '18:30', format: 'Post', status: 'Idee', image: img(8), caption: 'Danke an alle, die dabei waren – Community Event Vibe.' },
      { d: -3, time: '19:00', format: 'Post', status: 'Veröffentlicht', image: img(4), caption: 'Rückblick: unser letzter Community-Abend.' },
      { d: -8, time: '10:00', format: 'Karussell', status: 'Veröffentlicht', image: img(10), caption: 'Unsere Lieblingsorte für kreative Treffen.' },
      { d: -14, time: '17:00', format: 'Post', status: 'Veröffentlicht', image: img(2), caption: 'Goodie Bags gepackt.' },
    ].forEach((p) => st.social.posts.push({
      id: uid(), date: addDays(today(), p.d), time: p.time, format: p.format, status: p.status, image: p.image,
      caption: p.caption, hashtags: tags, eventId: p.d >= 0 && ev ? ev.id : '', notes: note,
    }));
    return st;
  }

  // Einmalig: erstes Event heißt „Flower & Connect Event“
  function seedFlower(st) {
    if (st.seeds.flower1) return st;
    if (!st.events.some((e) => /flower\s*&\s*connect/i.test(e.title))) {
      const ex = st.events.find((e) => e.title === 'Community Event Vibe');
      if (ex) { ex.title = 'Flower & Connect Event'; ex.description = ex.description.replace('Beispiel-Event – kannst du jederzeit löschen oder umbenennen.', ''); }
      else st.events.push(normalizeEvent({ title: 'Flower & Connect Event', type: 'Community Event', status: 'In Planung' }));
    }
    st.seeds.flower1 = true;
    return st;
  }

  // Einmalig: recherchierte Locations in Bielefeld (Daten bitte vor Ort prüfen)
function seedBielefeld(st) {
  // Website-Link: Landingpage
  if (!st.seeds.website1) {
    st.settings = st.settings || {};
    st.settings.websiteUrl = 'https://lyakulaber.github.io/azakistable-landingpage/index.html#top';
    st.seeds.website1 = true;
  }
  // ánnas deli (Daten: Instagram, Impressum, Presse; Stand 28.11.2026)
  if (!st.seeds.annas1) {
    if (!st.locations.some((l) => /[aá]nnas deli/i.test(l.name))) {
      st.locations.push({
        id: uid(), name: 'ánnas deli', status: 'In Prüfung', fav: false,
        address: 'Teutoburger Straße 41, 33604 Bielefeld', city: 'Bielefeld', capacity: '',
        priceInfo: 'Auf Anfrage',
        contact: 'Anna Schulke (Inhaberin)', phone: '0521 30519626', email: 'info@annas-deli.com',
        website: 'https://annasdeli.github.io/Impressum/', instagram: '@annasdeli.bi',
        photos: [],
        notes: [
          'Café mit Frühstück und Brunch, vegetarisch und vegan-freundlich, guter Kaffee.',
          'Eröffnet am 29.05.2025 von Anna Schulke (Lehrerin, führt das Café an drei Tagen pro Woche).',
          'Öffnungszeiten laut Presse/Verzeichnissen: Fr–So 9–17 Uhr, Mo–Do geschlossen (bitte prüfen).',
          'Instagram-Bio: „No reservations“ – Event/Exklusivnutzung direkt anfragen.',
          'Kapazität und Preise für Events: unbekannt, bitte anfragen.',
          'Quellen: instagram.com/annasdeli.bi, Impressum annasdeli.github.io, nw.de, coolibri.de.',
        ].join('\n'),
      });
    }
    st.seeds.annas1 = true;
  }
  // Pilatica (Daten von pilatica.com, Stand 28.11.2026)
  if (!st.seeds.pilatica1) {
    if (!st.partners.some((p) => /pilatica/i.test(p.name))) {
      const img = 'https://static.wixstatic.com/media/6d39f9_66dec769a0ef455f82aa9449456e001d%7Emv2.jpg/v1/fit/w_2500,h_1330,al_c/6d39f9_66dec769a0ef455f82aa9449456e001d%7Emv2.jpg';
      st.partners.push({
        id: uid(), name: 'Pilatica', category: 'Sport & Wellness', rating: 0,
        contact: 'Pilatica GmbH', phone: '+49 170 2673449', email: 'hello@pilatica.com',
        website: 'https://www.pilatica.com', instagram: '@pilatica.club',
        priceInfo: 'Kooperation auf Anfrage', image: img, photos: [{ type: 'image', src: img }],
        notes: [
          'Fitness-Studios: Reformer Pilates (RE:FORM, RE:LOAD, RE:HIIT), Krafttraining (Build), Cardio (Burn), Hybrid/HYROX, Indoor Cycling (Ride, coming soon).',
          'Bielefeld Sieker: Otto-Brenner-Str. 201, 33604 Bielefeld – Reformer Pilates, private Tower Classes, Indoor-Cycling-Studio und Energy Bar im Aufbau.',
          'Bielefeld Oldentrup: Friedrich-Hagemann-Str. 64A, 33719 Bielefeld (Copa Padel Halle) – Build, Burn, Hybrid.',
          'Paderborn: Am Atlaswerk 20b, 33106 Paderborn.',
          'Buchung über App (iOS/Android, bsport). Telefon/WhatsApp: +49 170 2673449.',
          'Firmensitz: Pilatica GmbH, Brunnenstr. 52, 33332 Gütersloh.',
          'Quelle: pilatica.com (Bild von der Website verlinkt).',
        ].join('\n'),
      });
    }
    st.seeds.pilatica1 = true;
  }
  // Studio Sisu (Daten von studiosisu.de, Stand 28.11.2026)
  if (!st.seeds.sisu1) {
    if (!st.locations.some((l) => /studio sisu/i.test(l.name))) {
      const W = 'https://studiosisu.de/wp-content/uploads/';
      const photos = [
        W + '2025/10/Studio-2-scaled.jpg',
        W + 'elementor/thumbs/Studio-4-scaled-rczs8gupjrdze1bsvvtme2k89itrjr56hinatvunf8.jpg',
        W + '2025/10/DSC00002-1200x1800-1.png',
        W + '2025/10/DSC00002-1200x18002-1.png',
        W + '2025/10/DSC00002-1200x18004-1.png',
        W + '2025/10/DSC00002-1200x18005-1.png',
        W + '2025/10/DSC00002-1200x18006-1.png',
        W + '2025/10/DSC00002-1200x18007-1.png',
      ].map((src) => ({ type: 'image', src }));
      st.locations.push({
        id: uid(), name: 'Studio Sisu', status: 'In Prüfung', fav: false,
        address: 'Falkstraße 3A, 33602 Bielefeld', city: 'Bielefeld', capacity: '',
        priceInfo: 'Events & Workshops auf Anfrage (Studio-Miete z. B. Non-Commercial 4 Std. 250 €, zzgl. MwSt.)',
        contact: 'Team Studio Sisu (Kreativ Kollektiv GmbH)', phone: '', email: 'hallo@studiosisu.de',
        website: 'https://studiosisu.de', instagram: '@studiosisu.bielefeld',
        image: photos[0].src, photos,
        notes: [
          'Design-Tageslicht-Studio, 200 m², große Fenster, Designer-Möbel.',
          'Voll ausgestattete Designküche mit Kochinsel, Geschirr, Gläsern und Siebträgermaschine – gut für Food- und Community-Events.',
          'Esstisch mit 10 Stühlen, Sofa, zwei Sessel, Sitz-Donut, Fensterbank, Barhocker, Podeste, Fotowand.',
          'Technik: Spottune-Soundanlage, großer Fernseher, Licht- und Fotoequipment.',
          'Inklusive: Wasser, Kaffee, Tee, WLAN, alle Möbel und Accessoires.',
          'Preise Studio-Miete (zzgl. MwSt.): Non-Commercial 2 Std. 150 € · 3 Std. 200 € · 4 Std. 250 € · 6 Std. 400 € · Verlängerung 65 €/Std. Commercial 2 Std. 280 € bis 12 Std. 1.100 €.',
          'Ab 12 Personen Aufwandspauschale 50 €, ab 3 Std. Reinigungspauschale 75 €. Events & Workshops separat anfragen.',
          'Stornierung: bis 7 Tage vorher kostenfrei, 6–2 Tage 50 %, ab 24 Std. 100 %.',
          'Parken: 2 eigene Plätze (vorab Bescheid geben), sonst Rathaus-Parkhaus oder Tiefgarage Kesselbrink.',
          'Besichtigung nach Absprache möglich. Kapazität für Events: bitte anfragen.',
          'Quelle: studiosisu.de (Bilder von der Website verlinkt).',
        ].join('\n'),
      });
    }
    st.seeds.sisu1 = true;
  }
  // Sparrenburg: echtes Foto (Wikimedia Commons, CC BY 2.5, Zefram)
  if (!st.seeds.sparrenburg1) {
    const sp = st.locations.find((l) => /sparrenburg/i.test(l.name));
    if (sp) {
      const img = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Bielefeld_Sparrenburg_2.jpg/1280px-Bielefeld_Sparrenburg_2.jpg';
      sp.image = img;
      if (!Array.isArray(sp.photos) || !sp.photos.length) sp.photos = [{ type: 'image', src: img }];
      const credit = 'Bild: Sparrenburg, Foto von Zefram, CC BY 2.5, via Wikimedia Commons.';
      if (!String(sp.notes || '').includes('Zefram')) sp.notes = [sp.notes, credit].filter(Boolean).join('\n');
    }
    st.seeds.sparrenburg1 = true;
  }
    if (st.seeds.bielefeld1) return st;
    const src = 'Recherche (Web), bitte Kontakt, Kapazität und Preise direkt anfragen.';
    const list = [
      { name: 'Cantine', address: 'Bleichstraße, Bielefeld', notes: 'Umgebaute Turbinenhalle mit Fabrikcharakter, nah am Zentrum, für Veranstaltungen aller Art. ' + src, website: 'https://rausgegangen.de/en/locations/cantine/' },
      { name: 'Hechelei', address: 'Ravensberger Park, Bielefeld', notes: 'Event- und Kulturzentrum in einem ehemaligen Gebäude der Leinenindustrie. ' + src, website: 'https://rausgegangen.de/en/locations/hechelei/' },
      { name: 'Café Gemach Manhattan (Kunsthalle Bielefeld)', address: 'Kunsthalle Bielefeld', notes: 'Café in der Kunsthalle, Di–So 9–18 Uhr. Für Events außerhalb der Öffnungszeiten anfragen. ' + src, website: 'https://kunsthalle-bielefeld.de/en/?p=2595' },
      { name: 'Faces Bar', address: 'Bielefeld', notes: 'Sechs Räume, u. a. für Dinner-Events und Private Dining. ' + src, website: 'https://www.eventlocations.com/de/venues/faces-bar-bielefeld' },
      { name: 'Restaurant Sparrenburg', address: 'Sparrenburg, Bielefeld', notes: 'Restaurant an der Sparrenburg, als Eventlocation gelistet. ' + src, website: 'https://eventlocations.com/en/venues/restaurant-sparrenburg' },
      { name: 'Habichtshöhe Restaurant & Events', address: 'Bielefeld', notes: 'Restaurant mit Event-Angebot. ' + src, website: 'https://concerts.consequence.net/venues/habichtshohe-restaurant-events' },
    ];
    const have = new Set(st.locations.map((l) => l.name.toLowerCase()));
    list.forEach((l) => { if (!have.has(l.name.toLowerCase())) st.locations.push({ id: uid(), capacity: '', priceInfo: '', contact: '', phone: '', email: '', instagram: '', status: 'In Prüfung', image: '', ...l }); });
    st.seeds.bielefeld1 = true;
    return st;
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
      graphics: Array.isArray(e.graphics) ? e.graphics : [],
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
      tasks: Array.isArray(s.tasks) ? s.tasks : [],
      invoices: Array.isArray(s.invoices) ? s.invoices : [],
      income: Array.isArray(s.income) ? s.income : [],
      seeds: s.seeds || {},
      newsletters: Array.isArray(s.newsletters) ? s.newsletters : [],
      members: Array.isArray(s.members) ? s.members : [],
      settings: { websiteUrl: '', ...(s.settings || {}) },
    };
  }

  function defaultState() {
    const inTwoWeeks = addDays(today(), 16);
    const locId = uid(), partnerId = uid();
    return {
      version: 2,
      events: [normalizeEvent({
        title: 'Flower & Connect Event', date: inTwoWeeks, start: '18:00', end: '22:00', status: 'In Planung',
        type: 'Community Event', locationId: locId, participants: 30, capacity: 40, price: 25, budget: 600,
        description: '',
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
  // Stadt: eigenes Feld oder aus der Adresse („Straße 1, 33602 Bielefeld“ → „Bielefeld“)
  const cityOf = (l) => {
    if (l.city) return l.city.trim();
    const a = String(l.address || '').trim(); if (!a) return '';
    const last = a.split(',').pop().replace(/\d{4,5}/g, '').trim();
    return a.includes(',') ? last : last.split(/\s+/).pop();
  };
  const locationName = (e) => locById(e.locationId)?.name || e.locationNote || '';
  // Bilder aus dem Figma-Moodboard „Community Event Vibe“ – füllen leere Bildflächen
  const BRAND_IMAGES = Array.from({ length: 12 }, (_, i) => `assets/brand/vibe-${String(i + 1).padStart(2, '0')}.jpg`);
  const pickImage = (key) => { let h = 0; for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BRAND_IMAGES[h % BRAND_IMAGES.length]; };
  const coverFor = (e) => e.mood[0]?.src || (/community|flower/i.test(e.title) ? BRAND_IMAGES[0] : pickImage(e.id));
  const taskStatus = (k) => k.done ? 'done' : (k.status === 'doing' ? 'doing' : 'todo');
  const setTaskStatus = (k, st) => { k.status = st; k.done = st === 'done'; };
  // Alle Aufgaben: aus Projekten + allgemeine (ohne Projekt)
  const allTasks = () => [
    ...state.events.flatMap((e) => e.tasks.map((k) => ({ k, e }))),
    ...state.tasks.map((k) => ({ k, e: null })),
  ];
  const findTask = (eid, tid) => (eid ? eventById(eid)?.tasks : state.tasks)?.find((k) => k.id === tid);
  const incomeFor = (e) => state.income.filter((i) => i.eventId === e.id);
  const ticketsSold = (e) => incomeFor(e).reduce((s, i) => s + num(i.qty), 0);
  const incomeSum = (list) => list.reduce((s, i) => s + num(i.amount) - num(i.fee), 0);
  const invoiceOverdue = (inv) => inv.status !== 'Bezahlt' && inv.due && inv.due < today();
  const invoiceState = (inv) => inv.status === 'Bezahlt' ? 'Bezahlt' : invoiceOverdue(inv) ? 'Überfällig' : 'Offen';
  const INVOICE_CLS = { 'Bezahlt': 'sage', 'Offen': 'sand', 'Überfällig': 'rose' };

  // ====================================================================
  // Router
  // ====================================================================
  const ui = { eventTab: 'overview', lastEvent: null, eventFilter: 'aktiv', eventSearch: '', stammTab: 'locations', partnerCat: 'alle', stammSearch: '', socialView: 'liste', nlView: (() => { try { return localStorage.getItem('azakistable.nlView') || 'table'; } catch { return 'table'; } })(), stammView: (() => { try { return localStorage.getItem('azakistable.stammView2') || 'table'; } catch { return 'table'; } })() };

  function route() {
    const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
    const alias = { events: 'projects', stammdaten: 'relations' };
    const current = alias[page] || page || 'dashboard';
    $$('#sidebar a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === current || (current === 'event' && a.dataset.route === 'projects')));
    document.body.classList.remove('menu-open');
    if (current === 'newsletter' && id) return renderNewsletterEditor(id);
    if (current === 'event' && id) {
      if (id !== ui.lastEvent) { ui.eventTab = 'overview'; ui.lastEvent = id; ui.eventMode = ui.nextMode || 'read'; ui.nextMode = null; }
      return renderEvent(id);
    }
    ui.lastEvent = null;
    const views = { dashboard: renderDashboard, projects: renderEvents, tasks: renderTasks, relations: renderStammdaten, ci: renderCI, social: renderSocial, invoices: renderInvoices, income: renderIncome, newsletter: renderNewsletter, community: renderCommunity, daten: renderData };
    document.body.dataset.page = current;
    (views[current] || renderDashboard)();
  }
  // Neue Anmeldungen automatisch holen: beim Start und danach alle 10 Minuten (auch wenn der Tab nach längerer Pause wieder sichtbar wird)
  let signupTimer = 0;
  function autoSyncSignups() {
    if (!state || !signupConfigured() || document.hidden || Date.now() - signupTimer < 590000) return;
    signupTimer = Date.now(); syncSignups({ silent: true });
  }
  setInterval(autoSyncSignups, 600000);
  document.addEventListener('visibilitychange', autoSyncSignups);
  window.addEventListener('hashchange', () => {
    // Seitenwechsel: offenes Seitenpanel/Formular schließen
    if (modal.open) modal.close();
    document.body.classList.remove('drawer-open');
    route(); window.scrollTo(0, 0);
  });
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
  // Medienfeld: große Vorschau oben, Mini-Vorschauen + Plus-Kachel (Bilder & Videos)
  function videoPoster(dataUrl) {
    return new Promise((resolve) => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = dataUrl;
      const done = (val) => { resolve(val); v.removeAttribute('src'); v.load(); };
      v.addEventListener('loadeddata', () => { try { v.currentTime = Math.min(0.3, (v.duration || 1) / 3); } catch { done(''); } }, { once: true });
      v.addEventListener('seeked', () => {
        try {
          const s = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
          const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', .8));
        } catch { done(''); }
      }, { once: true });
      v.addEventListener('error', () => done(''), { once: true });
      setTimeout(() => done(''), 6000);
    });
  }
  function setupMediaField(wrap) {
    const hidden = $('input[type=hidden]', wrap), file = $('[data-media-file]', wrap);
    const stage = $('.media-stage', wrap), strip = $('.media-strip', wrap);
    let items = []; try { items = JSON.parse(hidden.value || '[]'); } catch {}
    let active = 0;
    const plusSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
    const sync = () => { hidden.value = JSON.stringify(items); };
    const render = () => {
      active = Math.min(active, Math.max(0, items.length - 1));
      const it = items[active];
      stage.innerHTML = it
        ? `${it.type === 'video' ? `<video src="${it.src}" ${it.poster ? `poster="${it.poster}"` : ''} controls playsinline></video>` : `<img src="${esc(safeUrl(it.src))}" alt="">`}
           <span class="media-count">${active + 1} / ${items.length}${it.type === 'video' ? ' · Video' : ''}</span>
           <div class="media-tools">
             ${active > 0 ? '<button type="button" class="round sm" data-m-act="left" title="Nach vorne" aria-label="Nach vorne">←</button>' : ''}
             ${active < items.length - 1 ? '<button type="button" class="round sm" data-m-act="right" title="Nach hinten" aria-label="Nach hinten">→</button>' : ''}
             <button type="button" class="round sm" data-m-act="del" title="Entfernen" aria-label="Entfernen">✕</button>
           </div>`
        : `<button type="button" class="media-empty" data-m-act="add">${plusSvg}<span>Bilder oder Video hinzufügen</span><small>Mehrere auswählen für ein Karussell</small></button>`;
      strip.innerHTML = items.map((m, i) => `<div role="button" tabindex="0" draggable="true" class="media-thumb ${i === active ? 'active' : ''}" data-m-i="${i}" title="Ziehen zum Verschieben" style="background-image:url('${esc(m.type === 'video' ? (m.poster || '') : safeUrl(m.src))}')">${m.type === 'video' ? '<span>▶</span>' : ''}<button type="button" class="mt-del" data-m-del="${i}" title="Löschen" aria-label="Bild löschen">✕</button></div>`).join('')
        + (items.length ? `<button type="button" class="media-thumb add" data-m-act="add" title="Hinzufügen" aria-label="Bilder oder Video hinzufügen">${plusSvg}</button>` : '');
    };
    wrap.addEventListener('click', (ev) => {
      const del = ev.target.closest('[data-m-del]');
      if (del) {
        ev.preventDefault();
        const i = Number(del.dataset.mDel);
        items.splice(i, 1); if (i < active || active >= items.length) active = Math.max(0, active - 1);
        sync(); return render();
      }
      const b = ev.target.closest('[data-m-act], [data-m-i]'); if (!b) return;
      ev.preventDefault();
      if (b.dataset.mI !== undefined) { active = Number(b.dataset.mI); return render(); }
      const act = b.dataset.mAct;
      if (act === 'add') return file.click();
      if (act === 'del') { items.splice(active, 1); sync(); return render(); }
      const to = act === 'left' ? active - 1 : active + 1;
      [items[active], items[to]] = [items[to], items[active]]; active = to; sync(); render();
    });
    // Vorschaubilder per Drag & Drop verschieben
    let dragFrom = -1;
    strip.addEventListener('dragstart', (ev) => {
      const t = ev.target.closest('[data-m-i]'); if (!t) return;
      dragFrom = Number(t.dataset.mI); t.classList.add('dragging');
      ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', String(dragFrom)); } catch {}
    });
    strip.addEventListener('dragover', (ev) => {
      if (dragFrom < 0) return;
      const t = ev.target.closest('[data-m-i]'); ev.preventDefault();
      $$('.media-thumb.drop-before, .media-thumb.drop-after', strip).forEach((x) => x.classList.remove('drop-before', 'drop-after'));
      if (!t || Number(t.dataset.mI) === dragFrom) return;
      const r = t.getBoundingClientRect();
      t.classList.add(ev.clientX < r.left + r.width / 2 ? 'drop-before' : 'drop-after');
    });
    strip.addEventListener('drop', (ev) => {
      if (dragFrom < 0) return; ev.preventDefault();
      const t = ev.target.closest('[data-m-i]');
      if (t && Number(t.dataset.mI) !== dragFrom) {
        const r = t.getBoundingClientRect();
        let to = Number(t.dataset.mI) + (ev.clientX < r.left + r.width / 2 ? 0 : 1);
        const cur = items[active];
        const [m] = items.splice(dragFrom, 1); if (dragFrom < to) to--;
        items.splice(to, 0, m); active = items.indexOf(cur); sync();
      }
      dragFrom = -1; render();
    });
    strip.addEventListener('dragend', () => { dragFrom = -1; render(); });
    file.addEventListener('change', async () => {
      const files = [...file.files]; file.value = '';
      for (const f of files) {
        if (f.type.startsWith('image/')) items.push({ type: 'image', src: await fileToDataUrl(f, 1600, .85) });
        else if (f.type.startsWith('video/')) {
          if (f.size > 40 * 1024 * 1024) { toast(`${f.name} ist größer als 40 MB`); continue; }
          toast('Video wird geladen …');
          const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
          items.push({ type: 'video', src, poster: await videoPoster(src) });
        }
      }
      active = Math.max(0, items.length - 1); sync(); render();
    });
    render();
  }

  // ====================================================================
  const modal = $('#modal');
  function openForm({ title, fields, values = {}, onSave, onDelete, saveLabel = 'Speichern', drawer = false, variant = '' }) {
    modal.classList.toggle('drawer', drawer);
    modal.classList.toggle('post-dialog', variant === 'post');
    const v = { ...values };
    const field = (f) => {
      const val = v[f.name] ?? '';
      const cls = f.full ? 'field full' : 'field';
      let input;
      if (f.type === 'textarea') input = `<textarea name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>`;
      else if (f.type === 'select') input = `<select name="${f.name}">${opts(f.options, val)}</select>`;
      else if (f.type === 'image') input = `<div class="img-pick"><div class="post-thumb" data-preview style="${val ? `background-image:url('${esc(safeUrl(val))}')` : ''}"></div><div class="stack" style="gap:.4rem;flex:1"><input type="file" accept="image/*" data-file="${f.name}"><input type="hidden" name="${f.name}" value="${esc(val)}"><button type="button" class="btn sm" data-clear-img="${f.name}">Bild entfernen</button></div></div>`;
      else if (f.type === 'file') input = `<div class="stack" style="gap:.4rem">
          <input type="file" accept="application/pdf,image/*" data-doc="${f.name}">
          <input type="hidden" name="${f.name}" value="${esc(val)}"><input type="hidden" name="${f.name}Name" value="${esc(v[f.name + 'Name'] || '')}">
          <div class="small muted" data-docname>${v[f.name + 'Name'] ? 'Datei: ' + esc(v[f.name + 'Name']) : 'Noch keine Datei'}</div></div>`;
      else if (f.type === 'chips') return `<div class="${cls}"><span>${esc(f.label)}</span>
          <div class="segmented chip-field" data-chips="${f.name}">${f.options.map((o) => `<button type="button" data-v="${esc(o)}" class="${o === val ? 'active' : ''}">${esc(o)}</button>`).join('')}</div>
          <input type="hidden" name="${f.name}" value="${esc(val)}"></div>`;
      else if (f.type === 'media') return `<div class="${cls} media-field" data-media="${f.name}">${f.showLabel ? `<span class="media-title">${esc(f.label)}</span>` : ''}
          <input type="hidden" name="${f.name}" value="${esc(JSON.stringify(Array.isArray(val) ? val : []))}">
          <input type="file" accept="image/*,video/*" multiple class="hidden" data-media-file>
          <div class="media-stage"></div><div class="media-strip"></div></div>`;
      else input = `<input name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.required ? 'required' : ''} ${f.step ? `step="${f.step}"` : ''} ${f.min !== undefined ? `min="${f.min}"` : ''}>`;
      return `<label class="${cls}">${esc(f.label)}${input}</label>`;
    };
    modal.innerHTML = `
      <form class="modal-form" method="dialog">
        <div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="round sm" data-m="close" aria-label="Schließen">✕</button></div>
        <div class="form-grid">${fields.map(field).join('')}</div>
        <div class="actions">
          ${onDelete ? '<button type="button" class="btn danger left" data-m="delete">Löschen</button>' : ''}
          <button type="button" class="btn" data-m="cancel">Abbrechen</button>
          <button type="submit" class="btn primary">${esc(saveLabel)}</button>
        </div>
      </form>`;
    const form = $('form', modal);
    $$('.media-field', form).forEach(setupMediaField);
    $$('.chip-field', form).forEach((g) => g.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-v]'); if (!b) return;
      $$('button', g).forEach((x) => x.classList.toggle('active', x === b));
      const h = form.elements[g.dataset.chips]; h.value = b.dataset.v;
      h.dispatchEvent(new Event('change', { bubbles: true }));
    }));
    $$('[data-file]', form).forEach((inp) => inp.addEventListener('change', async () => {
      const file = inp.files[0]; if (!file) return;
      const data = await fileToDataUrl(file, 1200);
      form.elements[inp.dataset.file].value = data;
      $('[data-preview]', inp.closest('.img-pick')).style.backgroundImage = `url('${data}')`;
    }));
    $$('[data-doc]', form).forEach((inp) => inp.addEventListener('change', async () => {
      const file = inp.files[0]; if (!file) return;
      if (file.size > 8 * 1024 * 1024) { toast('Datei ist größer als 8 MB'); inp.value = ''; return; }
      const data = file.type.startsWith('image/') ? await fileToDataUrl(file, 2000, 0.85)
        : await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
      form.elements[inp.dataset.doc].value = data;
      form.elements[inp.dataset.doc + 'Name'].value = file.name;
      $('[data-docname]', inp.parentElement).textContent = 'Datei: ' + file.name;
    }));
    $$('[data-clear-img]', form).forEach((b) => b.addEventListener('click', () => {
      form.elements[b.dataset.clearImg].value = '';
      $('[data-preview]', b.closest('.img-pick')).style.backgroundImage = '';
    }));
    $('[data-m=cancel]', form).addEventListener('click', () => modal.close());
    $('[data-m=close]', form).addEventListener('click', () => modal.close());
    const del = $('[data-m=delete]', form);
    if (del) del.addEventListener('click', () => { if (confirm('Wirklich löschen?')) { modal.close(); onDelete(); } });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const data = {};
      fields.forEach((f) => {
        data[f.name] = form.elements[f.name].value;
        if (f.type === 'file') data[f.name + 'Name'] = form.elements[f.name + 'Name'].value;
      });
      modal.close();
      onSave(data);
    });
    // Seitenpanel am Desktop: nicht modal, schiebt den Inhalt zur Seite
    const pushDrawer = drawer && window.matchMedia('(min-width: 861px)').matches;
    if (modal.open) modal.close();
    delete modal.dataset.view;
    if (pushDrawer) { modal.show(); document.body.classList.add('drawer-open'); }
    else modal.showModal();
    const first = $('input:not([type=hidden]):not([type=file]), textarea, select', form);
    if (first) first.focus();
  }

  modal.addEventListener('close', () => { if (!modal.open) { document.body.classList.remove('drawer-open'); delete modal.dataset.view; } });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && document.body.classList.contains('drawer-open') && !document.querySelector('.dd-menu')) modal.close();
  });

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
    allTasks().forEach(({ e, k }) => { if (!k.done && (!e || isActive(e))) tasks.push({ e, k }); });
    tasks.sort((a, b) => (a.k.due || '9999').localeCompare(b.k.due || '9999'));
    const posts = state.social.posts.filter((p) => p.status !== 'Veröffentlicht' && (!p.date || p.date >= t)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    const posts14 = posts.filter((p) => p.date && p.date <= addDays(t, 14)).length;
    const budget = active.reduce((s, e) => s + num(e.budget), 0);
    const planned = active.reduce((s, e) => s + plannedCosts(e), 0);
    const bg =(src) => src ? `background-image:url('${esc(safeUrl(src))}')` : '';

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
            <span class="hero-date">${fmtLong(t)}</span>
            <div class="hero-links">
              ${state.social.handle
                ? `<a class="round dark" href="${esc(instaUrl(state.social.handle))}" target="_blank" rel="noopener" title="Instagram öffnen" aria-label="Instagram öffnen">${icon('insta', 17)}</a>`
                : `<a class="round dark" href="#/social" title="Instagram verknüpfen" aria-label="Instagram verknüpfen">${icon('insta', 17)}</a>`}
              <button class="round dark" data-a="open-website" title="Website öffnen" aria-label="Website öffnen">${icon('globe', 17)}</button>
            </div>
          </div>
          <h1 class="display">Hallo, Fulya</h1>
          <p class="lead">${lead.slice(0, -1).join(', ')}${lead.length > 1 ? ' und ' : ''}${lead[lead.length - 1]}.</p>
          <div class="kpis">
            <a class="kpi" href="#/projects"><span>Events in Planung</span><b>${active.length}</b></a>
            <a class="kpi" href="#/tasks"><span>Offene Aufgaben</span><b>${tasks.length}</b></a>
            <a class="kpi" href="#/income"><span>Tickets verkauft</span><b>${active.reduce((s, e) => s + ticketsSold(e), 0)}${(() => { const cap = active.reduce((s, e) => s + num(e.capacity), 0); return cap ? `<small> / ${cap}</small>` : ''; })()}</b></a>
            <a class="kpi" href="#/social"><span>Posts in 14 Tagen</span><b>${posts14}</b></a>
          </div>
        </section>

        <button class="tile plan-tile" data-a="new-event" style="background-image:url('assets/brand/plan-event.jpg')">
          <div class="photo-top"><span class="glass">Idee?</span></div>
          <div class="photo-bottom">
            <div class="photo-info"><div class="photo-title">Nächstes Event planen</div>
              <div class="small">${after ? `Danach: ${esc(after.title)} · ${fmtShort(after.date)}` : 'Neues Projekt anlegen, Moodboard & Budget starten'}</div></div>
            <span class="round dark big" aria-hidden="true">+</span>
          </div>
        </button>

        ${next ? `<a class="tile photo" href="#/event/${next.id}" style="${bg(coverFor(next))}">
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
          <div class="tile-head"><h2 class="tile-title">Aufgaben</h2><a class="pill" href="#/tasks">${tasks.length} offen</a></div>
          ${tasks.length ? `<ul class="list compact">${tasks.slice(0, 5).map(({ e, k }) => `
            <li><input type="checkbox" data-a="done-task" data-e="${e ? e.id : ''}" data-t="${k.id}" aria-label="Erledigt">
              <div class="grow"><div class="ellipsis">${esc(k.text)}</div>
              <div class="small muted ellipsis">${k.due ? `<span class="${k.due < t ? 'overdue' : ''}">${fmtShort(k.due)}</span> · ` : ''}${esc(e ? e.title : 'Allgemein')}</div></div></li>`).join('')}</ul>`
            : '<p class="muted">Alles erledigt.</p>'}
        </section>

        <section class="tile posts">
          <div class="tile-head"><a class="round" href="#/social" aria-label="Social Media">↗</a><button class="round" data-a="new-post" aria-label="Post planen">+</button></div>
          <div class="thumbs">${[0, 1, 2, 3, 4, 5].map((i) => {
            const p = posts[i];
            return p ? `<button class="thumb" data-a="edit-post" data-id="${p.id}" style="${bg(p.image)}" title="${esc((p.date ? fmtShort(p.date) + ' · ' : '') + (p.caption || p.format))}"></button>` : `<button class="thumb filler" data-a="new-post" style="${bg(BRAND_IMAGES[(i + 6) % BRAND_IMAGES.length])}" title="Post planen" aria-label="Post planen"></button>`;
          }).join('')}</div>
          <div class="posts-foot">
            <div class="big-text">${posts.length} ${posts.length === 1 ? 'Post' : 'Posts'}.</div>
            <div class="small muted">${posts[0] ? 'Nächster: ' + (posts[0].date ? fmtShort(posts[0].date) : 'ohne Datum') + ' · ' + esc(posts[0].format) : 'Noch nichts geplant'}</div>
          </div>
        </section>

        <section class="tile upcoming">
          <div class="tile-head"><h2 class="tile-title">Geplante Events</h2><a class="pill" href="#/projects">Alle ansehen</a></div>
          ${upcoming.length ? `<div class="ev-cards">${upcoming.slice(0, 6).map((e) => {
            const d = parseIso(e.date);
            return `<a class="ev-card" href="#/event/${e.id}">
              <div class="ev-thumb" style="background-image:url('${esc(safeUrl(coverFor(e)))}')"><span><b>${d.getDate()}</b>${MONTHS[d.getMonth()]}</span></div>
              <div class="ev-info"><strong class="ellipsis">${esc(e.title)}</strong>
                <span class="small muted ellipsis">${[e.start && e.start + ' Uhr', locationName(e), expectedGuests(e) ? expectedGuests(e) + ' Gäste' : ''].filter(Boolean).map(esc).join(' · ')}</span>
                ${badge(e.status, EVENT_STATUS_CLS[e.status])}</div>
            </a>`;
          }).join('')}</div>` : '<p class="muted">Noch keine Events mit Datum.</p>'}
        </section>

        <section class="tile budget">
          <div class="tile-head"><h2 class="tile-title">Finanzen</h2><a class="pill" href="#/income">Income</a></div>
          <div><div class="small muted">Einnahmen gesamt</div><div class="big-text">${eur(incomeSum(state.income))}</div></div>
          <div><div class="small muted">Offene Rechnungen</div><div class="big-text ${state.invoices.some(invoiceOverdue) ? 'neg' : ''}" style="font-size:1.5rem">${eur(state.invoices.filter((i) => i.status !== 'Bezahlt' && i.type !== 'out').reduce((x, i) => x + num(i.amount), 0))}</div></div>
          <div style="margin-top:auto"><div class="small muted" style="margin-bottom:.35rem">Budget verplant: ${eur(planned)} von ${eur(budget)}</div>
          <div class="progress ${budget && planned > budget ? 'over' : ''}" style="flex:none"><div style="width:${budget ? Math.min(100, (planned / budget) * 100) : 0}%"></div></div></div>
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
        <div><h1>Projects</h1><p>Alle Events, die du planst – klick auf eine Karte zum Bearbeiten.</p></div>
        <div class="actions"><button class="btn primary" data-a="new-event">+ Neues Event</button></div>
      </div>
      <div class="toolbar">
        <div class="segmented">${[['aktiv', 'Aktiv'], ['archiv', 'Abgeschlossen & abgesagt'], ['alle', 'Alle']].map(([k, l]) => `<button data-a="event-filter" data-f="${k}" class="${ui.eventFilter === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <input type="search" id="eventSearch" placeholder="Suchen…" value="${esc(ui.eventSearch)}">
      </div>
      <div class="event-grid">
        ${list.map((e) => {
          const cover = coverFor(e);
          const total = e.tasks.length, done = total - openTasks(e);
          const days = e.date ? daysUntil(e.date) : null;
          return `<a class="card event-card" href="#/event/${e.id}">
            <div class="cover ${cover ? '' : 'empty'}" style="${cover ? `background-image:url('${esc(safeUrl(cover))}')` : ''}"></div>
            <div class="body">
              <h3 class="card-title">${esc(e.title)}</h3>
              <div class="card-sub">${esc(e.type)} · ${esc(e.status)}${days !== null && days >= 0 && isActive(e) ? ' · ' + (days === 0 ? 'heute' : 'in ' + days + ' Tagen') : ''}</div>
              <ul class="icon-list">
                ${iconRow('cal', e.date ? fmtLong(e.date) + (e.start ? ', ' + esc(e.start) + ' Uhr' : '') : 'Datum offen')}
                ${iconRow('pin', esc(locationName(e)))}
                ${iconRow('people', expectedGuests(e) ? `<strong>${expectedGuests(e)}</strong> Gäste${num(e.capacity) ? ' von ' + num(e.capacity) : ''}` : '')}
              </ul>
              <div class="card-tasks">
                <span class="ic">${icon('check')}</span>
                <div class="grow"><div class="small">${total ? `${done} von ${total} Aufgaben erledigt` : 'Keine Aufgaben'}</div>
                  ${total ? `<div class="progress"><div style="width:${(done / total) * 100}%"></div></div>` : ''}</div>
              </div>
              <div class="card-foot"><button class="link-pill" data-a="edit-event-card" data-id="${e.id}">${icon('pen', 13)}Bearbeiten</button><span class="pill-btn">Öffnen</span></div>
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
        ui.nextMode = 'edit';
        location.hash = '#/event/' + e.id;
      },
    });
  }

  // ====================================================================
  // Event bearbeiten
  // ====================================================================
  // Lesemodus: aufgeräumte Übersicht eines Events, ohne Eingabefelder
  function renderEventRead(e) {
    const t = today();
    const cover = coverFor(e);
    const loc = locById(e.locationId);
    const exp = expectedGuests(e), cap = num(e.capacity);
    const planned = plannedCosts(e), actual = actualCosts(e), rev = exp * num(e.price);
    const days = e.date ? daysUntil(e.date) : null;
    const when = days === null ? 'Datum offen' : days === 0 ? 'Heute' : days < 0 ? 'Vorbei' : days === 1 ? 'Morgen' : `in ${days} Tagen`;
    const tasks = [...e.tasks].sort((a, b) => (a.done - b.done) || (a.due || '9999').localeCompare(b.due || '9999'));
    const doneN = e.tasks.filter((k) => k.done).length;
    const sum = (r) => e.guests.filter((g) => g.rsvp === r).reduce((s, g) => s + (num(g.count) || 1), 0);
    const empty = (txt) => `<p class="muted small" style="margin:0">${txt}</p>`;
    app.innerHTML = `
      <a class="back" href="#/projects">← Projects</a>
      <div class="page-head">
        <div><h1>${esc(e.title)}</h1></div>
        <div class="actions">
          <button class="btn primary" data-a="event-mode" data-m="edit">Bearbeiten</button>
        </div>
      </div>
      <div class="read">
        <section class="tile photo read-hero" style="background-image:url('${esc(safeUrl(cover))}')">
          <div class="photo-top"><span class="glass">${esc(e.status)}.</span><span class="glass">${esc(when)}</span></div>
          <div class="photo-bottom"><div class="photo-info">
            <div class="small">${esc(e.type)}</div>
            <div class="photo-title">${esc(e.title)}</div>
            <div class="small">${[e.date ? fmtLong(e.date) : '', e.start ? e.start + (e.end ? '–' + e.end : '') + ' Uhr' : '', locationName(e)].filter(Boolean).map(esc).join(' · ')}</div>
          </div></div>
        </section>

        <section class="tile">
          <h2 class="tile-title">Eckdaten</h2>
          <ul class="icon-list">
            ${iconRow('cal', e.date ? fmtLong(e.date) + (e.start ? ', ' + esc(e.start) + (e.end ? '–' + esc(e.end) : '') + ' Uhr' : '') : 'Datum offen')}
            ${iconRow('pin', esc(locationName(e)) || '<span class="muted">Ort noch offen</span>')}
            ${iconRow('people', exp ? `<strong>${exp}</strong> Gäste geplant${cap ? ' · max. ' + cap : ''}` : '<span class="muted">Gästezahl offen</span>')}
            ${iconRow('euro', num(e.price) ? `${eur(num(e.price))} pro Person` : '<span class="muted">Preis offen</span>')}
            ${iconRow('tag', esc(e.type))}
          </ul>
          ${loc ? `<div class="pillbar"><span class="ic plain">${icon('pin')}</span><span class="grow small">${esc(loc.name)}${loc.capacity ? ' · bis ' + esc(loc.capacity) + ' Pers.' : ''}</span><button class="pill-btn" data-a="edit-location" data-id="${loc.id}" style="border:0;cursor:pointer;font:inherit;font-size:.78rem">Location</button></div>` : ''}
        </section>

        <section class="tile read-idea">
          <h2 class="tile-title">Idee</h2>
          ${e.description ? `<p class="read-text">${esc(e.description)}</p>` : empty('Noch keine Beschreibung.')}
          ${e.ideas.length ? `<ul class="read-ideas">${e.ideas.map((i) => `<li>${esc(i.text)}</li>`).join('')}</ul>` : ''}
          ${e.notes ? `<div class="read-notes">${esc(e.notes)}</div>` : ''}
        </section>

        <section class="tile read-moodtile">
          <div class="tile-head"><h2 class="tile-title">Moodboard</h2><span class="pill">${e.mood.length} Bilder</span></div>
          ${e.mood.length ? `<div class="read-mood">${e.mood.map((m) => `<figure><img src="${esc(safeUrl(m.src))}" alt="${esc(m.caption)}" data-a="zoom" loading="lazy">${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`).join('')}</div>`
            : empty('Noch keine Bilder – im Bearbeiten-Modus unter „Ideen & Moodboard“ hinzufügen.')}
        </section>

        <section class="tile read-budget">
          <h2 class="tile-title">Budget</h2>
          <div class="read-kv">
            <div><div class="small muted">Budget</div><div class="big-text">${num(e.budget) ? eur(num(e.budget)) : '–'}</div></div>
            <div><div class="small muted">Geplant</div><div class="big-text ${num(e.budget) && planned > num(e.budget) ? 'neg' : ''}">${eur(planned)}</div></div>
            <div><div class="small muted">Einnahmen</div><div class="big-text">${eur(rev)}</div></div>
            <div><div class="small muted">Ergebnis</div><div class="big-text ${rev - Math.max(planned, actual) < 0 ? 'neg' : ''}">${eur(rev - Math.max(planned, actual))}</div></div>
          </div>
          ${costSections(e).length ? `<div class="read-thead"><span>Position</span><span>Betrag</span></div>` : ''}
          ${costSections(e).map(({ name, items }) => `<div class="read-sec">
            <div class="read-sec-head"><span>${esc(name)}</span><span>${eur(items.reduce((s, c) => s + (num(c.actual) || num(c.planned)), 0))}</span></div>
            <ul class="list compact">${items.map((c) => `<li><span class="grow">${esc(c.label)}${costPartnerName(c) ? `<span class="small muted"> · ${esc(costPartnerName(c))}</span>` : ''}</span><span class="small">${eur(num(c.actual) || num(c.planned))}</span></li>`).join('')}</ul>
          </div>`).join('')}
        </section>

        <section class="tile read-wide">
          <div class="tile-head"><h2 class="tile-title">Graphic Elements</h2><span class="pill">${e.graphics.length} Dateien</span></div>
          ${e.graphics.length ? `<div class="g-grid">${e.graphics.map((g) => `<div class="g-card read-g">${graphicThumb(g)}<div class="g-body">
              <div style="display:flex;justify-content:space-between;gap:.5rem;align-items:center"><strong class="ellipsis">${esc(g.name)}</strong>${badge(g.status, GRAPHIC_STATUS_CLS[g.status])}</div>
              <div class="small muted ellipsis">${[g.kind, g.format, num(g.qty) ? num(g.qty) + ' Stück' : ''].filter(Boolean).map(esc).join(' · ')}</div>
              ${g.file ? `<button class="btn sm" data-a="open-graphic" data-id="${g.id}">Öffnen</button>` : ''}</div></div>`).join('')}</div>`
            : empty('Noch keine Flyer oder Druckdateien – im Bearbeiten-Modus unter „Graphic Elements“ hochladen.')}
        </section>

        <section class="tile">
          <div class="tile-head"><h2 class="tile-title">Aufgaben</h2><span class="pill">${doneN} / ${e.tasks.length}</span></div>
          ${e.tasks.length ? `<div class="progress" style="flex:none"><div style="width:${(doneN / e.tasks.length) * 100}%"></div></div>
            <div class="read-thead"><span>Aufgabe</span><span>Fällig</span></div>
            <ul class="list compact">${tasks.map((k) => `<li class="${k.done ? 'read-done' : ''}"><span class="ic plain">${icon('check')}</span><span class="grow">${esc(k.text)}</span>${k.due ? `<span class="small ${!k.done && k.due < t ? 'overdue' : 'muted'}">${fmtShort(k.due)}</span>` : ''}</li>`).join('')}</ul>`
            : empty('Noch keine Aufgaben.')}
        </section>

        <section class="tile">
          <div class="tile-head"><h2 class="tile-title">Gäste</h2><span class="pill">${sum('zugesagt')} zugesagt</span></div>
          ${e.guests.length ? `<div class="chips">${badge(sum('zugesagt') + ' zugesagt', 'sage')}${badge(sum('offen') + ' offen', 'sand')}${badge(sum('abgesagt') + ' abgesagt')}</div>
            <div class="read-thead"><span>Name</span><span>Status</span></div>
            <ul class="list compact">${e.guests.map((g) => `<li><span class="grow">${esc(g.name)}${num(g.count) > 1 ? ` <span class="muted small">+${num(g.count) - 1}</span>` : ''}${g.diet ? `<div class="small muted">${esc(g.diet)}</div>` : ''}</span>${badge(g.rsvp, RSVP_CLS[g.rsvp])}</li>`).join('')}</ul>`
            : empty('Noch keine Gäste eingetragen.')}
        </section>
      </div>`;
  }

  function renderEvent(id) {
    const e = eventById(id);
    if (!e) { app.innerHTML = `<div class="card empty">Event nicht gefunden.<br><br><a class="btn" href="#/projects">Zu den Projects</a></div>`; return; }
    if (ui.eventMode !== 'edit') return renderEventRead(e);
    const tabs = [
      ['overview', 'Überblick'],
      ['ideas', `Ideen & Moodboard${e.mood.length ? ' · ' + e.mood.length : ''}`],
      ['budget', 'Budget'],
      ['tasks', `Aufgaben${openTasks(e) ? ' · ' + openTasks(e) : ''}`],
      ['guests', `Gäste${e.guests.length ? ' · ' + guestsYes(e) : ''}`],
      ['graphics', `Graphic Elements${e.graphics.length ? ' · ' + e.graphics.length : ''}`],
    ];
    app.innerHTML = `
      <a class="back" href="#/projects">← Projects</a>
      <div class="page-head" style="margin-bottom:0">
        <div style="flex:1;min-width:240px">
          <input class="title-input" id="evTitle" value="${esc(e.title)}" aria-label="Titel">
          <p>${e.date ? fmtLong(e.date) : 'Datum offen'}${locationName(e) ? ' · ' + esc(locationName(e)) : ''}</p>
        </div>
        <div class="actions">
          <select id="evStatus" style="width:auto" aria-label="Status">${opts(EVENT_STATUS, e.status)}</select>
          <button class="btn danger" data-a="del-event" data-id="${e.id}">Löschen</button>
          <button class="btn" data-a="dup-event" data-id="${e.id}">Duplizieren</button>
          <button class="btn primary" data-a="save-event">Speichern</button>
        </div>
      </div>
      <div class="tabs">${tabs.map(([k, l]) => `<button data-a="event-tab" data-tab="${k}" class="${ui.eventTab === k ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div id="tab"></div>`;

    $('#evTitle').addEventListener('input', (ev) => { e.title = ev.target.value; save(); });
    $('#evStatus').addEventListener('change', (ev) => { e.status = ev.target.value; save(); toast('Status: ' + e.status); });
    const body = $('#tab');
    ({ overview: tabOverview, ideas: tabIdeas, budget: tabBudget, tasks: tabTasks, guests: tabGuests, graphics: tabGraphics }[ui.eventTab] || tabOverview)(e, body);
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
              ${loc.address ? `<div>${esc(loc.address)}</div>` : ''}
              ${loc.capacity ? `<div>bis ${esc(loc.capacity)} Personen</div>` : ''}
              ${loc.priceInfo ? `<div>${esc(loc.priceInfo)}</div>` : ''}
              ${loc.contact || loc.phone ? `<div>${esc([loc.contact, loc.phone].filter(Boolean).join(' · '))}</div>` : ''}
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
          <li><span class="grow muted">Tickets verkauft</span><strong>${ticketsSold(e)}${num(e.capacity) ? ' / ' + num(e.capacity) : ''}</strong></li>
          <li><span class="grow muted">Einnahmen (Ist)</span><strong>${eur(incomeSum(incomeFor(e)))}</strong></li>
          <li><span class="grow muted">Rechnungen offen</span><strong>${eur(state.invoices.filter((i) => i.eventId === e.id && i.status !== 'Bezahlt' && i.type !== 'out').reduce((x, i) => x + num(i.amount), 0))}</strong></li>
        </ul>
        <div class="add-row"><a class="btn sm" href="#/income" data-a="go-income" data-id="${e.id}">Income</a><a class="btn sm" href="#/invoices" data-a="go-invoices" data-id="${e.id}">Invoices</a></div>`;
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

  // Budget-Sections: feste Liste + eigene Sections, die schon verwendet werden
  const COST_SECTIONS = ['Event', 'Location', 'Catering', 'Getränke', 'Goodie Bag', 'Deko & Blumen', 'Marketing & Druck', 'Personal', 'Sonstiges'];
  const sectionOpts = (e) => [...new Set([...COST_SECTIONS, ...e.costs.map((c) => c.section).filter(Boolean)])];
  const costSections = (e) => sectionOpts(e)
    .map((name) => ({ name, items: e.costs.filter((c) => (c.section || 'Event') === name) }))
    .filter((s) => s.items.length);

  // ====================================================================
  // Zeilen-Cards: Kopf als Card, jede Position eigene Card, Plus oben rechts,
  // Klick = aktiv (Felder bearbeiten) mit rundem Speichern-Button, schwarze Summen-Card
  // ====================================================================
  function rowCards({ key, cols, groups, active, addLabel, empty, totalHtml, extraHead = '', head = true, addTitle = '' }) {
    const tmpl = cols.map((c) => c.w || 'minmax(0, 1fr)').join(' ') + ' 76px';
    const cell = (c, it, editing) => {
      const v = it[c.key] ?? '';
      if (!editing || c.readonly) {
        const shown = c.show ? c.show(v, it) : esc(v);
        return `<div class="rc-cell ${c.num ? 'num' : ''}">${shown !== '' && shown != null ? shown : (head ? '<span class="muted">–</span>' : '')}</div>`;
      }
      if (c.type === 'select') return `<div class="rc-cell"><select data-k="${c.key}" aria-label="${esc(c.label)}">${opts(c.options, v)}</select></div>`;
      if (c.type === 'combo') return `<div class="rc-cell"><input data-k="${c.key}" data-combo="${c.combo}" type="text" autocomplete="off" value="${esc(c.value ? c.value(it) : v)}" placeholder="${esc(c.ph || c.label)}" aria-label="${esc(c.label)}"></div>`;
      if (c.type === 'check') return `<div class="rc-cell"><label class="rc-check"><input type="checkbox" data-k="${c.key}" ${v ? 'checked' : ''}> ${esc(c.label)}</label></div>`;
      return `<div class="rc-cell ${c.num ? 'num' : ''}"><input data-k="${c.key}" type="${c.type || 'text'}" ${c.type === 'number' ? 'step="0.01"' : ''} value="${esc(v)}" placeholder="${esc(c.ph || c.label)}" aria-label="${esc(c.label)}"></div>`;
    };
    const row = (it) => {
      const on = active === it.id;
      return `<div class="rc-row ${on ? 'active' : ''}" data-rc="${key}" data-id="${it.id}" style="grid-template-columns:${tmpl}" ${on ? '' : 'tabindex="0" role="button"'}>
        ${cols.map((c) => cell(c, it, on)).join('')}
        <div class="rc-actions">${on
          ? `<button class="round sm" data-rc-del="${it.id}" title="Entfernen" aria-label="Entfernen">✕</button><button class="round sm dark" data-rc-save="${it.id}" title="Speichern" aria-label="Speichern">${icon('check', 14).replace(ICONS.check, '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</button>`
          : ''}</div>
      </div>`;
    };
    return `<div class="rc" data-rc-wrap="${key}">
      <div class="rc-addbar"><span class="rc-addtitle">${esc(addTitle || '')}</span>
        <div class="rc-actions">${extraHead}<button class="round dark" data-rc-add="${key}" title="${esc(addLabel)}" aria-label="${esc(addLabel)}">+</button></div></div>
      ${head ? `<div class="rc-head" style="grid-template-columns:${tmpl}">
        ${cols.map((c) => `<div class="${c.num ? 'num' : ''}">${esc(c.label)}</div>`).join('')}<div></div>
      </div>` : ''}
      ${groups.some((g) => g.items.length) ? groups.map((g) => `${g.name ? `<div class="rc-group"><span>${esc(g.name)}</span>${g.sub ? `<span>${g.sub}</span>` : ''}</div>` : ''}${g.items.map(row).join('')}`).join('') : `<div class="rc-empty">${empty}</div>`}
      ${totalHtml ? `<div class="rc-total">${totalHtml}</div>` : ''}
    </div>`;
  }
  // Verhalten: Klick aktiviert, Speichern übernimmt, Enter speichert, Esc bricht ab
  function bindRowCards(body, key, { list, onSave, onDelete, onAdd, rerender }) {
    const wrap = $(`[data-rc-wrap="${key}"]`, body); if (!wrap) return;
    const commit = (id) => {
      const it = list().find((x) => x.id === id); const r = $(`.rc-row[data-id="${id}"]`, wrap);
      if (it && r) $$('[data-k]', r).forEach((el) => { it[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
      if (it) onSave(it);
      ui.rcActive = null; save(); rerender();
    };
    wrap.addEventListener('click', (ev) => {
      const add = ev.target.closest('[data-rc-add]'); if (add) { const it = onAdd(); ui.rcActive = it.id; save(); rerender(); setTimeout(() => $(`.rc-row[data-id="${it.id}"] [data-k]`, body)?.focus(), 30); return; }
      const sv = ev.target.closest('[data-rc-save]'); if (sv) return commit(sv.dataset.rcSave);
      const del = ev.target.closest('[data-rc-del]'); if (del) { onDelete(del.dataset.rcDel); ui.rcActive = null; save(); rerender(); return; }
      const r = ev.target.closest('.rc-row:not(.active)');
      if (r) {
        if (ui.rcActive && ui.rcActive !== r.dataset.id) commit(ui.rcActive);
        ui.rcActive = r.dataset.id; rerender();
        setTimeout(() => $(`.rc-row[data-id="${r.dataset.id}"] [data-k]`, body)?.focus(), 30);
      }
    });
    wrap.addEventListener('keydown', (ev) => {
      const r = ev.target.closest('.rc-row'); if (!r) return;
      if (!r.classList.contains('active') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); r.click(); return; }
      if (r.classList.contains('active') && ev.key === 'Enter' && ev.target.tagName !== 'SELECT') { ev.preventDefault(); commit(r.dataset.id); }
      if (r.classList.contains('active') && ev.key === 'Escape') {
        ev.preventDefault(); ev.stopPropagation();
        const it = list().find((x) => x.id === r.dataset.id);
        if (it && it._new) onDelete(it.id);
        ui.rcActive = null; save(); rerender();
      }
    });
  }

// Partner einer Budget-Position: verknüpft (Relationships) oder frei eingetragen
function costPartnerName(c) {
  if (c.partnerId?.startsWith('loc:')) return locById(c.partnerId.slice(4))?.name || c.partnerName || '';
  return partnerById(c.partnerId)?.name || c.partnerName || '';
}
function linkCostPartner(c) {
  const name = String(c.partnerName || '').trim(); c.partnerName = name;
  const key = name.toLowerCase();
  const p = state.partners.find((x) => x.name.trim().toLowerCase() === key);
  const l = !p && state.locations.find((x) => x.name.trim().toLowerCase() === key);
  c.partnerId = !name ? '' : p ? p.id : l ? 'loc:' + l.id : '';
}
function comboItems(kind, q) {
  const all = [...state.partners.map((p) => ({ name: p.name, meta: p.category || 'Partner', img: p.image })), ...state.locations.map((l) => ({ name: l.name, meta: 'Location', img: l.image }))];
  const t = q.trim().toLowerCase();
  return all.filter((x) => x.name && (!t || x.name.toLowerCase().includes(t))).sort((a, b) => (b.name.toLowerCase().startsWith(t)) - (a.name.toLowerCase().startsWith(t))).slice(0, 8);
}

function tabBudget(e, body) {
    const planned = plannedCosts(e), actual = actualCosts(e), budget = num(e.budget);
    const exp = expectedGuests(e), rev = exp * num(e.price);
    const cols = [
      { key: 'label', label: 'Posten', w: 'minmax(140px, 1.6fr)', ph: 'z. B. Blumen' },
      { key: 'section', label: 'Section', type: 'select', options: sectionOpts(e), w: 'minmax(110px, 1fr)' },
      { key: 'partnerName', label: 'Partner', type: 'combo', combo: 'partners', ph: 'Name eingeben …', value: costPartnerName, w: 'minmax(130px, 1fr)', show: (v, it) => esc(costPartnerName(it)) },
      { key: 'planned', label: 'Geplant', type: 'number', num: true, w: 'minmax(110px, .8fr)', show: (v) => v === '' ? '' : `<small class="rc-k">geplant</small> ${eur(num(v))}` },
      { key: 'actual', label: 'Tatsächlich', type: 'number', num: true, w: 'minmax(120px, .8fr)', show: (v) => v === '' ? '' : `<small class="rc-k">tatsächlich</small> ${eur(num(v))}` },
      { key: 'paid', label: 'Bezahlt', type: 'check', w: 'minmax(80px, .6fr)', show: (v) => v ? badge('Bezahlt', 'sage') : badge('Offen', 'sand') },
    ];
    const groups = costSections(e).map(({ name, items }) => ({ name, items, sub: eur(items.reduce((s, c) => s + (num(c.actual) || num(c.planned)), 0)) }));
    // Budget-Card: Betrag per Stift ändern, Balken zeigt verplant / bezahlt / frei
    const paidSum = e.costs.filter((c) => c.paid).reduce((s, c) => s + (num(c.actual) || num(c.planned)), 0);
    const used = Math.max(planned, actual);
    const free = budget - used;
    const base = Math.max(budget, used, 1);
    const pct = (v) => Math.max(0, Math.min(100, (v / base) * 100));
    body.innerHTML = `
      <section class="bk">
        <div class="bk-card">
          <span class="bk-label">Budget</span>
          ${ui.budgetEdit
            ? `<form class="bh-edit" id="bhForm"><span class="bh-cur">€</span><input id="bhInput" type="number" min="0" step="10" value="${esc(e.budget)}" placeholder="0" aria-label="Budget in Euro"><button class="round sm dark" title="Speichern" aria-label="Speichern">${icon('check', 14).replace(ICONS.check, '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</button></form>`
            : `<div class="bk-value">${budget ? eur(budget) : '–'}<button class="round sm" id="bhEdit" title="Budget ändern" aria-label="Budget ändern">${icon('pen', 15)}</button></div>`}
        </div>
        <div class="bk-card"><span class="bk-label">Verplant</span><div class="bk-value">${eur(used)}</div></div>
        <div class="bk-card ${free < 0 ? 'over' : ''}"><span class="bk-label">${free >= 0 ? 'Noch frei' : 'Über Budget'}</span><div class="bk-value">${budget ? eur(Math.abs(free)) : '–'}</div></div>
        <div class="bk-bar ${free < 0 ? 'over' : ''}"><div style="width:${budget ? Math.min(100, (used / budget) * 100) : 0}%"></div></div>
        <span class="bk-note">${budget ? `${Math.round((used / budget) * 100)} % des Budgets verplant` : 'Trag oben ein Budget ein – dann rechnet alles automatisch mit.'}</span>
      </section>
      ${rowCards({
        key: 'cost', cols, groups, active: ui.rcActive, addLabel: 'Posten hinzufügen', head: false, addTitle: '',
        extraHead: e.costs.length === 0 ? `<button class="btn sm" data-a="cost-template" data-id="${e.id}">Typische Posten</button>` : '',
        empty: 'Noch keine Kosten geplant – mit <strong>+</strong> eine Position anlegen.',
        totalHtml: `<span>Gesamt</span>
          <span><small>Geplant</small>${eur(planned)}</span>
          <span><small>Tatsächlich</small>${eur(actual)}</span>
          <span><small>${budget ? (budget - planned >= 0 ? 'Noch frei' : 'Über Budget') : 'Budget'}</small>${budget ? eur(Math.abs(budget - planned)) : '–'}</span>`,
      })}`;
    const be = $('#bhEdit', body);
    if (be) be.addEventListener('click', () => { ui.budgetEdit = true; renderEvent(e.id); setTimeout(() => { const i = $('#bhInput'); i?.focus(); i?.select(); }, 30); });
    const bf = $('#bhForm', body);
    if (bf) {
      bf.addEventListener('submit', (ev) => { ev.preventDefault(); e.budget = $('#bhInput').value; ui.budgetEdit = false; save(); renderEvent(e.id); toast('Budget gespeichert'); });
      $('#bhInput').addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); ui.budgetEdit = false; renderEvent(e.id); } });
    }
    bindRowCards(body, 'cost', {
      list: () => e.costs,
      onAdd: () => { const c = { id: uid(), label: '', section: ui.lastSection || 'Event', partnerId: '', planned: '', actual: '', paid: false, _new: true }; e.costs.push(c); return c; },
      onSave: (c) => { delete c._new; ui.lastSection = c.section; if (!c.label.trim()) c.label = 'Neuer Posten'; linkCostPartner(c); },
      onDelete: (id) => { e.costs = e.costs.filter((x) => x.id !== id); },
      rerender: () => renderEvent(e.id),
    });
  }

  // Graphic Elements: Flyer, Poster, Menükarten … zum Drucken
  const GRAPHIC_KINDS = ['Flyer', 'Poster', 'Menükarte', 'Einladung', 'Tischkarte', 'Sticker / Label', 'Goodie-Bag-Karte', 'Social Media', 'Sonstiges'];
  const GRAPHIC_STATUS = ['Entwurf', 'Final', 'Im Druck', 'Gedruckt'];
  const GRAPHIC_STATUS_CLS = { 'Entwurf': 'sand', 'Final': 'rose', 'Im Druck': 'sky', 'Gedruckt': 'sage' };
  const graphicThumb = (g) => g.file && /^data:image\//.test(g.file)
    ? `<div class="g-thumb" style="background-image:url('${esc(g.file)}')"></div>`
    : `<div class="g-thumb doc"><span>${esc((g.fileName || '').split('.').pop().toUpperCase() || 'DATEI')}</span></div>`;

  function editGraphic(e, id) {
    const g = id ? e.graphics.find((x) => x.id === id) : null;
    openForm({
      title: g ? 'Grafik bearbeiten' : 'Grafik hochladen', drawer: true,
      fields: [
        { name: 'file', label: 'Datei (PDF oder Bild, max. 8 MB)', type: 'file', full: true },
        { name: 'name', label: 'Name', required: true, full: true, placeholder: 'z. B. Flyer Vorderseite' },
        { name: 'kind', label: 'Art', type: 'select', options: GRAPHIC_KINDS },
        { name: 'status', label: 'Status', type: 'select', options: GRAPHIC_STATUS },
        { name: 'format', label: 'Format', placeholder: 'z. B. A5, 10×15 cm' },
        { name: 'qty', label: 'Auflage (Stück)', type: 'number', min: 0 },
        { name: 'printer', label: 'Druckerei', full: true, placeholder: 'z. B. Copyshop, Online-Druckerei' },
        { name: 'notes', label: 'Notizen', type: 'textarea', rows: 3, full: true, placeholder: 'Papier, Veredelung, Deadline …' },
      ],
      values: g || { kind: 'Flyer', status: 'Entwurf', format: 'A5' },
      onSave: (d) => {
        if (!d.name.trim() && d.fileName) d.name = d.fileName.replace(/\.[^.]+$/, '');
        if (g) Object.assign(g, d); else e.graphics.push({ id: uid(), ...d });
        save(); route(); toast('Grafik gespeichert');
      },
      onDelete: g ? () => { e.graphics = e.graphics.filter((x) => x.id !== g.id); save(); route(); toast('Grafik gelöscht'); } : null,
    });
  }

  function tabGraphics(e, body) {
    body.innerHTML = `
      <div class="toolbar"><button class="btn primary" data-a="new-graphic">+ Datei hochladen</button>
        <span class="small muted">${e.graphics.length} Dateien · ${e.graphics.filter((g) => g.status === 'Gedruckt').length} gedruckt</span></div>
      ${e.graphics.length ? `<div class="g-grid">${e.graphics.map((g) => `
        <div class="card g-card" data-a="edit-graphic" data-id="${g.id}" tabindex="0">
          ${graphicThumb(g)}
          <div class="g-body">
            <div class="top" style="display:flex;justify-content:space-between;gap:.5rem;align-items:center"><strong class="ellipsis">${esc(g.name)}</strong>${badge(g.status, GRAPHIC_STATUS_CLS[g.status])}</div>
            <div class="small muted ellipsis">${[g.kind, g.format, num(g.qty) ? num(g.qty) + ' Stück' : ''].filter(Boolean).map(esc).join(' · ')}</div>
            ${g.file ? `<div class="pillbar"><span class="grow small ellipsis">${esc(g.fileName || 'Datei')}</span><button class="pill-btn" data-a="open-graphic" data-id="${g.id}" style="border:0;cursor:pointer;font:inherit;font-size:.78rem">Öffnen</button></div>` : '<div class="small muted">Noch keine Datei</div>'}
          </div>
        </div>`).join('')}</div>`
        : '<section class="tile"><div class="empty">Noch keine Grafiken. Lade hier Flyer, Poster oder Menükarten hoch, die du drucken willst.</div></section>'}`;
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
      if (el.dataset.f === 'done') setTaskStatus(k, el.checked ? 'done' : 'todo');
      else k[el.dataset.f] = el.value;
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
    const cols = [
      { key: 'name', label: 'Name', w: 'minmax(130px, 1.3fr)', ph: 'Name', show: (v, it) => `${esc(v)}${it.memberId ? ' <span class="gp-tag">Community</span>' : ''}` },
      { key: 'contact', label: 'Kontakt', w: 'minmax(130px, 1.2fr)', ph: 'Insta / Tel. / Mail' },
      { key: 'count', label: 'Personen', type: 'number', num: true, w: 'minmax(70px, .5fr)' },
      { key: 'rsvp', label: 'Rückmeldung', type: 'select', options: RSVP, w: 'minmax(110px, .8fr)', show: (v) => badge(v, RSVP_CLS[v]) },
      { key: 'diet', label: 'Ernährung / Allergien', w: 'minmax(140px, 1.2fr)', ph: 'z. B. vegan' },
    ];
const cap = num(e.capacity);
// Plus öffnet eine Auswahl aus der Community
const linked = new Set(e.guests.map((g) => g.memberId).filter(Boolean));
const pick = ui.guestPick;
const q = (ui.guestQ || '').toLowerCase();
const mem = pick ? state.members.filter((m) => !q || `${m.first} ${m.last} ${m.insta} ${m.job || ''}`.toLowerCase().includes(q))
  .sort((a, b) => (linked.has(a.id) - linked.has(b.id)) || `${a.first} ${a.last}`.localeCompare(`${b.first} ${b.last}`)) : [];
const pickerHtml = pick ? `<section class="gp">
    <div class="gp-head"><h2 class="tile-title">Aus der Community hinzufügen</h2>
      <input type="search" class="gp-search" id="gpSearch" placeholder="Suchen…" value="${esc(ui.guestQ || '')}" autocomplete="off"></div>
    <div class="gp-list">${mem.length ? mem.map((m) => {
      const on = pick.has(m.id), done = linked.has(m.id);
      return `<button type="button" class="gp-item ${on ? 'on' : ''} ${done ? 'done' : ''}" data-gp="${m.id}" ${done ? 'disabled' : ''}>
        <span class="gp-av">${esc(((m.first || '')[0] || '') + ((m.last || '')[0] || ''))}</span>
        <span class="gp-name"><strong>${esc(`${m.first} ${m.last}`.trim())}</strong><small class="muted">${esc([m.job, m.insta].filter(Boolean).join(' · '))}</small></span>
        <span class="gp-check">${done ? '<small class="muted">schon dabei</small>' : on ? icon('check', 14).replace(ICONS.check, '<path d="M5 12.5l4.5 4.5L19 7.5"/>') : ''}</span></button>`;
    }).join('') : `<div class="rc-empty">${state.members.length ? 'Niemand gefunden.' : 'Noch keine Community-Mitglieder.'}</div>`}</div>
    <div class="gp-foot"><button type="button" class="btn sm" id="gpCancel">Abbrechen</button><span class="grow"></span>
      <button type="button" class="btn sm" id="gpBlank">Gast ohne Community</button>
      <button type="button" class="btn sm primary" id="gpAdd" ${pick.size ? '' : 'disabled'}>${pick.size ? `${pick.size} hinzufügen` : 'Hinzufügen'}</button></div>
  </section>` : '';
    body.innerHTML = `
      <div class="toolbar">${badge(sum('zugesagt') + ' zugesagt', 'sage')}${badge(sum('offen') + ' offen', 'sand')}${badge(sum('abgesagt') + ' abgesagt')}${cap ? badge(Math.max(0, cap - sum('zugesagt')) + ' Plätze frei', 'rose') : ''}</div>
      ${pickerHtml}
      ${rowCards({
        key: 'guest', cols, groups: [{ name: '', items: e.guests }], active: ui.rcActive, addLabel: 'Gast hinzufügen', addTitle: 'Gästeliste',
        empty: 'Noch keine Gäste – mit <strong>+</strong> oben rechts einen Gast anlegen.',
        totalHtml: `<span>Gesamt</span>
          <span><small>Zugesagt</small>${sum('zugesagt')} Pers.</span>
          <span><small>Offen</small>${sum('offen')} Pers.</span>
          <span><small>${cap ? 'Plätze frei' : 'Abgesagt'}</small>${cap ? Math.max(0, cap - sum('zugesagt')) : sum('abgesagt')}</span>`,
      })}
      ${diets.length ? `<section class="tile" style="margin-top:12px"><h2 class="tile-title">Für die Küche</h2><ul class="list">${diets.map((g) => `<li><span class="grow">${esc(g.name)}</span>${esc(g.diet)}</li>`).join('')}</ul></section>` : ''}`;
    bindRowCards(body, 'guest', {
      list: () => e.guests,
      onAdd: () => { const g = { id: uid(), name: '', contact: '', count: 1, rsvp: 'offen', diet: '', _new: true }; e.guests.push(g); return g; },
      onSave: (g) => { delete g._new; g.count = Math.max(1, num(g.count) || 1); if (!g.name.trim()) g.name = 'Gast'; },
      onDelete: (id) => { e.guests = e.guests.filter((x) => x.id !== id); },
    rerender: () => renderEvent(e.id),
  });
  // Community-Auswahl
  const addBtn = $('[data-rc-add="guest"]', body);
  if (addBtn) addBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!state.members.length) return; // keine Community: normales Anlegen
    ui.guestPick = ui.guestPick ? null : new Set(); ui.guestQ = ''; ui.rcActive = null; renderEvent(e.id);
    setTimeout(() => $('#gpSearch')?.focus(), 30);
  }, true);
  if (pick) {
    const gs = $('#gpSearch', body);
    gs.addEventListener('input', () => { ui.guestQ = gs.value; const p = gs.selectionStart; renderEvent(e.id); const n = $('#gpSearch'); n.focus(); n.setSelectionRange(p, p); });
    gs.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); ui.guestPick = null; renderEvent(e.id); } });
    $$('[data-gp]', body).forEach((b) => b.addEventListener('click', () => { const id = b.dataset.gp; pick.has(id) ? pick.delete(id) : pick.add(id); renderEvent(e.id); }));
    $('#gpCancel', body).addEventListener('click', () => { ui.guestPick = null; renderEvent(e.id); });
    $('#gpBlank', body).addEventListener('click', () => {
      ui.guestPick = null; const g = { id: uid(), name: '', contact: '', count: 1, rsvp: 'offen', diet: '', _new: true }; e.guests.push(g); ui.rcActive = g.id; save(); renderEvent(e.id);
      setTimeout(() => $(`.rc-row[data-id="${g.id}"] [data-k]`)?.focus(), 30);
    });
    $('#gpAdd', body).addEventListener('click', () => {
      state.members.filter((m) => pick.has(m.id)).forEach((m) => e.guests.push({ id: uid(), memberId: m.id, name: `${m.first} ${m.last}`.trim(), contact: m.insta || m.email || '', count: 1, rsvp: 'offen', diet: '' }));
      const n = pick.size; ui.guestPick = null; save(); renderEvent(e.id); toast(`${n} ${n === 1 ? 'Gast' : 'Gäste'} hinzugefügt`);
    });
  }
}

  // ====================================================================
  // Stammdaten
  // ====================================================================
  const LOC_FIELDS = [
    { name: 'photos', label: 'Moodboard', type: 'media', full: true, showLabel: true },
    { name: 'name', label: 'Name', required: true, full: true },
    { name: 'address', label: 'Adresse', full: true },
    { name: 'city', label: 'Stadt', placeholder: 'z. B. Bielefeld' },
    { name: 'capacity', label: 'Kapazität (Personen)', type: 'number', min: 0 },
    { name: 'priceInfo', label: 'Preis / Konditionen', placeholder: 'z. B. 400 € pro Abend' },
    { name: 'status', label: 'Status', type: 'select', options: LOC_STATUS },
    { name: 'contact', label: 'Ansprechpartner:in' },
    { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'email', label: 'E-Mail', type: 'email' },
    { name: 'website', label: 'Website' },
    { name: 'instagram', label: 'Instagram', placeholder: '@…' },
    { name: 'notes', label: 'Notizen', type: 'textarea', full: true, placeholder: 'Licht, Küche, Ausstattung, Vor- & Nachteile …' },
  ];
  const PARTNER_FIELDS = [
    { name: 'photos', label: 'Moodboard', type: 'media', full: true, showLabel: true },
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
  // Bilder: Galerie im Formular, erstes Bild = Titelbild der Card
  const photosOf = (x) => Array.isArray(x?.photos) && x.photos.length ? x.photos : (x?.image ? [{ type: 'image', src: x.image }] : []);
  const applyPhotos = (d) => {
    try { d.photos = JSON.parse(d.photos || '[]'); } catch { d.photos = []; }
    const first = d.photos.find((m) => m.type !== 'video') || d.photos[0];
    d.image = first ? (first.type === 'video' ? first.poster || '' : first.src) : '';
    return d;
  };

  function editLocation(id, after) {
    const l = id ? locById(id) : null;
    openForm({
      title: l ? 'Location bearbeiten' : 'Neue Location', fields: LOC_FIELDS, drawer: true, values: l ? { ...l, photos: photosOf(l) } : { status: 'In Prüfung', photos: [] },
      onSave: (d) => {
        applyPhotos(d);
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
      title: p ? 'Partner bearbeiten' : 'Neuer Partner', fields: PARTNER_FIELDS, drawer: true,
      values: p ? { ...p, photos: photosOf(p) } : { category: ui.partnerCat !== 'alle' ? ui.partnerCat : 'Catering', rating: '0', photos: [] },
      onSave: (d) => {
        applyPhotos(d);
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
  // Untere Leiste wie in der Vorlage: Link (Website/Insta) + schwarzer Pillen-Button
  const linkBar = (x, editAction) => {
    const web = safeUrl(x.website), insta = x.instagram ? instaUrl(x.instagram) : '';
    const href = web || insta;
    const label = web ? web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : insta ? '@' + insta.split('/').pop() : 'Keine Website hinterlegt';
    return `<div class="card-links">
      ${href ? `<a class="link-pill" href="${esc(href)}" target="_blank" rel="noopener" data-stop>${icon(web ? 'globe' : 'insta', 14)}${web ? 'Website' : 'Instagram'}</a>` : '<span class="small muted">Keine Website</span>'}
      <button class="pill-btn" data-a="${editAction}" data-id="${x.id}">Details</button>
    </div>`;
  };

  const starSvg = '<svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  // Einheitliche Card für Locations und Partner
  function relCard(x, isLoc) {
    const used = isLoc ? state.events.filter((e) => e.locationId === x.id) : state.events.filter((e) => e.costs.some((c) => c.partnerId === x.id));
    const chip = isLoc ? badge(x.status, LOC_STATUS_CLS[x.status]) : badge(x.category, 'rose');
    const rows = isLoc ? [
      iconRow('pin', esc(x.address)),
      iconRow('people', x.capacity ? `bis <strong>${esc(x.capacity)}</strong> Personen` : ''),
      iconRow('euro', esc(x.priceInfo)),
    ] : [
      iconRow('star', num(x.rating) ? `<span class="stars">${'★'.repeat(num(x.rating))}<span class="muted">${'★'.repeat(5 - num(x.rating))}</span></span>` : ''),
      iconRow('euro', esc(x.priceInfo)),
      iconRow('phone', x.phone ? esc(x.phone) : ''),
    ];
    return `<div class="card entity rel-card" data-a="${isLoc ? 'view-location' : 'view-partner'}" data-id="${x.id}" tabindex="0">
      <div class="card-img" style="background-image:url('${esc(safeUrl(x.image) || pickImage(x.id))}')">
        <button class="fav-btn ${x.fav ? 'on' : ''}" data-a="toggle-fav" data-kind="${isLoc ? 'loc' : 'par'}" data-id="${x.id}" title="${x.fav ? 'Aus Favoriten entfernen' : 'Zu Favoriten'}" aria-label="${x.fav ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}" aria-pressed="${x.fav ? 'true' : 'false'}">${starSvg}</button>
      </div>
      <div class="chip-row">${chip}</div>
      <h3 class="card-title">${esc(x.name)}</h3>
      <div class="card-sub">${used.length ? (isLoc ? 'Genutzt für: ' : 'Gebucht für: ') + used.map((e) => esc(e.title)).join(', ') : (isLoc ? 'Location' : 'Partner')}</div>
      <ul class="icon-list">
        ${iconRow('user', x.contact ? `<span class="muted">Ansprechpartner:in</span> ${esc(x.contact)}` : '<span class="muted">Ansprechpartner:in offen</span>')}
        ${rows.join('')}
      </ul>
      ${linkBar(x, isLoc ? 'edit-location' : 'edit-partner')}
    </div>`;
  }

  // Leseansicht im Seitenpanel, Stift oben rechts zum Bearbeiten
  function viewRelation(id, isLoc) {
    const x = isLoc ? locById(id) : partnerById(id);
    if (!x) return;
    // Gleiche Zeile nochmal geklickt: Panel schließen
    if (modal.open && modal.dataset.view === 'rel:' + id) { modal.close(); document.body.classList.remove('drawer-open'); delete modal.dataset.view; return; }
    const used = isLoc ? state.events.filter((e) => e.locationId === x.id) : state.events.filter((e) => e.costs.some((c) => c.partnerId === x.id));
    const web = safeUrl(x.website), insta = x.instagram ? instaUrl(x.instagram) : '';
    const line = (ic, label, val) => val ? `<li><span class="ic">${icon(ic)}</span><div><div class="small muted">${label}</div><div>${val}</div></div></li>` : '';
    modal.classList.add('drawer');
    modal.innerHTML = `
      <div class="modal-form detail-view">
        <div class="modal-head"><h2>${esc(x.name)}</h2>
          <div class="hero-links">
            <button class="round" data-a="${isLoc ? 'edit-location' : 'edit-partner'}" data-id="${x.id}" title="Bearbeiten" aria-label="Bearbeiten">${icon('pen', 16)}</button>
            <button class="round" data-m="close" title="Schließen" aria-label="Schließen">✕</button>
          </div>
        </div>
        <div class="detail-scroll">
          <div class="card-img detail-img" style="background-image:url('${esc(safeUrl(x.image) || pickImage(x.id))}')"></div>
          ${photosOf(x).length ? `<div class="detail-mood-head"><span>Moodboard</span><span class="small muted">${photosOf(x).length} ${photosOf(x).length === 1 ? 'Bild' : 'Bilder'}</span></div>` : ''}
          ${photosOf(x).length ? `<div class="detail-mood">${photosOf(x).map((m) => m.type === 'video'
            ? `<video src="${m.src}" ${m.poster ? `poster="${m.poster}"` : ''} controls playsinline></video>`
            : `<img src="${esc(safeUrl(m.src))}" alt="" data-a="zoom" loading="lazy">`).join('')}</div>` : ''}
          <div class="chip-row">${isLoc ? badge(x.status, LOC_STATUS_CLS[x.status]) : badge(x.category, 'rose')}</div>
          <ul class="detail-list">
            ${isLoc ? line('pin', 'Adresse', esc(x.address)) : ''}
            ${isLoc ? line('people', 'Kapazität', x.capacity ? `bis ${esc(x.capacity)} Personen` : '') : ''}
            ${!isLoc && num(x.rating) ? line('star', 'Bewertung', `<span class="stars">${'★'.repeat(num(x.rating))}<span class="muted">${'★'.repeat(5 - num(x.rating))}</span></span>`) : ''}
            ${line('euro', 'Preis / Konditionen', esc(x.priceInfo))}
            ${line('user', 'Ansprechpartner:in', esc(x.contact))}
            ${line('phone', 'Telefon', x.phone ? `<a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>` : '')}
            ${line('mail', 'E-Mail', x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : '')}
            ${line('link', 'Website', web ? `<a href="${esc(web)}" target="_blank" rel="noopener">Website öffnen ↗</a>` : '')}
            ${line('insta', 'Instagram', insta ? `<a href="${esc(insta)}" target="_blank" rel="noopener">@${esc(insta.split('/').pop())} ↗</a>` : '')}
            ${line('cal', isLoc ? 'Genutzt für' : 'Gebucht für', used.map((e) => `<a href="#/event/${e.id}">${esc(e.title)}</a>`).join(', '))}
          </ul>
          ${x.notes ? `<div class="read-notes">${esc(x.notes)}</div>` : ''}
        </div>
      </div>`;
    $('[data-m=close]', modal).addEventListener('click', () => modal.close());
    const push = window.matchMedia('(min-width: 861px)').matches;
    if (modal.open) modal.close();
    if (push) { modal.show(); document.body.classList.add('drawer-open'); } else modal.showModal();
    modal.dataset.view = 'rel:' + id;
  }

// Newsletter-Übersicht im Seitenpanel, Stift öffnet den Editor
function viewNewsletter(id) {
  const n = state.newsletters.find((x) => x.id === id);
  if (!n) return;
  if (modal.open && modal.dataset.view === 'nl:' + id) { modal.close(); document.body.classList.remove('drawer-open'); delete modal.dataset.view; return; }
  const ev = eventById(n.eventId || (n.blocks || []).find((b) => b.type === 'event')?.eventId);
  const line = (ic, label, val) => val ? `<li><span class="ic">${icon(ic)}</span><div><div class="small muted">${label}</div><div>${val}</div></div></li>` : '';
  modal.classList.add('drawer');
  modal.innerHTML = `
    <div class="modal-form detail-view">
      <div class="modal-head"><h2>${esc(n.subject || 'Newsletter')}</h2>
        <div class="hero-links">
          <button class="round" data-a="edit-newsletter" data-id="${n.id}" title="Bearbeiten" aria-label="Bearbeiten">${icon('pen', 16)}</button>
          <button class="round" data-m="close" title="Schließen" aria-label="Schließen">✕</button>
        </div>
      </div>
      <div class="detail-scroll">
        <div class="chip-row">${badge(n.status, NL_STATUS_CLS[n.status])}</div>
        <ul class="detail-list">
          ${line('mail', 'Betreff', esc(n.subject))}
          ${line('tag', 'Vorschautext', esc(n.preheader))}
          ${line('cal', 'Versand', n.date ? `${fmtLong(n.date)}${n.time ? ', ' + esc(n.time) + ' Uhr' : ''}` : '<span class="muted">Noch kein Datum</span>')}
          ${line('people', 'Empfänger', esc(n.audience || 'Alle'))}
          ${line('cal', 'Event', ev ? `<a href="#/event/${ev.id}">${esc(ev.title)}</a>` : '')}
        </ul>
        <div class="detail-mood-head"><span>Vorschau</span><span class="small muted">${(n.blocks || []).length} Blöcke</span></div>
        <div class="nl-mini"><iframe title="Newsletter-Vorschau" sandbox="allow-same-origin" scrolling="no"></iframe></div>
      </div>
    </div>`;
  $('[data-m=close]', modal).addEventListener('click', () => modal.close());
  const push = window.matchMedia('(min-width: 861px)').matches;
  if (modal.open) modal.close();
  if (push) { modal.show(); document.body.classList.add('drawer-open'); } else modal.showModal();
  modal.dataset.view = 'nl:' + id;
  const fr = $('.nl-mini iframe', modal);
  fr.srcdoc = newsletterHtml(n);
  // Nur das Panel scrollt: Vorschau immer so hoch wie ihr Inhalt
  fr.addEventListener('load', () => {
    try {
      const d = fr.contentDocument; d.documentElement.style.overflow = 'hidden'; d.body.style.overflow = 'hidden';
      const fit = () => { fr.style.height = '0px'; fr.style.height = d.documentElement.scrollHeight + 'px'; };
      fit(); d.querySelectorAll('img').forEach((im) => im.complete || im.addEventListener('load', fit));
    } catch {}
  });
}

function renderStammdaten() {
    const q = ui.stammSearch.trim().toLowerCase();
    const match = (x) => (!ui.favOnly || x.fav) && (!q || Object.values(x).some((v) => typeof v === 'string' && !v.startsWith('data:') && v.toLowerCase().includes(q)));
    const isLoc = ui.stammTab === 'locations';
    let content;
    if (isLoc) {
      const list = state.locations.filter(match).filter((l) => !ui.cityFilter || ui.cityFilter === 'alle' || cityOf(l) === ui.cityFilter).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || LOC_STATUS.indexOf(a.status) - LOC_STATUS.indexOf(b.status) || a.name.localeCompare(b.name));
      content = `<div class="entity-grid">${list.map((l) => relCard(l, true)).join('')}<button class="add-card" style="min-height:160px" data-a="new-location">+ Location hinzufügen</button></div>`;
    } else {
      const list = state.partners.filter((p) => (ui.partnerCat === 'alle' || p.category === ui.partnerCat) && match(p)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
      const cats = [...new Set(state.partners.map((p) => p.category))];
      content = `
        <div class="toolbar"><div class="segmented">${['alle', ...PARTNER_CATS, ...cats.filter((c) => !PARTNER_CATS.includes(c))].map((c) => `<button data-a="partner-cat" data-c="${esc(c)}" class="${ui.partnerCat === c ? 'active' : ''}">${c === 'alle' ? 'Alle' : esc(c)}</button>`).join('')}</div></div>
        <div class="entity-grid">${list.map((p) => relCard(p, false)).join('')}<button class="add-card" style="min-height:160px" data-a="new-partner">+ Partner hinzufügen</button></div>`;
    }
    // Tabellarische Ansicht: Zeilen als Cards mit Bild links
    if (ui.stammView === 'table') {
      const dash = '<span class="muted">–</span>';
      const thumb = (x) => `<div class="rr-img" style="background-image:url('${esc(safeUrl(x.image) || pickImage(x.id))}')"></div>`;
      const webLink = (x) => {
        const web = safeUrl(x.website), insta = x.instagram ? instaUrl(x.instagram) : '';
        const href = web || insta; if (!href) return dash;
        return `<a class="link-pill" href="${esc(href)}" target="_blank" rel="noopener" data-stop>${icon(web ? 'globe' : 'insta', 13)}${web ? 'Website' : 'Instagram'}</a>`;
      };
      if (isLoc) {
        const list = state.locations.filter(match).filter((l) => ui.cityFilter === 'alle' || !ui.cityFilter || cityOf(l) === ui.cityFilter).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || cityOf(a).localeCompare(cityOf(b)) || a.name.localeCompare(b.name));
        content = `<div class="rr-wrap"><div class="rr-head rr-loc"><span></span><span>Name</span><span>Stadt</span><span>Adresse</span><span>Kapazität</span><span>Ansprechpartner:in</span><span>Website</span><span></span></div>
          <div class="rr-list">${list.map((l) => `<div class="rr rr-loc" data-a="view-location" data-id="${l.id}" tabindex="0">
            ${thumb(l)}
            <div class="rr-name"><strong class="ellipsis">${l.fav ? '<span class="fav-mini">★</span> ' : ''}${esc(l.name)}</strong>${badge(l.status, LOC_STATUS_CLS[l.status])}</div>
            <div>${esc(cityOf(l)) || dash}</div>
            <div class="ellipsis">${esc(l.address) || dash}</div>
            <div>${l.capacity ? 'bis ' + esc(l.capacity) : dash}</div>
            <div class="ellipsis">${esc(l.contact) || dash}</div>
            <div class="ellipsis">${webLink(l)}</div>
            <button class="round sm rr-edit" data-a="edit-location" data-id="${l.id}" title="Bearbeiten" aria-label="${esc(l.name)} bearbeiten">${icon('pen', 15)}</button>
          </div>`).join('') || '<div class="tile empty">Keine Locations gefunden.</div>'}</div></div>`;
      } else {
        const list = state.partners.filter((p) => (ui.partnerCat === 'alle' || p.category === ui.partnerCat) && match(p)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
        const cats = [...new Set(state.partners.map((p) => p.category))];
        content = `<div class="toolbar"><div class="segmented">${['alle', ...PARTNER_CATS, ...cats.filter((c) => !PARTNER_CATS.includes(c))].map((c) => `<button data-a="partner-cat" data-c="${esc(c)}" class="${ui.partnerCat === c ? 'active' : ''}">${c === 'alle' ? 'Alle' : esc(c)}</button>`).join('')}</div></div>
          <div class="rr-wrap"><div class="rr-head rr-par"><span></span><span>Unternehmen</span><span>Bewertung</span><span>Ansprechpartner:in</span><span>Telefon</span><span>E-Mail</span><span>Website</span><span></span></div>
          <div class="rr-list">${list.map((p) => `<div class="rr rr-par" data-a="view-partner" data-id="${p.id}" tabindex="0">
            ${thumb(p)}
            <div class="rr-name"><strong class="ellipsis">${p.fav ? '<span class="fav-mini">★</span> ' : ''}${esc(p.name)}</strong>${badge(p.category, 'rose')}</div>
            <div class="stars">${num(p.rating) ? '★'.repeat(num(p.rating)) : dash}</div>
            <div class="ellipsis">${esc(p.contact) || dash}</div>
            <div class="ellipsis">${esc(p.phone) || dash}</div>
            <div class="ellipsis">${esc(p.email) || dash}</div>
            <div class="ellipsis">${webLink(p)}</div>
            <button class="round sm rr-edit" data-a="edit-partner" data-id="${p.id}" title="Bearbeiten" aria-label="${esc(p.name)} bearbeiten">${icon('pen', 15)}</button>
          </div>`).join('') || '<div class="tile empty">Keine Partner gefunden.</div>'}</div></div>`;
      }
    }
    // Stadt-Filter für Locations (Cards und Tabelle)
    const cities = [...new Set(state.locations.map(cityOf).filter(Boolean))].sort();
    const cityFilter = isLoc && cities.length ? `<select id="cityFilter" aria-label="Stadt filtern">${opts([['alle', 'Alle Städte'], ...cities.map((c) => [c, c])], ui.cityFilter || 'alle')}</select>` : '';
    app.innerHTML = `
      <div class="page-head">
        <div><h1>Relationship Management</h1></div>
        <div class="actions"><button class="btn primary" data-a="${isLoc ? 'new-location' : 'new-partner'}">+ ${isLoc ? 'Location' : 'Partner'}</button></div>
      </div>
      <div class="toolbar"><input type="search" id="stammSearch" placeholder="Suchen…" value="${esc(ui.stammSearch)}"></div>
      <div class="tabs-row">
        <div class="tabs" style="margin:0">
          <button data-a="stamm-tab" data-tab="locations" class="${isLoc ? 'active' : ''}">Locations · ${state.locations.length}</button>
          <button data-a="stamm-tab" data-tab="partners" class="${!isLoc ? 'active' : ''}">Partner & Dienstleister · ${state.partners.length}</button>
          <button data-a="fav-filter" class="fav-chip ${ui.favOnly ? 'active' : ''}" aria-pressed="${ui.favOnly ? 'true' : 'false'}">${starSvg}Favoriten · ${(isLoc ? state.locations : state.partners).filter((x) => x.fav).length}</button>
        </div>
        <div class="tabs-right">${cityFilter}<div class="segmented" role="group" aria-label="Ansicht">
          <button data-a="stamm-view" data-v="cards" class="${ui.stammView !== 'table' ? 'active' : ''}" title="Kachel-Ansicht">Cards</button>
          <button data-a="stamm-view" data-v="table" class="${ui.stammView === 'table' ? 'active' : ''}" title="Tabellen-Ansicht">Tabelle</button>
        </div></div>
      </div>
      ${content}`;
    const cf = $('#cityFilter');
    if (cf) cf.addEventListener('change', () => { ui.cityFilter = cf.value; renderStammdaten(); });
    const s = $('#stammSearch');
    s.addEventListener('input', () => {
      ui.stammSearch = s.value; const pos = s.selectionStart;
      renderStammdaten(); const n = $('#stammSearch'); n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  // ====================================================================
  // Identity (CI & Brand)
  // ====================================================================
  function renderCI() {
    // Brand Manual – nur zum Ansehen, Inhalte aus der Figma-Datei „AZAKÏ'S TABLE“
    const values = [
      ['Community', 'I think ahead, identify emerging possibilities, and design with a clear view of future needs.'],
      ['Creativity', 'I create solutions that include subtle, unexpected details that elevate the user experience beyond the standard.'],
      ['Inspiring', 'I maintain a refined, modern aesthetic with a focus on clarity, elegance, and visual consistency.'],
      ['Uplifting', 'I adapt quickly, work across different styles and formats, and deliver effective results in varied contexts.'],
    ];
    const personality = ['Authentic', 'Reliable', 'Innovative', 'Spirited'];
    const colors = [
      ['Background', '#FFFDF3', 'Hintergrund, Flächen'],
      ['Off black', '#2B2B2B', 'Text, Buttons, Logo'],
      ['App Grau', '#F3F3F1', 'Hintergrund im Management-Tool'],
      ['Sidebar', '#141414', 'Navigation'],
    ];
    app.innerHTML = `
      <div class="page-head"><div><h1>Identity</h1></div>
        <div class="actions"><a class="btn" href="assets/logo.png" download="azakis-table-logo.png">Logo herunterladen</a></div>
      </div>
      <div class="brand">
        <section class="tile b-logo-tile">
          <span class="b-label">Logo</span>
          <img class="b-logo" src="assets/logo.png" alt="Azakï's Table">
        </section>

        <section class="tile b-about">
          <span class="b-label">Über uns</span>
          <p class="b-garamond b-lead">Azakï community goods bringing together tasteful foods and drinks and the creative community.</p>
          <p class="b-garamond">Serving specialty coffee, matcha, and a selection of healthy snacks, Azakï offers a place to work, meet, and connect. The space is designed for creative and anyone interested in exchanging ideas, building relationships, and becoming part of a local community.</p>
        </section>

        <section class="tile b-slogan">
          <span class="b-label">Slogan</span>
          <div class="b-slogan-text">FOR THE PEOPLE.</div>
        </section>

        <section class="tile b-colors">
          <span class="b-label">Farben</span>
          <div class="b-swatches">${colors.map(([n, hex, use]) => `
            <div class="b-swatch"><div class="chip" style="background:${hex}"></div>
              <div><strong>${n}</strong><div class="small muted">${hex} · ${use}</div></div></div>`).join('')}</div>
        </section>

        <section class="tile b-type">
          <span class="b-label">Typografie</span>
          <div class="b-font"><div class="b-sample hand">Aa</div><div><strong>The Rose Atelier</strong><div class="small muted">Logo, Headlines, Schlagworte</div></div></div>
          <div class="b-font"><div class="b-sample garamond">Aa</div><div><strong>Apple Garamond Light</strong><div class="small muted">Fließtext, Statements</div></div></div>
          <div class="b-font"><div class="b-sample sans">Aa</div><div><strong>Satoshi</strong><div class="small muted">Interface, Social Captions</div></div></div>
        </section>

        <section class="tile b-mood">
          <div class="b-mood-head"><span class="b-label">My vibe</span><h2 class="b-hand-title">Community Event Vibe</h2><span></span></div>
          <div class="b-grid">${BRAND_IMAGES.map((src, i) => `<img src="${src}" alt="Community Event Vibe ${i + 1}" loading="lazy" data-a="zoom">`).join('')}</div>
        </section>

        <section class="tile b-statement">
          <span class="b-label">Vision, Mission, Purpose Statement</span>
          <p class="b-garamond b-big">My Vision is to open up a space for clean and tasty food to grab.</p>
        </section>
        <section class="tile b-statement">
          <span class="b-label">Purpose & Affirmation</span>
          <p class="b-garamond b-big">My purpose is to inspire and uplift through good and healthy food and environment.</p>
        </section>

        <section class="tile b-values">
          <span class="b-label">Core values</span>
          ${values.map(([w, t]) => `<div class="b-value"><div class="b-hand">${w}</div><p class="b-garamond">${t}</p></div>`).join('')}
        </section>

        <section class="tile b-personality">
          <span class="b-label">Brand Personality</span>
          <div class="b-personality-list">${personality.map((w) => `<div class="b-hand">${w}</div>`).join('')}</div>
        </section>
      </div>`;
  }

  // ====================================================================
  // Social Media
  // ====================================================================
  const postMedia = (p) => Array.isArray(p.media) && p.media.length ? p.media : (p.image ? [{ type: 'image', src: p.image }] : []);

  function editPost(id, preset = {}) {
    const p = id ? state.social.posts.find((x) => x.id === id) : null;
    openForm({
      title: p ? 'Post bearbeiten' : 'Neuen Post planen',
      fields: [
        { name: 'media', label: 'Medien', type: 'media', full: true },
        { name: 'format', label: 'Format', type: 'chips', options: POST_FORMATS, full: true },
        { name: 'status', label: 'Status', type: 'chips', options: POST_STATUS, full: true },
        { name: 'date', label: 'Datum', type: 'date' },
        { name: 'time', label: 'Uhrzeit', type: 'time' },
        { name: 'eventId', label: 'Zu Event (optional)', type: 'select', options: [['', '–'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], full: true },
        { name: 'caption', label: 'Caption', type: 'textarea', rows: 5, full: true },
        { name: 'hashtags', label: 'Hashtags', type: 'textarea', rows: 2, full: true },
        { name: 'notes', label: 'Interne Notizen', type: 'textarea', rows: 2, full: true, placeholder: 'Shotlist, Musik, Kooperation …' },
      ],
      values: p ? { ...p, media: postMedia(p) } : { format: 'Post', status: 'Idee', date: today(), time: '18:00', hashtags: state.brand.hashtags, media: [], ...preset },
      onSave: (d) => {
        try { d.media = JSON.parse(d.media || '[]'); } catch { d.media = []; }
        const first = d.media[0];
        d.image = first ? (first.type === 'video' ? first.poster || '' : first.src) : '';
        if (d.media.length > 1 && d.format === 'Post') d.format = 'Karussell';
        if (first?.type === 'video' && d.format === 'Post') d.format = 'Reel';
        if (p) Object.assign(p, d); else state.social.posts.push({ id: uid(), ...d });
        save(); route(); toast('Post gespeichert');
      },
      onDelete: p ? () => { state.social.posts = state.social.posts.filter((x) => x.id !== p.id); save(); route(); toast('Post gelöscht'); } : null,
      variant: 'post',
    });
    // Interaktiv: Seitenverhältnis der Vorschau folgt dem Format, Zeichenzähler für Caption & Hashtags
    const form = $('form', modal);
    const stage = $('.media-stage', form);
    const setAspect = () => { stage.dataset.format = form.elements.format.value; };
    form.elements.format.addEventListener('change', setAspect); setAspect();
    const counter = (name, max, unit, count) => {
      const el = form.elements[name]; const out = document.createElement('div'); out.className = 'char-count';
      el.after(out);
      const upd = () => { const n = count(el.value); out.textContent = `${n} / ${max} ${unit}`; out.classList.toggle('over', n > max); };
      el.addEventListener('input', upd); upd();
    };
    counter('caption', 2200, 'Zeichen', (v) => v.length);
    counter('hashtags', 30, 'Hashtags', (v) => (v.match(/#[\p{L}\p{N}_]+/gu) || []).length);
  }

  function renderSocial() {
    const s = state.social, t = today();
    const handle = s.handle.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '');
    const upcoming = s.posts.filter((p) => p.status !== 'Veröffentlicht').sort((a, b) => ((a.date || '9999') + (a.time || '')).localeCompare((b.date || '9999') + (b.time || '')));
    const published = s.posts.filter((p) => p.status === 'Veröffentlicht').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const feed = [...s.posts].filter((p) => p.format !== 'Story').sort((a, b) => ((b.date || '9999') + (b.time || '')).localeCompare((a.date || '9999') + (a.time || '')));
    const stories = upcoming.filter((p) => p.format === 'Story');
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
        <div class="insta-id">
          <div class="insta-avatar"><img src="assets/logo.png" alt=""></div>
          <div>
            <h1>Azakï's Table</h1>
            ${handle
              ? `<a class="small muted" href="${esc(instaUrl(handle))}" target="_blank" rel="noopener">@${esc(handle)}</a> <button class="link-btn small" data-a="edit-handle">ändern</button>`
              : `<button class="link-btn small" data-a="edit-handle">Instagram-Account verknüpfen</button>`}
          </div>
        </div>
        <div class="actions">
          ${handle ? `<a class="btn" href="${esc(instaUrl(handle))}" target="_blank" rel="noopener">Profil öffnen ↗</a>` : ''}
          <button class="btn primary" data-a="new-post">+ Post planen</button>
        </div>
      </div>
      <div class="social-grid">
        <div class="stack" style="gap:12px">
          <section class="tile">
            <div class="tile-head"><h2 class="tile-title">Als Nächstes</h2><span class="pill">${upcoming.length} geplant</span></div>
            ${upcoming.length ? `<ul class="list">${upcoming.map(row).join('')}</ul>` : '<div class="empty">Noch nichts geplant.<br><br><button class="btn primary" data-a="new-post">+ Ersten Post planen</button></div>'}
          </section>
          <section class="tile">
            <div class="tile-head"><h2 class="tile-title">Veröffentlicht</h2><span class="pill">${published.length}</span></div>
            ${published.length ? `<ul class="list">${published.slice(0, 10).map(row).join('')}</ul>` : '<p class="muted small" style="margin:0">Setze einen Post auf „Veröffentlicht“, sobald er online ist.</p>'}
          </section>
          <p class="small muted" style="margin:0 .25rem">Automatisches Einlesen von Posts oder Statistiken aus Instagram braucht eine Meta-App mit Server – hier planst du die Inhalte, veröffentlicht wird in der Instagram-App.</p>
        </div>
        <section class="tile phone">
          <div class="phone-head">
            <div class="insta-avatar sm"><img src="assets/logo.png" alt=""></div>
            <div><strong>${handle ? esc(handle) : 'Azakï&#39;s Table'}</strong><div class="small muted">Feed-Vorschau</div></div>
          </div>
          ${stories.length ? `<div class="stories">${stories.slice(0, 6).map((p) => `<button class="story" data-a="edit-post" data-id="${p.id}" title="${esc(p.caption || 'Story')}"><span style="${p.image ? `background-image:url('${esc(safeUrl(p.image))}')` : ''}"></span><small>${p.date ? fmtShort(p.date) : 'Story'}</small></button>`).join('')}</div>` : ''}
          ${feed.length ? `<div class="feed">${feed.map((p) => `<div class="tile-post" data-a="edit-post" data-id="${p.id}" style="${p.image ? `background-image:url('${esc(safeUrl(p.image))}')` : ''}">
            ${p.status !== 'Veröffentlicht' ? badge(p.status, POST_STATUS_CLS[p.status]) : ''}${p.image ? '' : `<span class="small">${esc((p.caption || p.format).slice(0, 60))}</span>`}
            ${p.format === 'Reel' ? `<span class="fmt">${icon('cal', 12).replace(ICONS.cal, '<path d="M8 5v14l11-7z"/>')}</span>` : p.format === 'Karussell' ? `<span class="fmt">${icon('cal', 12).replace(ICONS.cal, '<rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>')}</span>` : ''}
          </div>`).join('')}</div>` : '<div class="empty">Noch keine Posts.</div>'}
        </section>
      </div>`;
  }

  // ====================================================================
  // Tasks – Kanban-Board
  // ====================================================================
  const projectOpts = () => [['', 'Allgemein (ohne Projekt)'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])];

  // Farben für Tasks: Status-Chips und eine feste Pastellfarbe pro Event
  const TASK_STATUS_LABEL = { todo: 'To do', doing: 'In Arbeit', done: 'Erledigt' };
  const TASK_STATUS_CLS = { todo: 'sand', doing: 'sky', done: 'sage' };
  const EVENT_PALETTE = [
    ['#F4D9DC', '#8E4A55'], ['#E1EADB', '#4D6B45'], ['#DFE7EE', '#44617A'], ['#EADFF2', '#6B4D80'],
    ['#F6E2CF', '#8A5A2B'], ['#D8EEEA', '#3E6B63'], ['#F3E8CC', '#84652A'], ['#E8E2F7', '#5B4F8F'],
  ];
  const eventChipStyle = (e) => {
    if (!e) return 'background:#ECEBE7;color:#6F6C66';
    let h = 0; for (const c of e.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const [bg, fg] = EVENT_PALETTE[h % EVENT_PALETTE.length];
    return `background:${bg};color:${fg}`;
  };

  function editTask(eid, tid) {
    const k = tid ? findTask(eid, tid) : null;
    openForm({
      title: k ? 'Aufgabe bearbeiten' : 'Neue Aufgabe',
      fields: [
        { name: 'text', label: 'Aufgabe', required: true, full: true },
        { name: 'eventId', label: 'Projekt', type: 'select', options: projectOpts(), full: true },
        { name: 'status', label: 'Spalte', type: 'select', options: TASK_COLS },
        { name: 'due', label: 'Fällig am', type: 'date' },
        { name: 'notes', label: 'Notizen', type: 'textarea', full: true },
      ],
      values: k ? { ...k, eventId: eid || '', status: taskStatus(k) } : { eventId: ui.taskFilter && !['alle', 'general'].includes(ui.taskFilter) ? ui.taskFilter : '', status: 'todo' },
      onSave: (d) => {
        const task = k || { id: uid() };
        task.text = d.text.trim(); task.due = d.due; task.notes = d.notes;
        setTaskStatus(task, d.status);
        if (!k || (d.eventId || '') !== (eid || '')) {
          if (k) { // Projekt gewechselt → umziehen
            if (eid) { const e = eventById(eid); e.tasks = e.tasks.filter((x) => x.id !== k.id); }
            else state.tasks = state.tasks.filter((x) => x.id !== k.id);
          }
          (d.eventId ? eventById(d.eventId).tasks : state.tasks).push(task);
        }
        save(); route(); toast('Aufgabe gespeichert');
      },
      onDelete: k ? () => {
        if (eid) { const e = eventById(eid); e.tasks = e.tasks.filter((x) => x.id !== k.id); }
        else state.tasks = state.tasks.filter((x) => x.id !== k.id);
        save(); route(); toast('Aufgabe gelöscht');
      } : null,
    });
  }

  function renderTasks() {
    const t = today();
    const f = ui.taskFilter || 'alle';
    const items = allTasks().filter(({ e }) => f === 'alle' ? (!e || isActive(e)) : f === 'general' ? !e : e && e.id === f);
    const col = (key) => items.filter(({ k }) => taskStatus(k) === key)
      .sort((a, b) => (a.k.due || '9999').localeCompare(b.k.due || '9999'));
    const card = ({ k, e }, key) => `
      <article class="kcard" draggable="true" data-e="${e ? e.id : ''}" data-t="${k.id}" tabindex="0">
        <div class="kchips">${badge(TASK_STATUS_LABEL[key], TASK_STATUS_CLS[key])}${k.due && key !== 'done' && k.due < t ? badge('Überfällig', 'red') : ''}</div>
        <div class="ktext">${esc(k.text)}</div>
        <div class="kmeta">
          <span class="ev-chip" style="${eventChipStyle(e)}">${esc(e ? e.title : 'Allgemein')}</span>
          ${k.due ? `<span class="small ${key !== 'done' && k.due < t ? 'overdue' : 'muted'}">${fmtShort(k.due)}</span>` : ''}
        </div>
        <div class="kmove">
          ${key !== 'todo' ? `<button class="x" data-a="task-move" data-dir="-1" title="Nach links" aria-label="Nach links">←</button>` : '<span></span>'}
          ${key !== 'done' ? `<button class="x" data-a="task-move" data-dir="1" title="Nach rechts" aria-label="Nach rechts">→</button>` : ''}
        </div>
      </article>`;
    app.innerHTML = `
      <div class="page-head">
        <div><h1>Tasks</h1><p>Alle Aufgaben aus deinen Projects und allgemeine To-dos. Karten per Drag & Drop verschieben.</p></div>
      </div>
      <div class="toolbar">
        <select id="taskFilter" aria-label="Projekt filtern" style="background:var(--surface)">
          ${opts([['alle', 'Alle aktiven Projekte'], ['general', 'Nur allgemeine Aufgaben'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], f)}
        </select>
        <span class="small muted">${items.filter(({ k }) => !k.done).length} offen · ${items.filter(({ k }) => k.done).length} erledigt</span>
        <button class="btn primary" data-a="new-task" style="margin-left:auto">+ Aufgabe</button>
      </div>
      <div class="kanban">
        ${TASK_COLS.map(([key, label]) => {
          const list = col(key);
          return `<section class="kcol" data-col="${key}">
            <div class="kcol-head"><h2 class="tile-title"><i class="kdot ${TASK_STATUS_CLS[key]}"></i>${label}</h2>${badge(String(list.length), TASK_STATUS_CLS[key])}</div>
            <div class="kcards">${list.map((x) => card(x, key)).join('') || '<div class="kempty">Hierher ziehen</div>'}</div>
            ${key === 'todo' ? `<form class="kadd" id="quickTask"><input name="text" placeholder="+ Schnell hinzufügen …" aria-label="Neue Aufgabe"></form>` : ''}
          </section>`;
        }).join('')}
      </div>`;
    $('#taskFilter').addEventListener('change', (ev) => { ui.taskFilter = ev.target.value; renderTasks(); });
    $('#quickTask').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const text = ev.target.text.value.trim(); if (!text) return;
      const task = { id: uid(), text, due: '', done: false, status: 'todo' };
      const target = !['alle', 'general'].includes(f) ? eventById(f) : null;
      (target ? target.tasks : state.tasks).push(task);
      save(); renderTasks(); $('#quickTask input').focus();
    });
    // Drag & Drop
    let drag = null;
    $$('.kcard', app).forEach((c) => {
      c.addEventListener('dragstart', (ev) => { drag = c; c.classList.add('dragging'); ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', c.dataset.t); });
      c.addEventListener('dragend', () => { c.classList.remove('dragging'); $$('.kcol', app).forEach((x) => x.classList.remove('over')); });
      c.addEventListener('click', (ev) => { if (ev.target.closest('button')) return; editTask(c.dataset.e, c.dataset.t); });
      c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') editTask(c.dataset.e, c.dataset.t); });
    });
    $$('.kcol', app).forEach((colEl) => {
      colEl.addEventListener('dragover', (ev) => { if (!drag) return; ev.preventDefault(); colEl.classList.add('over'); });
      colEl.addEventListener('dragleave', (ev) => { if (!colEl.contains(ev.relatedTarget)) colEl.classList.remove('over'); });
      colEl.addEventListener('drop', (ev) => {
        ev.preventDefault(); if (!drag) return;
        const k = findTask(drag.dataset.e, drag.dataset.t);
        if (k) { setTaskStatus(k, colEl.dataset.col); save(); }
        drag = null; renderTasks();
      });
    });
  }

  // ====================================================================
  // Invoices
  // ====================================================================
  function editInvoice(id) {
    const inv = id ? state.invoices.find((x) => x.id === id) : null;
    openForm({
      title: inv ? 'Rechnung bearbeiten' : 'Neue Rechnung',
      fields: [
        { name: 'type', label: 'Art', type: 'select', options: INVOICE_TYPES, full: true },
        { name: 'number', label: 'Rechnungsnummer', placeholder: 'z. B. RE-2026-014' },
        { name: 'amount', label: 'Betrag brutto (€)', type: 'number', step: '0.01', min: 0, required: true },
        { name: 'date', label: 'Rechnungsdatum', type: 'date' },
        { name: 'due', label: 'Fällig am', type: 'date' },
        { name: 'eventId', label: 'Projekt', type: 'select', options: [['', '– kein Projekt –'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])] },
        { name: 'partnerId', label: 'Partner (Relationships)', type: 'select', options: [['', '– keiner –'], ...state.partners.map((p) => [p.id, p.name]), ...state.locations.map((l) => ['loc:' + l.id, l.name + ' (Location)'])] },
        { name: 'counterparty', label: 'Oder Name Rechnungssteller:in / Empfänger:in', full: true },
        { name: 'status', label: 'Status', type: 'select', options: ['Offen', 'Bezahlt'] },
        { name: 'paidAt', label: 'Bezahlt am', type: 'date' },
        { name: 'file', label: 'Rechnung (PDF oder Foto, max. 8 MB)', type: 'file', full: true },
        { name: 'notes', label: 'Notizen', type: 'textarea', rows: 2, full: true },
      ],
      values: inv || { type: 'in', status: 'Offen', date: today(), due: addDays(today(), 14), eventId: ui.invoiceEvent && ui.invoiceEvent !== 'alle' ? ui.invoiceEvent : '' },
      onSave: (d) => {
        if (d.status === 'Bezahlt' && !d.paidAt) d.paidAt = today();
        if (inv) Object.assign(inv, d); else state.invoices.push({ id: uid(), ...d });
        save(); route(); toast('Rechnung gespeichert');
      },
      onDelete: inv ? () => { state.invoices = state.invoices.filter((x) => x.id !== inv.id); save(); route(); toast('Rechnung gelöscht'); } : null,
    });
  }
  const invoiceParty = (inv) => {
    if (inv.partnerId?.startsWith('loc:')) return locById(inv.partnerId.slice(4))?.name || inv.counterparty || '';
    return partnerById(inv.partnerId)?.name || inv.counterparty || '';
  };

  function renderInvoices() {
    const f = ui.invoiceFilter || 'offen';
    const ev = ui.invoiceEvent || 'alle';
    const base = state.invoices.filter((i) => ev === 'alle' || i.eventId === ev);
    const list = base.filter((i) => f === 'alle' || (f === 'offen' ? i.status !== 'Bezahlt' : i.status === 'Bezahlt'))
      .sort((a, b) => (a.status === 'Bezahlt') - (b.status === 'Bezahlt') || (a.due || a.date || '').localeCompare(b.due || b.date || ''));
    const sum = (arr) => arr.reduce((s, i) => s + num(i.amount), 0);
    const openIn = base.filter((i) => i.type !== 'out' && i.status !== 'Bezahlt');
    const overdue = base.filter(invoiceOverdue);
    const openOut = base.filter((i) => i.type === 'out' && i.status !== 'Bezahlt');
    const paid = base.filter((i) => i.status === 'Bezahlt');
    app.innerHTML = `
      <div class="page-head">
        <div><h1>Invoices</h1><p>Rechnungen zu deinen Events – Kosten von Partnern und Rechnungen an Kund:innen.</p></div>
        <div class="actions"><button class="btn primary" data-a="new-invoice">+ Rechnung</button></div>
      </div>
      <div class="stat-row">
        <div class="tile"><div class="small muted">Offen zu zahlen</div><div class="big-text">${eur(sum(openIn))}</div><div class="small muted">${openIn.length} Rechnungen</div></div>
        <div class="tile"><div class="small muted">Überfällig</div><div class="big-text ${overdue.length ? 'neg' : ''}">${eur(sum(overdue))}</div><div class="small muted">${overdue.length} Rechnungen</div></div>
        <div class="tile"><div class="small muted">Offen von Kund:innen</div><div class="big-text">${eur(sum(openOut))}</div><div class="small muted">${openOut.length} Ausgangsrechnungen</div></div>
        <div class="tile"><div class="small muted">Bezahlt</div><div class="big-text">${eur(sum(paid))}</div><div class="small muted">${paid.length} Rechnungen</div></div>
      </div>
      <div class="toolbar">
        <div class="segmented">${[['offen', 'Offen'], ['bezahlt', 'Bezahlt'], ['alle', 'Alle']].map(([k, l]) => `<button data-a="invoice-filter" data-f="${k}" class="${f === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <select id="invoiceEvent" style="background:var(--surface)" aria-label="Projekt">${opts([['alle', 'Alle Projekte'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], ev)}</select>
      </div>
      <section class="tile">
        ${list.length ? `<div class="table-wrap"><table class="rows">
          <thead><tr><th>Rechnung</th><th>Von / An</th><th>Projekt</th><th>Fällig</th><th class="num">Betrag</th><th>Status</th><th></th></tr></thead>
          <tbody>${list.map((i) => {
            const e = eventById(i.eventId); const st = invoiceState(i);
            return `<tr data-a="edit-invoice" data-id="${i.id}">
              <td><strong>${esc(i.number || 'Ohne Nr.')}</strong><div class="small muted">${i.type === 'out' ? 'Ausgang' : 'Eingang'} · ${i.date ? fmtShort(i.date) : '–'}</div></td>
              <td>${esc(invoiceParty(i)) || '<span class="muted">–</span>'}</td>
              <td>${e ? esc(e.title) : '<span class="muted">–</span>'}</td>
              <td class="${st === 'Überfällig' ? 'overdue' : ''}">${i.due ? fmtShort(i.due) : '–'}</td>
              <td class="num"><strong>${i.type === 'out' ? '+' : ''}${eur(num(i.amount))}</strong></td>
              <td>${badge(st, INVOICE_CLS[st])}</td>
              <td>${i.file ? `<button class="round sm" data-a="open-invoice-file" data-id="${i.id}" title="${esc(i.fileName || 'Datei öffnen')}" aria-label="Datei öffnen"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg></button>` : ''}</td>
            </tr>`;
          }).join('')}</tbody></table></div>`
          : `<div class="empty">Keine Rechnungen ${f === 'offen' ? 'offen' : 'gefunden'}.<br><br><button class="btn primary" data-a="new-invoice">+ Rechnung erfassen</button></div>`}
      </section>`;
    $('#invoiceEvent').addEventListener('change', (e2) => { ui.invoiceEvent = e2.target.value; renderInvoices(); });
  }

  // ====================================================================
  // Income – Ticketverkäufe & Einnahmen
  // ====================================================================
  function editIncome(id, preset = {}) {
    const inc = id ? state.income.find((x) => x.id === id) : null;
    openForm({
      title: inc ? 'Einnahme bearbeiten' : 'Neue Einnahme',
      fields: [
        { name: 'date', label: 'Datum', type: 'date' },
        { name: 'source', label: 'Quelle', type: 'select', options: INCOME_SOURCES },
        { name: 'eventId', label: 'Projekt', type: 'select', options: [['', '– kein Projekt –'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], full: true },
        { name: 'buyer', label: 'Käufer:in / Kunde', full: true },
        { name: 'qty', label: 'Anzahl Tickets', type: 'number', min: 0 },
        { name: 'amount', label: 'Betrag brutto (€)', type: 'number', step: '0.01', min: 0, required: true },
        { name: 'fee', label: 'Gebühren (€, z. B. Zahlungsanbieter)', type: 'number', step: '0.01', min: 0 },
        { name: 'ref', label: 'Bestell-Nr.' },
        { name: 'note', label: 'Notiz', type: 'textarea', rows: 2, full: true },
      ],
      values: inc || { date: today(), source: 'Website-Tickets', qty: 1, eventId: ui.incomeEvent && ui.incomeEvent !== 'alle' ? ui.incomeEvent : '', ...preset },
      onSave: (d) => {
        if (inc) Object.assign(inc, d); else state.income.push({ id: uid(), ...d });
        save(); route(); toast('Einnahme gespeichert');
      },
      onDelete: inc ? () => { state.income = state.income.filter((x) => x.id !== inc.id); save(); route(); toast('Einnahme gelöscht'); } : null,
    });
  }

  // Einfacher CSV-Parser (Komma oder Semikolon, Anführungszeichen)
  function parseCsv(text) {
    const first = text.split(/\r?\n/)[0] || '';
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.includes('\t') ? '\t' : ',');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  function importIncomeCsv(text) {
    const rows = parseCsv(text.replace(/^﻿/, ''));
    if (rows.length < 2) return toast('Keine Daten in der Datei gefunden');
    const head = rows[0].map((h) => h.toLowerCase().trim());
    const find = (...keys) => head.findIndex((h) => keys.some((k) => h.includes(k)));
    const c = {
      date: find('datum', 'date', 'created', 'bestellt'),
      buyer: find('käufer', 'kunde', 'customer', 'buyer', 'name', 'email', 'e-mail'),
      qty: find('anzahl', 'menge', 'qty', 'quantity', 'tickets', 'stück'),
      amount: find('betrag', 'amount', 'total', 'summe', 'gesamt', 'preis', 'price'),
      fee: find('gebühr', 'fee'),
      event: find('event', 'veranstaltung', 'produkt', 'product', 'artikel', 'item', 'ticket'),
      ref: find('bestell', 'order', 'nr', 'id'),
    };
    if (c.amount < 0) return toast('Spalte für den Betrag nicht gefunden (z. B. „Betrag“ oder „Total“)');
    const toIso = (v) => {
      const s = String(v || '').trim();
      let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
      m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/); if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${pad(m[2])}-${pad(m[1])}`;
      m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
      return today();
    };
    const money = (v) => { let s = String(v || '').replace(/[^\d,.-]/g, ''); if (s.includes(',') && s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); return num(s); };
    // Event-Zuordnung über gemeinsame Wörter (z. B. „Ticket Supper Club“ → „Supper Club Dezember“)
    const STOP = new Set(['ticket', 'tickets', 'für', 'fuer', 'the', 'and', 'und', 'der', 'die', 'das', 'beispiel', 'event', 'eintritt', 'person']);
    const words = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w));
    const matchEvent = (name) => {
      const n = words(name); if (!n.length) return '';
      let best = '', score = 0;
      state.events.forEach((e) => {
        const w = words(e.title); const hit = n.filter((x) => w.includes(x)).length;
        if (hit > score && hit >= Math.min(2, w.length, n.length)) { best = e.id; score = hit; }
      });
      return best;
    };
    const existing = new Set(state.income.map((i) => i.ref).filter(Boolean));
    let added = 0, skipped = 0;
    rows.slice(1).forEach((r) => {
      const amount = money(r[c.amount]); if (!amount) return;
      const ref = c.ref >= 0 ? String(r[c.ref] || '').trim() : '';
      if (ref && existing.has(ref)) { skipped++; return; }
      state.income.push({
        id: uid(), date: c.date >= 0 ? toIso(r[c.date]) : today(), source: 'Website-Tickets',
        eventId: c.event >= 0 ? matchEvent(r[c.event]) : (ui.incomeEvent && ui.incomeEvent !== 'alle' ? ui.incomeEvent : ''),
        buyer: c.buyer >= 0 ? r[c.buyer] : '', qty: c.qty >= 0 ? num(r[c.qty]) || 1 : 1,
        amount, fee: c.fee >= 0 ? money(r[c.fee]) : '', ref, note: 'CSV-Import',
      });
      if (ref) existing.add(ref);
      added++;
    });
    save(); renderIncome();
    toast(`${added} Einnahmen importiert${skipped ? `, ${skipped} doppelte übersprungen` : ''}`);
  }

  function renderIncome() {
    const ev = ui.incomeEvent || 'alle';
    const list = state.income.filter((i) => ev === 'alle' || i.eventId === ev).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const gross = list.reduce((s, i) => s + num(i.amount), 0);
    const fees = list.reduce((s, i) => s + num(i.fee), 0);
    const tickets = list.filter((i) => i.source === 'Website-Tickets' || i.source === 'Abendkasse').reduce((s, i) => s + num(i.qty), 0);
    const ticketRevenue = list.filter((i) => i.source === 'Website-Tickets' || i.source === 'Abendkasse').reduce((s, i) => s + num(i.amount), 0);
    const projects = [...state.events].filter((e) => incomeFor(e).length || (isActive(e) && num(e.price))).sort(byDate);
    app.innerHTML = `
      <div class="page-head">
        <div><h1>Income</h1><p>Ticketverkäufe von azakistable und weitere Einnahmen.</p></div>
        <div class="actions">
          <label class="btn">CSV importieren<input type="file" accept=".csv,text/csv,text/plain" id="csvFile" class="hidden"></label>
          <button class="btn primary" data-a="new-income">+ Einnahme</button>
        </div>
      </div>
      <div class="stat-row">
        <div class="tile"><div class="small muted">Einnahmen netto</div><div class="big-text">${eur(gross - fees)}</div><div class="small muted">${eur(gross)} brutto</div></div>
        <div class="tile"><div class="small muted">Tickets verkauft</div><div class="big-text">${tickets}</div><div class="small muted">${list.length} Buchungen</div></div>
        <div class="tile"><div class="small muted">Ø pro Ticket</div><div class="big-text">${tickets ? eur(ticketRevenue / tickets) : '–'}</div><div class="small muted">brutto</div></div>
        <div class="tile"><div class="small muted">Gebühren</div><div class="big-text">${eur(fees)}</div><div class="small muted">Zahlungsanbieter etc.</div></div>
      </div>
      <div class="grid main-side" style="gap:12px">
        <section class="tile">
          <div class="tile-head">
            <h2 class="tile-title">Buchungen</h2>
            <select id="incomeEvent" style="width:auto;background:var(--surface-2)" aria-label="Projekt">${opts([['alle', 'Alle Projekte'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], ev)}</select>
          </div>
          ${list.length ? `<div class="table-wrap"><table class="rows">
            <thead><tr><th>Datum</th><th>Käufer:in</th><th>Projekt</th><th class="num">Tickets</th><th class="num">Betrag</th></tr></thead>
            <tbody>${list.map((i) => `<tr data-a="edit-income" data-id="${i.id}">
              <td>${i.date ? fmtShort(i.date) : '–'}<div class="small muted">${esc(i.source)}</div></td>
              <td>${esc(i.buyer) || '<span class="muted">–</span>'}${i.ref ? `<div class="small muted">#${esc(i.ref)}</div>` : ''}</td>
              <td>${eventById(i.eventId) ? esc(eventById(i.eventId).title) : '<span class="muted">–</span>'}</td>
              <td class="num">${num(i.qty) || '–'}</td>
              <td class="num"><strong>${eur(num(i.amount))}</strong>${num(i.fee) ? `<div class="small muted">− ${eur(num(i.fee))}</div>` : ''}</td>
            </tr>`).join('')}</tbody></table></div>`
            : '<div class="empty">Noch keine Einnahmen erfasst.</div>'}
        </section>
        <div class="stack" style="gap:12px">
          <section class="tile">
            <h2 class="tile-title">Pro Event</h2>
            ${projects.length ? `<ul class="list">${projects.map((e) => {
              const sold = ticketsSold(e), cap = num(e.capacity), inc = incomeSum(incomeFor(e));
              return `<li><a class="grow" href="#/event/${e.id}"><div class="ellipsis"><strong>${esc(e.title)}</strong></div>
                <div class="small muted">${sold}${cap ? ' / ' + cap : ''} Tickets · ${eur(inc)}</div>
                ${cap ? `<div class="progress" style="margin-top:.35rem"><div style="width:${Math.min(100, (sold / cap) * 100)}%"></div></div>` : ''}</a>
                <button class="round sm" data-a="new-income-for" data-id="${e.id}" title="Verkauf erfassen" aria-label="Verkauf erfassen">+</button></li>`;
            }).join('')}</ul>` : '<p class="muted">Noch keine Events mit Ticketpreis.</p>'}
          </section>
          <section class="tile posts">
            <h2 class="tile-title">Website-Tickets</h2>
            <p class="small" style="margin:0">Exportiere die Bestellungen aus deinem Ticket-/Shop-System als CSV und lade sie über „CSV importieren“ hoch. Erkannt werden Spalten wie Datum, Name, Anzahl, Betrag, Gebühr, Event/Produkt und Bestell-Nr. Doppelte Bestellungen werden übersprungen.</p>
            <p class="small muted" style="margin:0">Automatischer Abgleich: Sag mir, welches System azakistable für Tickets nutzt (z. B. Shopify, Squarespace, Eventbrite, pretix) – dann schauen wir, was möglich ist.</p>
          </section>
        </div>
      </div>`;
    $('#incomeEvent').addEventListener('change', (e2) => { ui.incomeEvent = e2.target.value; renderIncome(); });
    $('#csvFile').addEventListener('change', async (e2) => { const file = e2.target.files[0]; if (file) importIncomeCsv(await file.text()); });
  }

  function openDataUrl(dataUrl) {
    try {
      const [meta, b64] = dataUrl.split(',');
      const mime = (meta.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
      const bin = atob(b64); const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([arr], { type: mime }));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { toast('Datei konnte nicht geöffnet werden'); }
  }

  // ====================================================================
  // Newsletter – E-Mail-Newsletter planen
  // ====================================================================
  const NL_STATUS = ['Idee', 'Entwurf', 'Geplant', 'Versendet'];
  const NL_STATUS_CLS = { 'Idee': '', 'Entwurf': 'sand', 'Geplant': 'rose', 'Versendet': 'sage' };

  function editNewsletter(id) {
    const n = id ? state.newsletters.find((x) => x.id === id) : null;
    openForm({
      title: n ? 'Newsletter bearbeiten' : 'Neuer Newsletter', drawer: true,
      fields: [
        { name: 'subject', label: 'Betreff', required: true, full: true, placeholder: 'z. B. Save the date: Flower & Connect' },
        { name: 'preheader', label: 'Vorschautext', full: true, placeholder: 'Kurzer Satz, der im Posteingang neben dem Betreff steht' },
        { name: 'date', label: 'Versanddatum', type: 'date' },
        { name: 'time', label: 'Uhrzeit', type: 'time' },
        { name: 'status', label: 'Status', type: 'select', options: NL_STATUS },
        { name: 'audience', label: 'Empfänger:innen', placeholder: 'z. B. Alle, Community, Gäste' },
        { name: 'eventId', label: 'Zu Event (optional)', type: 'select', options: [['', '–'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], full: true },
        { name: 'image', label: 'Header-Bild', type: 'image', full: true },
        { name: 'content', label: 'Inhalt', type: 'textarea', rows: 8, full: true, placeholder: 'Begrüßung, Highlights, Call-to-Action …' },
        { name: 'cta', label: 'Button-Text', placeholder: 'z. B. Jetzt Ticket sichern' },
        { name: 'ctaUrl', label: 'Button-Link', placeholder: 'https://…' },
        { name: 'notes', label: 'Interne Notizen', type: 'textarea', rows: 2, full: true },
      ],
      values: n || { status: 'Idee', date: addDays(today(), 7), time: '09:00', audience: 'Alle' },
      onSave: (d) => {
        if (n) Object.assign(n, d); else state.newsletters.push({ id: uid(), ...d });
        save(); route(); toast('Newsletter gespeichert');
      },
      onDelete: n ? () => { state.newsletters = state.newsletters.filter((x) => x.id !== n.id); save(); route(); toast('Newsletter gelöscht'); } : null,
    });
  }

  // ====================================================================
  // Newsletter-Baukasten: Blöcke links, Live-Vorschau rechts, HTML-Export
  // ====================================================================
  const SITE = 'https://lyakulaber.github.io/azakistable-managementtool/';
  const absUrl = (u) => !u ? '' : /^assets\//.test(u) ? SITE + u : u;
  const NL_BLOCKS = [
    ['hero', 'Titelbild'], ['heading', 'Überschrift'], ['text', 'Text'], ['image', 'Bild'],
    ['event', 'Event-Karte'], ['button', 'Button'], ['divider', 'Trenner'],
  ];
  const nextEventId = () => (state.events.filter(isActive).filter((e) => e.date && e.date >= today()).sort(byDate)[0] || state.events[0])?.id || '';
  const NL_TEMPLATES = {
    'Event-Einladung': () => [
      { type: 'hero', image: 'assets/brand/vibe-01.jpg', title: 'Du bist eingeladen.' },
      { type: 'text', text: 'Liebe Community,\n\nwir laden dich herzlich zu unserem nächsten Abend ein – mit gutem Essen, schönen Gesprächen und Menschen, die Lust auf Austausch haben.' },
      { type: 'event', eventId: nextEventId(), label: 'Platz sichern', url: '' },
      { type: 'text', text: 'Wir freuen uns auf dich!\nFulya & das Azakï Team' },
    ],
    'Monats-Update': () => [
      { type: 'heading', text: 'Was diesen Monat bei uns passiert' },
      { type: 'text', text: 'Kurzer Rückblick, was gerade los ist, und ein Ausblick auf die nächsten Wochen.' },
      { type: 'image', image: 'assets/brand/vibe-03.jpg', caption: '' },
      { type: 'heading', text: 'Termine' },
      { type: 'event', eventId: nextEventId(), label: 'Mehr erfahren', url: '' },
      { type: 'button', label: 'Zur Website', url: '' },
    ],
    'Rückblick': () => [
      { type: 'hero', image: 'assets/brand/vibe-04.jpg', title: 'Danke fürs Dabeisein.' },
      { type: 'text', text: 'Was für ein schöner Abend! Hier ein paar Eindrücke für alle, die dabei waren – und alle, die beim nächsten Mal dabei sein wollen.' },
      { type: 'image', image: 'assets/brand/vibe-08.jpg', caption: '' },
      { type: 'image', image: 'assets/brand/vibe-06.jpg', caption: '' },
      { type: 'button', label: 'Nächstes Event ansehen', url: '' },
    ],
  };
  const withIds = (blocks) => blocks.map((b) => ({ id: uid(), ...b }));

  // E-Mail-HTML (Tabellen-Layout, Inline-Styles – funktioniert in gängigen Mail-Programmen)
  function newsletterHtml(n) {
    const F = "Helvetica, Arial, sans-serif";
    const nl2br = (t) => esc(t).replace(/\n/g, '<br>');
    const btn = (label, url) => label ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 0"><tr><td style="background:#2B2B2B;border-radius:999px"><a href="${esc(url || '#')}" style="display:inline-block;padding:12px 24px;color:#FFFDF3;font:600 14px ${F};text-decoration:none">${esc(label)}</a></td></tr></table>` : '';
    const row = (inner, pad = '0 32px 20px') => `<tr><td style="padding:${pad}">${inner}</td></tr>`;
    const blocks = (n.blocks || []).map((b) => {
      if (b.type === 'hero') return `<tr><td style="padding:0 12px 20px">${b.image ? `<img src="${esc(absUrl(b.image))}" width="576" alt="" style="display:block;width:100%;height:auto;border-radius:16px">` : ''}</td></tr>${b.title ? row(`<h1 style="margin:0;font:500 34px/1.1 ${F};letter-spacing:-.5px;color:#2B2B2B">${esc(b.title)}</h1>`) : ''}`;
      if (b.type === 'heading') return row(`<h2 style="margin:0;font:500 22px/1.25 ${F};color:#2B2B2B">${esc(b.text)}</h2>`, '8px 32px 12px');
      if (b.type === 'text') return row(`<p style="margin:0;font:400 16px/1.6 ${F};color:#2B2B2B">${nl2br(b.text)}</p>`);
      if (b.type === 'image') return row(`${b.image ? `<img src="${esc(absUrl(b.image))}" width="536" alt="${esc(b.caption)}" style="display:block;width:100%;height:auto;border-radius:14px">` : ''}${b.caption ? `<p style="margin:8px 0 0;font:400 13px ${F};color:#86827A">${esc(b.caption)}</p>` : ''}`);
      if (b.type === 'button') return row(btn(b.label, b.url));
      if (b.type === 'divider') return row('<hr style="border:0;border-top:1px solid #ECEAE4;margin:4px 0">');
      if (b.type === 'event') {
        const e = eventById(b.eventId); if (!e) return '';
        const cover = coverFor(e);
        const meta = [e.date ? fmtLong(e.date) : '', e.start ? e.start + ' Uhr' : '', locationName(e)].filter(Boolean).map(esc).join(' · ');
        return row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F2EF;border-radius:18px"><tr>
          <td width="150" style="padding:8px"><img src="${esc(absUrl(cover))}" width="150" alt="" style="display:block;width:150px;height:150px;object-fit:cover;border-radius:12px"></td>
          <td style="padding:16px 18px 16px 8px;vertical-align:middle">
            <p style="margin:0 0 4px;font:500 12px ${F};color:#86827A;text-transform:uppercase;letter-spacing:.06em">${esc(e.type)}</p>
            <p style="margin:0 0 6px;font:600 19px/1.25 ${F};color:#2B2B2B">${esc(e.title)}</p>
            <p style="margin:0;font:400 14px/1.5 ${F};color:#2B2B2B">${meta}</p>
            ${num(e.price) ? `<p style="margin:6px 0 0;font:400 14px ${F};color:#86827A">${eur(num(e.price))} pro Person</p>` : ''}
            ${btn(b.label, b.url)}
          </td></tr></table>`);
      }
      return '';
    }).join('');
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(n.subject)}</title></head>
<body style="margin:0;padding:0;background:#F3F3F1">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(n.preheader || '')}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F3F1"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:24px">
<tr><td align="center" style="padding:28px 32px 20px"><img src="${SITE}assets/logo.png" width="150" alt="Azakï's Table" style="display:block;width:150px;height:auto"></td></tr>
${blocks}
<tr><td style="padding:12px 32px 28px"><hr style="border:0;border-top:1px solid #ECEAE4;margin:0 0 16px">
<p style="margin:0;font:400 12px/1.6 ${F};color:#86827A">Azakï's Table · community goods, tasteful food & the creative community.<br>Du erhältst diese E-Mail, weil du dich für unseren Newsletter angemeldet hast.</p></td></tr>
</table></td></tr></table></body></html>`;
  }

  function renderNewsletterEditor(id) {
    const n = state.newsletters.find((x) => x.id === id);
    if (!n) { app.innerHTML = '<div class="card empty">Newsletter nicht gefunden.<br><br><a class="btn" href="#/newsletter">Zum Newsletter</a></div>'; return; }
    if (!Array.isArray(n.blocks)) n.blocks = [];
    const imgPicker = (b) => `<div class="nb-img">
        <div class="nb-img-prev" style="${b.image ? `background-image:url('${esc(safeUrl(b.image))}')` : ''}"></div>
        <div class="nb-img-pick">${BRAND_IMAGES.map((src) => `<button type="button" class="${b.image === src ? 'on' : ''}" data-nb-img="${src}" style="background-image:url('${src}')" aria-label="Bild wählen"></button>`).join('')}
          <label class="nb-upload" title="Eigenes Bild hochladen">+<input type="file" accept="image/*" class="hidden" data-nb-file></label></div>
      </div>`;
    const fields = (b) => {
      if (b.type === 'hero') return `${imgPicker(b)}<input data-k="title" value="${esc(b.title || '')}" placeholder="Große Überschrift">`;
      if (b.type === 'heading') return `<input data-k="text" value="${esc(b.text || '')}" placeholder="Überschrift">`;
      if (b.type === 'text') return `<textarea data-k="text" rows="4" placeholder="Dein Text …">${esc(b.text || '')}</textarea>`;
      if (b.type === 'image') return `${imgPicker(b)}<input data-k="caption" value="${esc(b.caption || '')}" placeholder="Bildunterschrift (optional)">`;
      if (b.type === 'button') return `<div class="nb-2"><input data-k="label" value="${esc(b.label || '')}" placeholder="Button-Text"><input data-k="url" value="${esc(b.url || '')}" placeholder="https://… (Link)"></div>`;
      if (b.type === 'event') return `<select data-k="eventId">${opts([['', '– Event wählen –'], ...[...state.events].sort(byDate).map((e) => [e.id, e.title])], b.eventId)}</select>
        <div class="nb-2"><input data-k="label" value="${esc(b.label || '')}" placeholder="Button-Text, z. B. Platz sichern"><input data-k="url" value="${esc(b.url || '')}" placeholder="Ticket-Link"></div>`;
      return '<p class="small muted" style="margin:0">Trennlinie</p>';
    };
    const label = (t) => (NL_BLOCKS.find(([k]) => k === t) || [t, t])[1];
    app.innerHTML = `
      <a class="back" href="#/newsletter">← Newsletter</a>
      <div class="page-head">
        <div style="flex:1;min-width:260px"><h1 id="nbTitle">${esc(n.subject) || 'Neuer Newsletter'}</h1></div>
        <div class="actions">
          <button class="btn" data-a="nl-meta" data-id="${n.id}">Versand & Status</button>
          <button class="btn" data-a="nl-preview" data-id="${n.id}">Vorschau ↗</button>
          <button class="btn primary" data-a="nl-copy" data-id="${n.id}">HTML kopieren</button>
        </div>
      </div>
      <div class="nb">
        <div class="nb-left">
          <section class="tile nb-meta">
            <div class="nb-block-head"><span class="pill">Betreff</span></div>
            <input class="nb-subject" id="nbSubject" value="${esc(n.subject)}" placeholder="Betreff der E-Mail" aria-label="Betreff">
            <label class="field">Vorschautext im Posteingang<input id="nbPre" value="${esc(n.preheader || '')}" placeholder="Ein Satz, der neben dem Betreff erscheint"></label>
            <div class="chips">${badge(n.status, NL_STATUS_CLS[n.status])}<span class="small muted">${n.date ? 'Versand ' + fmtLong(n.date) + (n.time ? ', ' + esc(n.time) + ' Uhr' : '') : 'Kein Versanddatum'} · ${esc(n.audience || 'Alle')}</span></div>
          </section>
          ${n.blocks.length ? '' : `<section class="tile"><h2 class="tile-title">Mit einer Vorlage starten</h2>
            <div class="nb-templates">${Object.keys(NL_TEMPLATES).map((t) => `<button class="nb-tpl" data-a="nl-template" data-t="${esc(t)}"><strong>${esc(t)}</strong><span class="small muted">${t === 'Event-Einladung' ? 'Titelbild, Einladungstext, Event-Karte' : t === 'Monats-Update' ? 'Überschriften, Text, Bild, Termine' : 'Danke-Text und Fotos vom Abend'}</span></button>`).join('')}</div></section>`}
          <section class="tile nb-add"><span class="small muted">Block hinzufügen</span>
            <div class="chips">${NL_BLOCKS.map(([k, l]) => `<button class="pill nb-add-btn" data-a="nl-add" data-type="${k}">+ ${l}</button>`).join('')}</div></section>
          <div class="nb-blocks">${n.blocks.map((b) => `
            <section class="tile nb-block" data-bid="${b.id}">
              <div class="nb-block-head">
                <div class="nb-title">
                  <span class="nb-handle" title="Zum Verschieben ziehen" aria-label="Block verschieben (Pfeiltasten)" tabindex="0" role="button">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>
                  </span>
                  <span class="pill">${esc(label(b.type))}</span>
                </div>
                <button class="round sm" data-a="nl-del" data-bid="${b.id}" aria-label="Block entfernen">✕</button></div>
              ${fields(b)}
            </section>`).join('')}</div>
        </div>
        <div class="nb-right">
          <div class="nb-device"><div class="nb-mailhead"><strong class="ellipsis" id="nbHeadSubject">${esc(n.subject)}</strong><span class="small muted ellipsis" id="nbHeadPre">${esc(n.preheader || '')}</span></div>
            <iframe id="nbFrame" title="Newsletter-Vorschau"></iframe></div>
        </div>
      </div>`;

    const frame = $('#nbFrame');
    let t;
    const refresh = (now) => { clearTimeout(t); t = setTimeout(() => { frame.srcdoc = newsletterHtml(n); }, now ? 0 : 250); };
    refresh(true);
    frame.addEventListener('load', () => { try { frame.style.height = frame.contentDocument.documentElement.scrollHeight + 'px'; } catch {} });
    $('#nbSubject').addEventListener('input', (ev) => { n.subject = ev.target.value; $('#nbHeadSubject').textContent = n.subject; $('#nbTitle').textContent = n.subject || 'Neuer Newsletter'; save(); refresh(); });
    $('#nbPre').addEventListener('input', (ev) => { n.preheader = ev.target.value; $('#nbHeadPre').textContent = n.preheader; save(); refresh(); });
    // Drag & Drop am Griff
    const list = $('.nb-blocks', app);
    let dragId = null;
    const move = (from, to) => {
      if (from < 0 || to < 0 || from === to) return;
      const [it] = n.blocks.splice(from, 1); n.blocks.splice(to, 0, it); save(); renderNewsletterEditor(id);
    };
    $$('.nb-block', app).forEach((el) => {
      const h = $('.nb-handle', el);
      h.addEventListener('mousedown', () => { el.draggable = true; });
      h.addEventListener('touchstart', () => { el.draggable = true; }, { passive: true });
      h.addEventListener('keydown', (ev) => {
        const i = n.blocks.findIndex((b) => b.id === el.dataset.bid);
        if (ev.key === 'ArrowUp' && i > 0) { ev.preventDefault(); move(i, i - 1); setTimeout(() => $(`.nb-block[data-bid="${el.dataset.bid}"] .nb-handle`)?.focus(), 30); }
        if (ev.key === 'ArrowDown' && i < n.blocks.length - 1) { ev.preventDefault(); move(i, i + 1); setTimeout(() => $(`.nb-block[data-bid="${el.dataset.bid}"] .nb-handle`)?.focus(), 30); }
      });
      el.addEventListener('dragstart', (ev) => { dragId = el.dataset.bid; el.classList.add('dragging'); ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', dragId); });
      el.addEventListener('dragend', () => { el.draggable = false; el.classList.remove('dragging'); $$('.nb-block', app).forEach((x) => x.classList.remove('drop-before', 'drop-after')); dragId = null; });
      el.addEventListener('dragover', (ev) => {
        if (!dragId || dragId === el.dataset.bid) return;
        ev.preventDefault();
        const r = el.getBoundingClientRect(); const after = ev.clientY > r.top + r.height / 2;
        el.classList.toggle('drop-after', after); el.classList.toggle('drop-before', !after);
      });
      el.addEventListener('dragleave', () => el.classList.remove('drop-before', 'drop-after'));
      el.addEventListener('drop', (ev) => {
        ev.preventDefault(); if (!dragId) return;
        const after = el.classList.contains('drop-after');
        const from = n.blocks.findIndex((b) => b.id === dragId);
        let to = n.blocks.findIndex((b) => b.id === el.dataset.bid) + (after ? 1 : 0);
        if (from < to) to -= 1;
        move(from, to);
      });
    });
    if (list) list.addEventListener('dragover', (ev) => { if (dragId) ev.preventDefault(); });

    $$('.nb-block', app).forEach((el) => {
      const b = n.blocks.find((x) => x.id === el.dataset.bid);
      $$('[data-k]', el).forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { b[inp.dataset.k] = inp.value; save(); refresh(); }));
      el.addEventListener('click', (ev) => {
        const pick = ev.target.closest('[data-nb-img]'); if (!pick) return;
        b.image = pick.dataset.nbImg; save(); renderNewsletterEditor(id);
      });
      const f = $('[data-nb-file]', el);
      if (f) f.addEventListener('change', async () => { if (!f.files[0]) return; b.image = await fileToDataUrl(f.files[0], 1200, .82); save(); renderNewsletterEditor(id); });
    });
  }

  function renderNewsletter() {
    const t = today();
    const list = [...state.newsletters];
    const upcoming = list.filter((n) => n.status !== 'Versendet').sort((a, b) => ((a.date || '9999') + (a.time || '')).localeCompare((b.date || '9999') + (b.time || '')));
    const sent = list.filter((n) => n.status === 'Versendet').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const card = (n) => {
      const ev = eventById(n.eventId || (n.blocks || []).find((b) => b.type === 'event')?.eventId);
      return `<div class="card entity nl-card" data-a="view-newsletter" data-id="${n.id}" tabindex="0">
        <div class="card-img" style="background-image:url('${esc(safeUrl(n.image) || (ev ? coverFor(ev) : pickImage(n.id)))}')"></div>
        <div class="chip-row">${badge(n.status, NL_STATUS_CLS[n.status])}</div>
        <div class="nl-field"><span class="nl-k">Betreff</span><h3 class="card-title">${esc(n.subject)}</h3></div>
        <div class="nl-field"><span class="nl-k">Vorschautext</span><div class="card-sub nl-pre">${esc(n.preheader) || '<span class="muted">Noch kein Vorschautext</span>'}</div></div>
        <ul class="icon-list">
          ${iconRow('cal', n.date ? `<span class="${n.status !== 'Versendet' && n.date < t ? 'overdue' : ''}">${fmtLong(n.date)}</span>${n.time ? ', ' + esc(n.time) + ' Uhr' : ''}` : 'Kein Datum')}
          ${iconRow('people', esc(n.audience))}
          ${iconRow('tag', ev ? esc(ev.title) : '')}
        </ul>
        <div class="card-foot"><button class="pill-btn" data-a="edit-newsletter" data-id="${n.id}" style="border:0;cursor:pointer;font:inherit;font-size:.78rem">Bearbeiten</button></div>
      </div>`;
    };
    app.innerHTML = `
      <div class="page-head"><div><h1>Newsletter</h1></div>
        <div class="actions"><button class="btn primary" data-a="new-newsletter">+ Newsletter</button></div>
      </div>
      <div class="stat-row">
        <div class="tile"><div class="small muted">Geplant</div><div class="big-text">${upcoming.filter((n) => n.status === 'Geplant').length}</div><div class="small muted">bereit zum Versand</div></div>
        <div class="tile"><div class="small muted">In Arbeit</div><div class="big-text">${upcoming.filter((n) => n.status !== 'Geplant').length}</div><div class="small muted">Ideen & Entwürfe</div></div>
        <div class="tile"><div class="small muted">Nächster Versand</div><div class="big-text">${upcoming[0]?.date ? fmtShort(upcoming[0].date) : '–'}</div><div class="small muted ellipsis">${esc(upcoming[0]?.subject || 'Noch nichts geplant')}</div></div>
        <div class="tile"><div class="small muted">Versendet</div><div class="big-text">${sent.length}</div><div class="small muted">insgesamt</div></div>
      </div>
      <div class="tabs-row">
        <h2 class="tile-title" style="margin:0">Als Nächstes</h2>
        <div class="segmented" role="group" aria-label="Ansicht">
          <button data-a="nl-view" data-v="cards" class="${ui.nlView !== 'table' ? 'active' : ''}">Cards</button>
          <button data-a="nl-view" data-v="table" class="${ui.nlView === 'table' ? 'active' : ''}">Tabelle</button>
        </div>
      </div>
      ${ui.nlView === 'table' ? nlTable(upcoming) : `<div class="entity-grid">${upcoming.map(card).join('')}<button class="add-card" data-a="new-newsletter">+ Newsletter planen</button></div>`}
      ${sent.length ? `<h2 class="tile-title section-title">Versendet</h2>${ui.nlView === 'table' ? nlTable(sent) : `<div class="entity-grid">${sent.map(card).join('')}</div>`}` : ''}`;
  }

  // Newsletter als Tabelle (Zeilen-Cards mit Bild links)
  function nlTable(list) {
    const t = today();
    if (!list.length) return '<div class="rc-empty">Noch nichts geplant.</div>';
    return `<div class="rr-wrap"><div class="rr-head rr-nl"><span></span><span>Betreff</span><span>Vorschautext</span><span>Versand</span><span>Empfänger</span><span>Event</span><span></span></div>
      <div class="rr-list">${list.map((n) => {
        const ev = eventById(n.eventId || (n.blocks || []).find((b) => b.type === 'event')?.eventId);
        return `<div class="rr rr-nl" data-a="view-newsletter" data-id="${n.id}" tabindex="0">
          <div class="rr-img" style="background-image:url('${esc(safeUrl(n.image) || (ev ? coverFor(ev) : pickImage(n.id)))}')"></div>
          <div class="rr-name"><strong class="ellipsis">${esc(n.subject)}</strong>${badge(n.status, NL_STATUS_CLS[n.status])}</div>
          <div class="ellipsis muted">${esc(n.preheader) || '–'}</div>
          <div class="${n.status !== 'Versendet' && n.date && n.date < t ? 'overdue' : ''}">${n.date ? fmtShort(n.date) + (n.time ? ', ' + esc(n.time) : '') : '–'}</div>
          <div class="ellipsis">${esc(n.audience || 'Alle')}</div>
          <div class="ellipsis">${ev ? `<span class="ev-chip" style="${eventChipStyle(ev)}">${esc(ev.title)}</span>` : '<span class="muted">–</span>'}</div>
          <button class="round sm rr-edit" data-a="edit-newsletter" data-id="${n.id}" title="Bearbeiten" aria-label="Bearbeiten">${icon('pen', 15)}</button>
        </div>`;
      }).join('')}</div></div>`;
  }

  function openWebsite() {
    const url = safeUrl(state.settings.websiteUrl);
    if (url) { window.open(url, '_blank', 'noopener'); return; }
    openForm({
      title: 'Website verknüpfen',
      fields: [{ name: 'websiteUrl', label: 'Adresse eurer Website', required: true, full: true, placeholder: 'https://…' }],
      saveLabel: 'Speichern & öffnen',
      onSave: (d) => {
        const u = safeUrl(d.websiteUrl);
        if (!u) return toast('Bitte eine gültige Adresse eingeben');
        state.settings.websiteUrl = u; save(); window.open(u, '_blank', 'noopener');
      },
    });
  }

  // ====================================================================
  // Community – Club-Mitglieder / Newsletter-Abonnent:innen
  // ====================================================================
  const normTxt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const handleOf = (h) => String(h || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/$/, '').toLowerCase();
  // Tickets einer Person: Abgleich mit Income-Buchungen über Name, Instagram oder E-Mail
  function memberTickets(m) {
    const full = normTxt(`${m.first} ${m.last}`), rev = normTxt(`${m.last} ${m.first}`);
    const h = handleOf(m.insta), mail = normTxt(m.email);
    const hits = state.income.filter((i) => {
      const b = normTxt(i.buyer); if (!b) return false;
      return (m.first && m.last && (b.includes(full) || b.includes(rev))) || (h && b.includes(h)) || (mail && b.includes(mail));
    });
    return { qty: hits.reduce((s, i) => s + (num(i.qty) || 1), 0), events: [...new Set(hits.map((i) => eventById(i.eventId)?.title).filter(Boolean))] };
  }

  // Kommagetrennte Werte (Landingpage: Bereich, Interessen) als kleine Pills
  const tagList = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => `<span class="gp-tag">${esc(x)}</span>`).join(' ');

  function renderCommunity() {
    const f = ui.memberFilter || 'alle';
    const q = (ui.memberSearch || '').trim().toLowerCase();
    const all = state.members.map((m) => ({ m, t: memberTickets(m) }));
    const list = all.filter(({ m, t }) => (f === 'alle' || (f === 'ticket' ? t.qty > 0 : t.qty === 0))
      && (!q || `${m.first} ${m.last} ${m.insta} ${m.email} ${m.job || ''} ${m.field || ''} ${m.interests || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (a.m.last || '').localeCompare(b.m.last || '') || (a.m.first || '').localeCompare(b.m.first || ''));
    const withTicket = all.filter(({ t }) => t.qty > 0).length;
    const ages = state.members.map((m) => num(m.age)).filter((a) => a > 0);
    const avgAge = ages.length ? Math.round(ages.reduce((s, a) => s + a, 0) / ages.length) : 0;
    const cols = [
      { key: 'first', label: 'Vorname', w: 'minmax(110px, 1fr)' },
      { key: 'last', label: 'Nachname', w: 'minmax(110px, 1fr)' },
      { key: 'job', label: 'Beruf / Studium', w: 'minmax(130px, 1.1fr)', ph: 'z. B. Designerin, BWL-Studium' },
      { key: 'age', label: 'Alter', type: 'number', num: true, w: 'minmax(56px, .4fr)', show: (v) => v === '' ? '' : String(num(v)) },
      { key: 'insta', label: 'Instagram', w: 'minmax(120px, 1fr)', ph: '@handle', show: (v) => v ? `<a href="${esc(instaUrl(handleOf(v)))}" target="_blank" rel="noopener" data-stop>@${esc(handleOf(v))}</a>` : '' },
      { key: 'email', label: 'E-Mail', type: 'email', w: 'minmax(150px, 1.3fr)' },
      { key: 'field', label: 'Bereich', w: 'minmax(120px, 1fr)', ph: 'z. B. food, art', show: (v) => tagList(v) },
      { key: 'interests', label: 'Interessen', w: 'minmax(150px, 1.3fr)', ph: 'z. B. Supper Club', show: (v) => tagList(v) },
      { key: '_ticket', label: 'Ticket gekauft', readonly: true, w: 'minmax(120px, .9fr)', show: (v, it) => { const t = memberTickets(it); return t.qty ? `${badge(`Ja · ${t.qty}`, 'sage')}${t.events.length ? ` <span class="small muted">${esc(t.events.join(', '))}</span>` : ''}` : badge('Nein'); } },
    ];
    app.innerHTML = `
      <div class="page-head"><div><h1>Community</h1></div>
        <div class="actions"><button class="btn" data-a="sync-signups" title="Neue Newsletter-Anmeldungen von der Landingpage übernehmen">Anmeldungen abrufen</button><label class="btn">CSV importieren<input type="file" accept=".csv,text/csv,text/plain" id="memberCsv" class="hidden"></label></div>
      </div>
      <div class="stat-row">
        <div class="tile"><div class="small muted">Mitglieder</div><div class="big-text">${state.members.length}</div><div class="small muted">im Club & Newsletter</div></div>
        <div class="tile"><div class="small muted">Mit Ticket</div><div class="big-text">${withTicket}</div><div class="small muted">${state.members.length ? Math.round((withTicket / state.members.length) * 100) : 0} % der Community</div></div>
        <div class="tile"><div class="small muted">Ohne Ticket</div><div class="big-text">${state.members.length - withTicket}</div><div class="small muted">potenzielle Gäste</div></div>
        <div class="tile"><div class="small muted">Ø Alter</div><div class="big-text">${avgAge || '–'}</div><div class="small muted">${ages.length} mit Altersangabe</div></div>
      </div>
      <div class="toolbar">
        <input type="search" id="memberSearch" placeholder="Suchen…" value="${esc(ui.memberSearch || '')}">
        <div class="segmented">${[['alle', 'Alle'], ['ticket', 'Mit Ticket'], ['ohne', 'Ohne Ticket']].map(([k, l]) => `<button data-a="member-filter" data-f="${k}" class="${f === k ? 'active' : ''}">${l}</button>`).join('')}</div>
      </div>
      ${rowCards({
        key: 'member', cols, groups: [{ name: '', items: list.map(({ m }) => m) }], active: ui.rcActive, addLabel: 'Mitglied hinzufügen', addTitle: 'Mitglieder',
        empty: state.members.length ? 'Niemand passt zu diesem Filter.' : 'Noch keine Mitglieder – mit <strong>+</strong> oben rechts anlegen oder eine CSV aus deinem Newsletter-Tool importieren.',
      })}
      <p class="small muted" style="margin:.8rem .25rem 0">„Ticket gekauft“ wird automatisch aus den Buchungen unter Income erkannt (Name, Instagram oder E-Mail im Feld Käufer:in).</p>`;

    const s = $('#memberSearch');
    s.addEventListener('input', () => { ui.memberSearch = s.value; const p = s.selectionStart; renderCommunity(); const n = $('#memberSearch'); n.focus(); n.setSelectionRange(p, p); });
    $('#memberCsv').addEventListener('change', async (ev) => { const file = ev.target.files[0]; if (file) importMembersCsv(await file.text()); });
    bindRowCards(app, 'member', {
      list: () => state.members,
      onAdd: () => { const m = { id: uid(), first: '', last: '', job: '', age: '', insta: '', email: '', since: today(), newsletter: true, _new: true }; state.members.unshift(m); return m; },
      onSave: (m) => { delete m._new; m.insta = m.insta ? '@' + handleOf(m.insta) : ''; if (!m.first.trim() && !m.last.trim()) m.first = 'Neues Mitglied'; },
      onDelete: (id) => { state.members = state.members.filter((x) => x.id !== id); },
      rerender: renderCommunity,
    });
  }

  // --------------------------------------------------------------------
  // Newsletter-Anmeldungen von der Landingpage (Google Sheet via Apps Script)
  // --------------------------------------------------------------------
  // Adresse der Web-App ist fest hinterlegt (nicht geheim); nur der Schlüssel wird einmal pro Gerät gespeichert
  const SIGNUP_URL = "https://script.google.com/macros/s/AKfycbxUcA5AI0nvr5-CjNxpRReTLQCydkNQG-UkCt7CJcj7xcOnXB8Fr9baJqgjru7pyMUj/exec";
  const signupUrl = () => safeUrl(state.settings.signupUrl) || SIGNUP_URL;
  const signupConfigured = () => !!state.settings.signupToken;

  function connectSignups(then) {
    openForm({
      title: 'Landingpage verbinden',
      fields: [
        { name: 'signupToken', label: 'Geheimer Schlüssel (TOKEN aus den Skripteigenschaften) – nur einmal pro Gerät nötig', required: true, full: true, type: 'password' },
      ],
      values: { signupToken: state.settings.signupToken || '' },
      saveLabel: 'Speichern & abrufen',
      onSave: (d) => {
        state.settings.signupUrl = ''; state.settings.signupToken = String(d.signupToken || '').trim(); save();
        (then || syncSignups)();
      },
    });
  }

  async function syncSignups({ silent = false } = {}) {
    if (!signupConfigured()) { if (!silent) connectSignups(); return; }
    let data;
    try {
      const url = new URL(signupUrl());
      url.searchParams.set('token', state.settings.signupToken);
      const res = await fetch(url.toString(), { redirect: 'follow' });
      data = await res.json();
    } catch (err) {
      if (!silent) toast('Anmeldungen konnten nicht geladen werden – Verbindung prüfen');
      return;
    }
    if (!data || !data.ok) {
      if (silent && data && data.error === 'unauthorized' && !ui.signupWarned) { ui.signupWarned = true; toast('Anmeldungen: Schlüssel stimmt nicht – unter Community → Anmeldungen abrufen neu eingeben'); }
      if (!silent) { toast(data && data.error === 'unauthorized' ? 'Schlüssel stimmt nicht – bitte neu verbinden' : 'Antwort der Landingpage nicht lesbar'); if (data && data.error === 'unauthorized') connectSignups(); }
      return;
    }
    const known = new Set(state.members.map((m) => normTxt(m.email)).filter(Boolean));
    let added = 0;
    (data.signups || []).forEach((s) => {
      const email = String(s.email || '').trim();
      if (!email || known.has(normTxt(email))) return;
      const parts = String(s.name || '').trim().split(/\s+/).filter(Boolean);
      const since = /^\d{4}-\d{2}-\d{2}/.test(s.date || '') ? s.date.slice(0, 10) : today();
      state.members.push({
        id: uid(), first: parts.shift() || '', last: parts.join(' '), job: '', age: '', insta: '', email, since, newsletter: true,
        source: 'landingpage', interests: String(s.interests || ''), field: String(s.field || ''), suggestion: String(s.suggestion || ''),
        notes: `Über ${s.source === 'coming-soon' ? 'die Coming-Soon-Seite' : 'die Landingpage'} angemeldet${s.field ? ` · Bereich: ${s.field}` : ''}${s.interests ? ` · Interessen: ${s.interests}` : ''}${s.suggestion ? ` · Vorschlag: ${s.suggestion}` : ''}`,
      });
      known.add(normTxt(email));
      added++;
    });
    if (added) save();
    if (location.hash.startsWith('#/community')) renderCommunity();
    if (added || !silent) toast(added ? `${added} neue Anmeldung${added === 1 ? '' : 'en'} übernommen` : 'Keine neuen Anmeldungen');
  }

  function importMembersCsv(text) {
    const rows = parseCsv(text.replace(/^﻿/, ''));
    if (rows.length < 2) return toast('Keine Daten in der Datei gefunden');
    const head = rows[0].map((h) => h.toLowerCase().trim());
    const find = (...keys) => head.findIndex((h) => keys.some((k) => h === k || h.includes(k)));
    const c = {
      first: find('vorname', 'first name', 'firstname', 'first'), last: find('nachname', 'last name', 'lastname', 'surname', 'last'),
      name: find('name', 'full name'), age: find('alter', 'age'), job: find('beruf', 'studium', 'job', 'occupation', 'tätigkeit'), insta: find('instagram', 'insta', 'ig'), email: find('e-mail', 'email', 'mail'),
    };
    if (c.first < 0 && c.last < 0 && c.name < 0 && c.email < 0) return toast('Spalten nicht erkannt (z. B. Vorname, Nachname, E-Mail)');
    const known = new Set(state.members.map((m) => normTxt(m.email)).filter(Boolean));
    let added = 0, skipped = 0;
    rows.slice(1).forEach((r) => {
      let first = c.first >= 0 ? r[c.first] : '', last = c.last >= 0 ? r[c.last] : '';
      if (!first && !last && c.name >= 0) { const parts = String(r[c.name] || '').trim().split(/\s+/); first = parts.shift() || ''; last = parts.join(' '); }
      const email = c.email >= 0 ? String(r[c.email] || '').trim() : '';
      if (!first && !last && !email) return;
      if (email && known.has(normTxt(email))) { skipped++; return; }
      state.members.push({ id: uid(), first: String(first).trim(), last: String(last).trim(), job: c.job >= 0 ? String(r[c.job] || '').trim() : '', age: c.age >= 0 ? String(r[c.age] || '').trim() : '', insta: c.insta >= 0 && r[c.insta] ? '@' + handleOf(r[c.insta]) : '', email, since: today(), newsletter: true });
      if (email) known.add(normTxt(email));
      added++;
    });
    save(); renderCommunity();
    toast(`${added} Mitglieder importiert${skipped ? `, ${skipped} doppelte übersprungen` : ''}`);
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
        <h2>Website-Link</h2>
        <p class="muted">Der Menüpunkt „Website“ öffnet diese Adresse in einem neuen Tab.</p>
        <div class="add-row"><input id="websiteUrl" type="url" value="${esc(state.settings.websiteUrl)}" placeholder="https://…"><button class="btn primary" data-a="save-website">Speichern</button></div>
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Landingpage-Anmeldungen</h2>
        <p class="muted">${signupConfigured() ? 'Verbunden – neue Newsletter-Anmeldungen landen beim Öffnen von Community automatisch in der Mitgliederliste.' : 'Noch nicht verbunden. Trage die Apps-Script-Adresse und den geheimen Schlüssel ein.'}</p>
        <button class="btn primary" data-a="connect-signups">${signupConfigured() ? 'Verbindung ändern' : 'Verbinden'}</button>
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Neu starten</h2>
        <p class="muted">Löscht alle Daten in diesem Browser. Vorher exportieren!</p>
        <button class="btn danger" data-a="wipe">Alles löschen</button>
      </section>`;
  }

  // ====================================================================
  // Zentrale Klick-Aktionen
  // ====================================================================
  const curNl = () => state.newsletters.find((x) => x.id === (location.hash.match(/^#\/newsletter\/([^/]+)/) || [])[1]);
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
      save(); toast('Event gelöscht'); location.hash = '#/projects';
    },
    'done-task': (d) => {
      const k = findTask(d.e, d.t);
      if (k) { setTaskStatus(k, 'done'); save(); toast('Erledigt'); setTimeout(route, 300); }
    },
    'del-idea': (d) => { const e = currentEvent(); e.ideas = e.ideas.filter((x) => x.id !== d.id); save(); route(); },
    'del-mood': (d) => { const e = currentEvent(); if (!confirm('Bild entfernen?')) return; e.mood = e.mood.filter((x) => x.id !== d.id); save(); route(); },
    'zoom': (d, el) => openImage(el.src),
    'del-cost': (d) => { const e = currentEvent(); e.costs = e.costs.filter((x) => x.id !== d.id); save(); route(); },
    'del-task': (d) => { const e = currentEvent(); e.tasks = e.tasks.filter((x) => x.id !== d.id); save(); route(); },
    'del-guest': (d) => { const e = currentEvent(); e.guests = e.guests.filter((x) => x.id !== d.id); save(); route(); },
    'cost-template': (d) => {
      const e = eventById(d.id);
      [['Raummiete', 'Location'], ['Essen', 'Catering'], ['Service', 'Catering'], ['Wein & Softdrinks', 'Getränke'], ['Kaffee & Matcha', 'Getränke'],
        ['Tüten & Verpackung', 'Goodie Bag'], ['Inhalte / Produkte', 'Goodie Bag'], ['Blumen', 'Deko & Blumen'], ['Kerzen & Tischdeko', 'Deko & Blumen'],
        ['Flyer & Menükarten', 'Marketing & Druck'], ['Fotografie', 'Event'], ['Musik / DJ', 'Event']]
        .forEach(([label, section]) => e.costs.push({ id: uid(), label, section, partnerId: '', planned: '', actual: '', paid: false }));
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
    'stamm-tab': (d) => { ui.stammTab = d.tab; ui.stammSearch = ''; if (location.hash !== '#/relations') location.hash = '#/relations'; else renderStammdaten(); },
    'edit-event-card': (d) => { ui.nextMode = 'edit'; ui.lastEvent = null; location.hash = '#/event/' + d.id; },
    'event-mode': (d) => { ui.eventMode = d.m; route(); window.scrollTo(0, 0); },
    'save-event': () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // offene Eingabe übernehmen
      save(); ui.eventMode = 'read'; route(); window.scrollTo(0, 0); toast('Gespeichert');
    },
    'edit-handle': () => openForm({
      title: 'Instagram-Account', saveLabel: 'Speichern',
      fields: [{ name: 'handle', label: 'Benutzername', full: true, placeholder: '@azakistable' }],
      values: { handle: state.social.handle },
      onSave: (d) => { state.social.handle = d.handle.trim(); save(); route(); toast('Instagram gespeichert'); },
    }),
    'member-filter': (d) => { ui.memberFilter = d.f; renderCommunity(); },
    'new-newsletter': () => {
      const n = { id: uid(), subject: 'Neuer Newsletter', preheader: '', status: 'Entwurf', date: addDays(today(), 7), time: '09:00', audience: 'Alle', blocks: [] };
      state.newsletters.push(n); save(); location.hash = '#/newsletter/' + n.id;
    },
    'edit-newsletter': (d) => { location.hash = '#/newsletter/' + d.id; },
    'nl-meta': (d) => editNewsletter(d.id),
    'nl-template': (d) => { const n = curNl(); n.blocks = withIds(NL_TEMPLATES[d.t]()); save(); route(); },
    'nl-add': (d) => {
      const n = curNl();
      const defaults = { hero: { image: BRAND_IMAGES[0], title: '' }, heading: { text: '' }, text: { text: '' }, image: { image: BRAND_IMAGES[2], caption: '' }, event: { eventId: nextEventId(), label: 'Platz sichern', url: '' }, button: { label: 'Mehr erfahren', url: '' }, divider: {} };
      n.blocks.push({ id: uid(), type: d.type, ...defaults[d.type] }); save(); route();
      setTimeout(() => { const last = $$('.nb-block').pop(); if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('input, textarea, select', last)?.focus(); } }, 50);
    },
    'nl-move': (d) => {
      const n = curNl(); const i = n.blocks.findIndex((b) => b.id === d.bid); const j = i + Number(d.dir);
      if (i < 0 || j < 0 || j >= n.blocks.length) return;
      [n.blocks[i], n.blocks[j]] = [n.blocks[j], n.blocks[i]]; save(); route();
    },
    'nl-del': (d) => { const n = curNl(); n.blocks = n.blocks.filter((b) => b.id !== d.bid); save(); route(); },
    'nl-copy': async (d) => {
      const html = newsletterHtml(state.newsletters.find((x) => x.id === d.id));
      try { await navigator.clipboard.writeText(html); toast('HTML kopiert – in dein Mail-Tool einfügen'); }
      catch { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'newsletter.html'; a.click(); toast('HTML als Datei heruntergeladen'); }
    },
    'nl-preview': (d) => {
      const url = URL.createObjectURL(new Blob([newsletterHtml(state.newsletters.find((x) => x.id === d.id))], { type: 'text/html' }));
      window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
    'open-website': () => { document.body.classList.remove('menu-open'); openWebsite(); },
    'sync-signups': () => syncSignups(),
    'connect-signups': () => connectSignups(() => { renderData(); syncSignups(); }),
    'save-website': () => {
      const v = $('#websiteUrl').value.trim();
      if (v && !safeUrl(v)) return toast('Bitte eine gültige Adresse eingeben');
      state.settings.websiteUrl = safeUrl(v); save(); toast(v ? 'Website-Link gespeichert' : 'Website-Link entfernt');
    },
    'new-graphic': () => editGraphic(currentEvent(), null),
    'edit-graphic': (d) => editGraphic(currentEvent(), d.id),
    'open-graphic': (d) => { const g = currentEvent()?.graphics.find((x) => x.id === d.id); if (g?.file) openDataUrl(g.file); },
    'toggle-fav': (d) => { const x = d.kind === 'loc' ? locById(d.id) : partnerById(d.id); if (!x) return; x.fav = !x.fav; save(); renderStammdaten(); toast(x.fav ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt'); },
    'fav-filter': () => { ui.favOnly = !ui.favOnly; renderStammdaten(); },
    'view-location': (d) => viewRelation(d.id, true),
    'view-newsletter': (d) => viewNewsletter(d.id),
    'view-partner': (d) => viewRelation(d.id, false),
    'nl-view': (d) => { ui.nlView = d.v; try { localStorage.setItem('azakistable.nlView', d.v); } catch {} renderNewsletter(); },
    'stamm-view': (d) => { ui.stammView = d.v; try { localStorage.setItem('azakistable.stammView2', d.v); } catch {} renderStammdaten(); },
    'partner-cat': (d) => { ui.partnerCat = d.c; renderStammdaten(); },
    'add-color': () => { state.brand.colors.push({ id: uid(), name: 'Neue Farbe', hex: '#CCCCCC', usage: '' }); save(); renderCI(); },
    'del-color': (d) => { state.brand.colors = state.brand.colors.filter((x) => x.id !== d.id); save(); renderCI(); },
    'add-font': () => { state.brand.fonts.push({ id: uid(), name: 'Neue Schrift', usage: '' }); save(); renderCI(); },
    'del-font': (d) => { state.brand.fonts = state.brand.fonts.filter((x) => x.id !== d.id); save(); renderCI(); },
    'go-income': (d) => { ui.incomeEvent = d.id; location.hash = '#/income'; },
    'go-invoices': (d) => { ui.invoiceEvent = d.id; ui.invoiceFilter = 'alle'; location.hash = '#/invoices'; },
    'new-task': () => editTask(null, null),
    'task-move': (d, el) => {
      const c = el.closest('.kcard'); const k = findTask(c.dataset.e, c.dataset.t); if (!k) return;
      const keys = TASK_COLS.map(([x]) => x);
      const i = Math.max(0, Math.min(keys.length - 1, keys.indexOf(taskStatus(k)) + Number(d.dir)));
      setTaskStatus(k, keys[i]); save(); renderTasks();
    },
    'new-invoice': () => editInvoice(null),
    'edit-invoice': (d) => editInvoice(d.id),
    'invoice-filter': (d) => { ui.invoiceFilter = d.f; renderInvoices(); },
    'open-invoice-file': (d) => { const i = state.invoices.find((x) => x.id === d.id); if (i?.file) openDataUrl(i.file); },
    'new-income': () => editIncome(null),
    'new-income-for': (d) => { const e = eventById(d.id); editIncome(null, { eventId: d.id, amount: num(e?.price) || '' }); },
    'edit-income': (d) => editIncome(d.id),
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
    if (el.tagName === 'A' && !['stamm-tab', 'go-income', 'go-invoices', 'open-website'].includes(el.dataset.a)) return;
    if (el.tagName === 'A') ev.preventDefault();
    actions[el.dataset.a](el.dataset, el);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('.entity[data-a]')) ev.target.click();
  });

  // ====================================================================
  // Start
  // ====================================================================
  // ====================================================================
  // Eigenes weißes Dropdown-Menü statt System-Menü (für alle <select>)
  // ====================================================================
  const dd = { menu: null, select: null, active: -1 };
  function closeDropdown() {
    if (dd.menu) dd.menu.remove();
    if (dd.select) dd.select.classList.remove('dd-open');
    dd.menu = null; dd.select = null; dd.active = -1;
  }
  function chooseDropdown(i) {
    const sel = dd.select; if (!sel) return;
    const opt = sel.options[i]; if (!opt || opt.disabled) return;
    if (sel.selectedIndex !== i) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    closeDropdown(); sel.focus();
  }
  function markActive(i) {
    if (!dd.menu) return;
    const items = $$('.dd-item', dd.menu);
    items.forEach((el) => el.classList.toggle('active', Number(el.dataset.i) === i));
    dd.active = i;
    const el = items.find((x) => Number(x.dataset.i) === i); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function openDropdown(sel) {
    closeDropdown();
    const host = sel.closest('dialog[open]') || document.body;
    const menu = document.createElement('div');
    menu.className = 'dd-menu'; menu.setAttribute('role', 'listbox');
    menu.innerHTML = [...sel.options].map((o, i) => o.hidden ? '' : `<div class="dd-item ${o.selected ? 'selected' : ''} ${o.disabled ? 'disabled' : ''}" role="option" aria-selected="${o.selected}" data-i="${i}">
      <span>${esc(o.textContent)}</span>${o.selected ? icon('check', 14).replace(ICONS.check, '<path d="M5 12.5l4.5 4.5L19 7.5"/>') : ''}</div>`).join('');
    host.appendChild(menu);
    const r = sel.getBoundingClientRect();
    const w = Math.max(r.width, 200);
    menu.style.minWidth = w + 'px';
    const mh = Math.min(menu.scrollHeight, 320);
    const below = window.innerHeight - r.bottom - 8;
    const top = below >= mh || below >= r.top ? r.bottom + 6 : Math.max(8, r.top - mh - 6);
    menu.style.top = top + 'px';
    menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
    menu.addEventListener('mousedown', (ev) => ev.preventDefault());
    menu.addEventListener('click', (ev) => { const it = ev.target.closest('.dd-item'); if (it && !it.classList.contains('disabled')) chooseDropdown(Number(it.dataset.i)); });
    menu.addEventListener('mousemove', (ev) => { const it = ev.target.closest('.dd-item'); if (it) markActive(Number(it.dataset.i)); });
    dd.menu = menu; dd.select = sel; sel.classList.add('dd-open');
    markActive(sel.selectedIndex);
  }
  const isTouch = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  document.addEventListener('mousedown', (ev) => {
    const sel = ev.target.closest('select');
    if (sel && !sel.disabled && !isTouch()) {
      ev.preventDefault(); sel.focus();
      if (dd.select === sel) closeDropdown(); else openDropdown(sel);
      return;
    }
    if (dd.menu && !dd.menu.contains(ev.target)) closeDropdown();
  }, true);
  document.addEventListener('keydown', (ev) => {
    const sel = ev.target.closest?.('select');
    if (dd.menu) {
      const opts = [...dd.select.options].map((o, i) => (!o.hidden && !o.disabled ? i : -1)).filter((i) => i >= 0);
      const pos = opts.indexOf(dd.active);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); markActive(opts[Math.min(opts.length - 1, pos + 1)]); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); markActive(opts[Math.max(0, pos - 1)]); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); chooseDropdown(dd.active); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); const s = dd.select; closeDropdown(); s.focus(); }
      else if (ev.key === 'Tab') closeDropdown();
      return;
    }
    if (sel && !isTouch() && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(ev.key)) { ev.preventDefault(); openDropdown(sel); }
  }, true);
  window.addEventListener('resize', closeDropdown);
  document.addEventListener('scroll', (ev) => { if (dd.menu && !dd.menu.contains(ev.target)) closeDropdown(); }, true);
  window.addEventListener('hashchange', closeDropdown);

// Vorschlagsliste für freie Namensfelder (gleicher Look wie die Dropdowns)
const cb = { menu: null, input: null, active: -1, items: [] };
function closeCombo() { if (cb.menu) cb.menu.parentNode?.removeChild(cb.menu); cb.menu = null; cb.input = null; cb.active = -1; }
function openCombo(inp) {
  const items = comboItems(inp.dataset.combo, inp.value);
  if (!items.length) return closeCombo();
  if (!cb.menu) {
    cb.menu = document.createElement('div'); cb.menu.className = 'dd-menu combo-menu'; cb.menu.setAttribute('role', 'listbox'); document.body.appendChild(cb.menu);
    cb.menu.addEventListener('mousedown', (ev) => { ev.preventDefault(); const it = ev.target.closest('.dd-item'); if (it) pickCombo(Number(it.dataset.i)); });
    cb.menu.addEventListener('mousemove', (ev) => { const it = ev.target.closest('.dd-item'); if (it) markCombo(Number(it.dataset.i)); });
  }
  cb.input = inp; cb.items = items; cb.active = -1;
  cb.menu.innerHTML = `<div class="combo-hint">Aus Relationships</div>` + items.map((x, i) => `<div class="dd-item" role="option" data-i="${i}">
    ${x.img ? `<img src="${esc(safeUrl(x.img))}" alt="">` : `<i class="combo-dot"></i>`}<span>${esc(x.name)}</span><small class="muted">${esc(x.meta)}</small></div>`).join('');
  const r = inp.getBoundingClientRect(), w = Math.max(r.width, 260);
  cb.menu.style.minWidth = w + 'px';
  cb.menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  const mh = Math.min(cb.menu.scrollHeight, 320);
  cb.menu.style.top = (window.innerHeight - r.bottom - 8 >= mh ? r.bottom + 6 : Math.max(8, r.top - mh - 6)) + 'px';
}
function pickCombo(i) { const x = cb.items[i]; const inp = cb.input; closeCombo(); if (x && inp) { inp.value = x.name; inp.focus(); closeCombo(); } }
function markCombo(i) { cb.active = i; $$('.dd-item', cb.menu).forEach((el) => el.classList.toggle('active', Number(el.dataset.i) === i)); }
document.addEventListener('focusin', (ev) => { if (ev.target.matches?.('input[data-combo]')) openCombo(ev.target); });
document.addEventListener('input', (ev) => { if (ev.target.matches?.('input[data-combo]')) openCombo(ev.target); });
document.addEventListener('focusout', (ev) => { if (ev.target === cb.input) setTimeout(() => { if (document.activeElement !== cb.input) closeCombo(); }, 0); });
document.addEventListener('keydown', (ev) => {
  if (!cb.menu || ev.target !== cb.input) return;
  const n = cb.items.length;
  if (ev.key === 'ArrowDown') { ev.preventDefault(); markCombo((cb.active + 1) % n); }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); markCombo((cb.active - 1 + n) % n); }
  else if (ev.key === 'Enter' && cb.active >= 0) { ev.preventDefault(); ev.stopPropagation(); pickCombo(cb.active); }
  else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeCombo(); }
}, true);
document.addEventListener('scroll', (ev) => { if (cb.menu && !cb.menu.contains(ev.target)) closeCombo(); }, true);
window.addEventListener('resize', closeCombo);
window.addEventListener('hashchange', closeCombo);

loadState().then((s) => { state = s; save(); route(); autoSyncSignups(); });
})();
