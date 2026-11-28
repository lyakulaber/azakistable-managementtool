/* Azakis Table – Event Manager
 * Alle Daten werden lokal im Browser (localStorage) gespeichert.
 * Über "Daten" kann man sie als JSON exportieren/importieren.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'azakistable.events.v1';
  const STATUSES = ['Idee', 'Planung', 'Bestätigt', 'Abgeschlossen', 'Abgesagt'];
  const RSVP = ['offen', 'zugesagt', 'abgesagt'];
  const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DOW = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $('#app');

  // ---------- Helpers ----------
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const eur = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0);
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayIso = () => isoDate(new Date());
  const parseIso = (s) => { const [y, m, d] = (s || '').split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const fmtDate = (s) => s ? parseIso(s).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' }) : '–';
  const fmtShort = (s) => s ? parseIso(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : '';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- Store ----------
  let events = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw).map(normalize);
    } catch (e) { console.warn('Konnte Daten nicht laden', e); }
    return seed();
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)); }
    catch (e) { toast('Speichern im Browser fehlgeschlagen – bitte exportieren!'); }
  }
  function normalize(e) {
    return {
      id: e.id || uid(), title: e.title || 'Ohne Titel', date: e.date || todayIso(),
      start: e.start || '', end: e.end || '', location: e.location || '', type: e.type || 'Dinner',
      status: STATUSES.includes(e.status) ? e.status : 'Idee',
      capacity: e.capacity ?? '', price: e.price ?? '', budget: e.budget ?? '', notes: e.notes || '',
      guests: Array.isArray(e.guests) ? e.guests : [],
      tasks: Array.isArray(e.tasks) ? e.tasks : [],
      costs: Array.isArray(e.costs) ? e.costs : [],
      createdAt: e.createdAt || new Date().toISOString(),
    };
  }
  function seed() {
    const d = new Date(); d.setDate(d.getDate() + 14);
    const ev = normalize({
      title: 'Beispiel: Supper Club', date: isoDate(d), start: '19:00', end: '23:00',
      location: 'Musterstraße 1, Berlin', type: 'Supper Club', status: 'Planung',
      capacity: 12, price: 65, budget: 400,
      notes: 'Menü-Idee:\n1. Mezze\n2. Hauptgang\n3. Dessert\n\n(Dies ist ein Beispiel-Event – einfach löschen.)',
      guests: [
        { id: uid(), name: 'Anna', contact: '', count: 2, rsvp: 'zugesagt', diet: 'vegetarisch' },
        { id: uid(), name: 'Mehmet', contact: '', count: 1, rsvp: 'offen', diet: '' },
      ],
      tasks: [
        { id: uid(), text: 'Menü finalisieren', due: isoDate(new Date()), done: false },
        { id: uid(), text: 'Einkaufsliste schreiben', due: '', done: false },
        { id: uid(), text: 'Einladungen verschicken', due: '', done: true },
      ],
      costs: [
        { id: uid(), label: 'Lebensmittel', amount: 220, paid: false },
        { id: uid(), label: 'Blumen & Deko', amount: 40, paid: true },
      ],
    });
    return [ev];
  }
  const byId = (id) => events.find((e) => e.id === id);
  function update(id, fn) {
    const e = byId(id);
    if (!e) return;
    fn(e);
    save();
  }

  // ---------- Derived ----------
  const confirmedGuests = (e) => e.guests.filter((g) => g.rsvp === 'zugesagt').reduce((s, g) => s + (num(g.count) || 1), 0);
  const totalCosts = (e) => e.costs.reduce((s, c) => s + num(c.amount), 0);
  const openTasks = (e) => e.tasks.filter((t) => !t.done).length;
  const isActive = (e) => e.status !== 'Abgesagt' && e.status !== 'Abgeschlossen';
  const sortByDate = (a, b) => (a.date + a.start).localeCompare(b.date + b.start);

  // ---------- Router ----------
  let ui = { search: '', status: 'aktiv', when: 'kommend', calMonth: null, detailTab: 'details' };

  function route() {
    const hash = location.hash.replace(/^#\/?/, '');
    const [page, id] = hash.split('/');
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active',
      a.dataset.route === (page || 'home') || (page === 'event' && a.dataset.route === 'events')));
    if (page === 'events') return renderEvents();
    if (page === 'kalender') return renderCalendar();
    if (page === 'daten') return renderData();
    if (page === 'event' && id) {
      if (id !== ui.lastEvent) { ui.detailTab = 'details'; ui.lastEvent = id; }
      return renderDetail(id);
    }
    ui.lastEvent = null;
    return renderHome();
  }
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

  // ---------- Views ----------
  function eventRow(e) {
    const d = parseIso(e.date);
    const taskTotal = e.tasks.length;
    const done = taskTotal - openTasks(e);
    const pct = taskTotal ? Math.round((done / taskTotal) * 100) : 0;
    const cap = num(e.capacity);
    return `
      <a class="card event-row" href="#/event/${e.id}">
        <div class="datebox"><div class="d">${d.getDate()}</div><div class="m">${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}</div></div>
        <div>
          <h3>${esc(e.title)}</h3>
          <div class="meta">${esc(e.type)}${e.start ? ' · ' + esc(e.start) + ' Uhr' : ''}${e.location ? ' · ' + esc(e.location) : ''}</div>
        </div>
        <div class="right">
          <span class="badge ${esc(e.status)}">${esc(e.status)}</span>
          <span class="small muted">👥 ${confirmedGuests(e)}${cap ? ' / ' + cap : ''} · ✅ ${done}/${taskTotal}</span>
          ${taskTotal ? `<div class="progress" title="${pct}% erledigt"><div style="width:${pct}%"></div></div>` : ''}
        </div>
      </a>`;
  }

  function renderHome() {
    const today = todayIso();
    const upcoming = events.filter((e) => e.date >= today && isActive(e)).sort(sortByDate);
    const guests = upcoming.reduce((s, e) => s + confirmedGuests(e), 0);
    const tasks = [];
    events.filter(isActive).forEach((e) => e.tasks.filter((t) => !t.done).forEach((t) => tasks.push({ e, t })));
    tasks.sort((a, b) => (a.t.due || '9999').localeCompare(b.t.due || '9999') || sortByDate(a.e, b.e));
    const revenue = upcoming.reduce((s, e) => s + confirmedGuests(e) * num(e.price), 0);
    const costs = upcoming.reduce((s, e) => s + totalCosts(e), 0);

    app.innerHTML = `
      <div class="page-head"><div><h1>Übersicht</h1><div class="muted">${fmtDate(today)}</div></div></div>
      <div class="grid stats">
        <div class="card stat"><div class="num">${upcoming.length}</div><div class="label">Kommende Events</div></div>
        <div class="card stat"><div class="num">${guests}</div><div class="label">Zugesagte Gäste</div></div>
        <div class="card stat"><div class="num">${tasks.length}</div><div class="label">Offene Aufgaben</div></div>
        <div class="card stat"><div class="num ${revenue - costs < 0 ? 'neg' : ''}">${eur(revenue - costs)}</div><div class="label">Erwarteter Gewinn (kommend)</div></div>
      </div>
      <div class="grid two-col">
        <section>
          <h2>Nächste Events</h2>
          <div class="event-list">
            ${upcoming.slice(0, 5).map(eventRow).join('') || `<div class="card empty">Keine kommenden Events.<br><br><button class="btn primary" data-new>+ Event planen</button></div>`}
          </div>
        </section>
        <section>
          <h2>Offene Aufgaben</h2>
          <div class="card">
            ${tasks.length ? `<ul class="mini-list">${tasks.slice(0, 12).map(({ e, t }) => `
              <li>
                <input type="checkbox" data-toggle-task="${e.id}:${t.id}" aria-label="Erledigt">
                <div class="grow">
                  <div>${esc(t.text)}</div>
                  <a class="small muted" href="#/event/${e.id}">${esc(e.title)}</a>
                  ${t.due ? `<span class="small ${t.due < today ? 'overdue' : 'muted'}"> · fällig ${fmtShort(t.due)}</span>` : ''}
                </div>
              </li>`).join('')}</ul>` : '<div class="empty">Alles erledigt 🎉</div>'}
          </div>
        </section>
      </div>`;
  }

  function renderEvents() {
    const today = todayIso();
    const q = ui.search.trim().toLowerCase();
    let list = events.filter((e) => {
      if (ui.status === 'aktiv' && !isActive(e)) return false;
      if (ui.status !== 'aktiv' && ui.status !== 'alle' && e.status !== ui.status) return false;
      if (ui.when === 'kommend' && e.date < today) return false;
      if (ui.when === 'vergangen' && e.date >= today) return false;
      if (q && !(`${e.title} ${e.location} ${e.type} ${e.notes}`.toLowerCase().includes(q))) return false;
      return true;
    }).sort(sortByDate);
    if (ui.when === 'vergangen') list.reverse();

    app.innerHTML = `
      <div class="page-head"><h1>Events</h1><span class="muted">${list.length} von ${events.length}</span></div>
      <div class="toolbar">
        <input type="search" id="search" placeholder="Suchen nach Titel, Ort, Notizen…" value="${esc(ui.search)}">
        <select id="fStatus">
          <option value="aktiv">Aktive (ohne abgeschl./abgesagt)</option>
          <option value="alle">Alle Status</option>
          ${STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
        </select>
        <select id="fWhen">
          <option value="kommend">Kommend</option>
          <option value="vergangen">Vergangen</option>
          <option value="alle">Alle Zeiträume</option>
        </select>
      </div>
      <div class="event-list" id="list">
        ${list.map(eventRow).join('') || '<div class="card empty">Keine Events gefunden.</div>'}
      </div>`;
    $('#fStatus').value = ui.status;
    $('#fWhen').value = ui.when;
    $('#search').addEventListener('input', (ev) => {
      ui.search = ev.target.value;
      const pos = ev.target.selectionStart;
      renderEvents();
      const s = $('#search'); s.focus(); s.setSelectionRange(pos, pos);
    });
    $('#fStatus').addEventListener('change', (ev) => { ui.status = ev.target.value; renderEvents(); });
    $('#fWhen').addEventListener('change', (ev) => { ui.when = ev.target.value; renderEvents(); });
  }

  function renderCalendar() {
    if (!ui.calMonth) { const n = new Date(); ui.calMonth = new Date(n.getFullYear(), n.getMonth(), 1); }
    const m = ui.calMonth;
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Montag = 0
    const start = new Date(first); start.setDate(1 - offset);
    const today = todayIso();
    const byDate = {};
    events.forEach((e) => (byDate[e.date] = byDate[e.date] || []).push(e));
    Object.values(byDate).forEach((l) => l.sort(sortByDate));

    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const iso = isoDate(d);
      const evs = byDate[iso] || [];
      cells += `<div class="day ${d.getMonth() !== m.getMonth() ? 'other' : ''} ${iso === today ? 'today' : ''}" data-day="${iso}">
        <span class="n">${d.getDate()}</span>
        ${evs.map((e) => `<a class="ev ${esc(e.status)}" href="#/event/${e.id}" title="${esc(e.title)}">${e.start ? esc(e.start) + ' ' : ''}${esc(e.title)}</a>`).join('')}
      </div>`;
      if (i === 34 && d.getMonth() !== m.getMonth()) break; // 5 Wochen reichen
    }

    app.innerHTML = `
      <div class="cal-head">
        <h2>${MONTHS_LONG[m.getMonth()]} ${m.getFullYear()}</h2>
        <button class="btn" data-cal="-1" aria-label="Vorheriger Monat">‹</button>
        <button class="btn" data-cal="0">Heute</button>
        <button class="btn" data-cal="1" aria-label="Nächster Monat">›</button>
      </div>
      <div class="calendar">${DOW.map((d) => `<div class="dow">${d}</div>`).join('')}${cells}</div>
      <p class="small muted">Tipp: Auf einen leeren Tag klicken, um dort ein Event anzulegen.</p>`;
  }

  function renderDetail(id) {
    const e = byId(id);
    if (!e) { app.innerHTML = `<div class="card empty">Event nicht gefunden. <a href="#/events">Zur Liste</a></div>`; return; }
    const tab = ui.detailTab;
    const guestsYes = confirmedGuests(e);
    const cap = num(e.capacity);

    app.innerHTML = `
      <a href="#/events" class="small muted">← Alle Events</a>
      <div class="detail-head">
        <div>
          <h1>${esc(e.title)} <span class="badge ${esc(e.status)}">${esc(e.status)}</span></h1>
          <div class="facts">
            <span>📅 ${fmtDate(e.date)}</span>
            ${e.start ? `<span>🕖 ${esc(e.start)}${e.end ? '–' + esc(e.end) : ''} Uhr</span>` : ''}
            ${e.location ? `<span>📍 ${esc(e.location)}</span>` : ''}
            <span>🏷️ ${esc(e.type)}</span>
          </div>
        </div>
        <div class="actions">
          <select id="statusQuick" aria-label="Status">${STATUSES.map((s) => `<option ${s === e.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <button class="btn" data-edit="${e.id}">Bearbeiten</button>
          <button class="btn" data-dup="${e.id}">Duplizieren</button>
          <button class="btn danger" data-del="${e.id}">Löschen</button>
        </div>
      </div>
      <div class="subtabs">
        ${[['details', 'Details'], ['gaeste', `Gäste (${guestsYes}${cap ? '/' + cap : ''})`], ['aufgaben', `Aufgaben (${openTasks(e)} offen)`], ['budget', 'Budget']]
          .map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'active' : ''}">${l}</button>`).join('')}
      </div>
      <div id="tabBody"></div>`;

    $('#statusQuick').addEventListener('change', (ev) => { update(e.id, (x) => (x.status = ev.target.value)); renderDetail(id); toast('Status geändert'); });
    const body = $('#tabBody');
    if (tab === 'gaeste') renderGuests(e, body);
    else if (tab === 'aufgaben') renderTasks(e, body);
    else if (tab === 'budget') renderBudget(e, body);
    else renderInfo(e, body);
  }

  function renderInfo(e, body) {
    const guestsYes = confirmedGuests(e);
    const costs = totalCosts(e);
    const revenue = guestsYes * num(e.price);
    body.innerHTML = `
      <div class="kv">
        <div class="card"><div class="v">${guestsYes}${num(e.capacity) ? ' / ' + num(e.capacity) : ''}</div><div class="k">Gäste zugesagt</div></div>
        <div class="card"><div class="v">${e.price !== '' ? eur(num(e.price)) : '–'}</div><div class="k">Preis pro Gast</div></div>
        <div class="card"><div class="v">${eur(costs)}</div><div class="k">Kosten${num(e.budget) ? ' (Budget ' + eur(num(e.budget)) + ')' : ''}</div></div>
        <div class="card"><div class="v ${revenue - costs < 0 ? 'neg' : 'pos'}">${eur(revenue - costs)}</div><div class="k">Erwarteter Gewinn</div></div>
      </div>
      <div class="card">
        <h3>Notizen / Menü</h3>
        <div class="notes">${e.notes ? esc(e.notes) : '<span class="muted">Noch keine Notizen. Über „Bearbeiten“ hinzufügen.</span>'}</div>
      </div>`;
  }

  function renderGuests(e, body) {
    const rows = e.guests.map((g) => `
      <tr data-gid="${g.id}">
        <td><input data-f="name" value="${esc(g.name)}" aria-label="Name"></td>
        <td><input data-f="contact" value="${esc(g.contact)}" placeholder="Tel. / E-Mail" aria-label="Kontakt"></td>
        <td style="width:80px"><input data-f="count" type="number" min="1" value="${esc(g.count || 1)}" aria-label="Personen"></td>
        <td><select data-f="rsvp" aria-label="Rückmeldung">${RSVP.map((r) => `<option ${r === g.rsvp ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
        <td><input data-f="diet" value="${esc(g.diet)}" placeholder="z. B. vegan, Nussallergie" aria-label="Ernährung"></td>
        <td><button class="btn icon" data-rm-guest="${g.id}" title="Entfernen">✕</button></td>
      </tr>`).join('');
    const sum = (r) => e.guests.filter((g) => g.rsvp === r).reduce((s, g) => s + (num(g.count) || 1), 0);
    const diets = e.guests.filter((g) => g.rsvp !== 'abgesagt' && g.diet).map((g) => `${esc(g.name)}: ${esc(g.diet)}`);
    body.innerHTML = `
      <div class="toolbar">
        <span class="badge zugesagt">${sum('zugesagt')} zugesagt</span>
        <span class="badge offen">${sum('offen')} offen</span>
        <span class="badge abgesagt">${sum('abgesagt')} abgesagt</span>
        ${num(e.capacity) ? `<span class="badge">${Math.max(0, num(e.capacity) - sum('zugesagt'))} Plätze frei</span>` : ''}
      </div>
      <div class="card">
        ${e.guests.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Kontakt</th><th>Pers.</th><th>Rückmeldung</th><th>Ernährung / Allergien</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : '<div class="empty">Noch keine Gäste.</div>'}
        <form class="add-row" id="addGuest">
          <input name="name" placeholder="Name des Gastes" required>
          <input name="count" class="narrow" type="number" min="1" value="1" aria-label="Personen">
          <button class="btn primary">+ Gast</button>
        </form>
      </div>
      ${diets.length ? `<div class="card" style="margin-top:1rem"><h3>Ernährung & Allergien (für die Küche)</h3><div>${diets.join('<br>')}</div></div>` : ''}`;

    body.querySelectorAll('tr[data-gid] [data-f]').forEach((el) => el.addEventListener('change', () => {
      const gid = el.closest('tr').dataset.gid;
      update(e.id, (x) => { const g = x.guests.find((g) => g.id === gid); if (g) g[el.dataset.f] = el.dataset.f === 'count' ? Math.max(1, num(el.value)) : el.value; });
      renderDetail(e.id);
    }));
    $('#addGuest').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      update(e.id, (x) => x.guests.push({ id: uid(), name: f.get('name').trim(), contact: '', count: Math.max(1, num(f.get('count'))), rsvp: 'offen', diet: '' }));
      renderDetail(e.id);
      $('#addGuest input[name=name]').focus();
    });
  }

  function renderTasks(e, body) {
    const today = todayIso();
    const sorted = [...e.tasks].sort((a, b) => (a.done - b.done) || (a.due || '9999').localeCompare(b.due || '9999'));
    body.innerHTML = `
      <div class="card">
        ${sorted.length ? sorted.map((t) => `
          <div class="task ${t.done ? 'done' : ''}" data-tid="${t.id}">
            <input type="checkbox" data-f="done" ${t.done ? 'checked' : ''} aria-label="Erledigt">
            <input class="text" data-f="text" value="${esc(t.text)}" aria-label="Aufgabe" style="border-color:transparent;background:transparent">
            <input type="date" data-f="due" value="${esc(t.due)}" aria-label="Fällig" class="${!t.done && t.due && t.due < today ? 'overdue' : ''}">
            <button class="btn icon" data-rm-task="${t.id}" title="Entfernen">✕</button>
          </div>`).join('') : '<div class="empty">Noch keine Aufgaben.</div>'}
        <form class="add-row" id="addTask">
          <input name="text" placeholder="Neue Aufgabe, z. B. Wein bestellen" required>
          <input name="due" type="date" class="narrow" style="flex-basis:150px" aria-label="Fällig am">
          <button class="btn primary">+ Aufgabe</button>
        </form>
        ${e.tasks.length === 0 ? `<div class="add-row"><button class="btn sm" id="tplTasks">Standard-Checkliste einfügen</button></div>` : ''}
      </div>`;

    body.querySelectorAll('.task [data-f]').forEach((el) => el.addEventListener('change', () => {
      const tid = el.closest('.task').dataset.tid;
      update(e.id, (x) => { const t = x.tasks.find((t) => t.id === tid); if (t) t[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; });
      renderDetail(e.id);
    }));
    $('#addTask').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      update(e.id, (x) => x.tasks.push({ id: uid(), text: f.get('text').trim(), due: f.get('due') || '', done: false }));
      renderDetail(e.id);
      $('#addTask input[name=text]').focus();
    });
    const tpl = $('#tplTasks');
    if (tpl) tpl.addEventListener('click', () => {
      const d = parseIso(e.date);
      const before = (days) => { const x = new Date(d); x.setDate(x.getDate() - days); return isoDate(x); };
      const items = [
        ['Menü festlegen', 21], ['Einladungen / Ticketlink verschicken', 18], ['Location & Equipment klären', 14],
        ['Getränke bestellen', 7], ['Zusagen & Allergien abfragen', 5], ['Einkaufsliste erstellen', 3],
        ['Einkaufen', 1], ['Mise en place', 0], ['Abrechnung & Feedback', -2],
      ];
      update(e.id, (x) => items.forEach(([text, days]) => x.tasks.push({ id: uid(), text, due: before(days), done: false })));
      renderDetail(e.id);
    });
  }

  function renderBudget(e, body) {
    const costs = totalCosts(e);
    const paid = e.costs.filter((c) => c.paid).reduce((s, c) => s + num(c.amount), 0);
    const budget = num(e.budget);
    const revenue = confirmedGuests(e) * num(e.price);
    body.innerHTML = `
      <div class="kv">
        <div class="card"><div class="v">${budget ? eur(budget) : '–'}</div><div class="k">Budget</div></div>
        <div class="card"><div class="v ${budget && costs > budget ? 'neg' : ''}">${eur(costs)}</div><div class="k">Kosten gesamt${budget ? ` (${Math.round((costs / budget) * 100)}%)` : ''}</div></div>
        <div class="card"><div class="v">${eur(paid)}</div><div class="k">Davon bezahlt</div></div>
        <div class="card"><div class="v">${eur(revenue)}</div><div class="k">Einnahmen (${confirmedGuests(e)} × ${eur(num(e.price))})</div></div>
      </div>
      <div class="card">
        ${e.costs.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Posten</th><th class="num">Betrag (€)</th><th>Bezahlt</th><th></th></tr></thead>
          <tbody>${e.costs.map((c) => `
            <tr data-cid="${c.id}">
              <td><input data-f="label" value="${esc(c.label)}" aria-label="Posten"></td>
              <td class="num" style="width:140px"><input data-f="amount" type="number" step="0.01" value="${esc(c.amount)}" style="text-align:right" aria-label="Betrag"></td>
              <td style="width:80px"><input type="checkbox" data-f="paid" ${c.paid ? 'checked' : ''} aria-label="Bezahlt"></td>
              <td style="width:40px"><button class="btn icon" data-rm-cost="${c.id}" title="Entfernen">✕</button></td>
            </tr>`).join('')}</tbody>
          <tfoot><tr><td>Summe</td><td class="num">${eur(costs)}</td><td colspan="2"></td></tr></tfoot>
        </table></div>` : '<div class="empty">Noch keine Kosten erfasst.</div>'}
        <form class="add-row" id="addCost">
          <input name="label" placeholder="Posten, z. B. Lebensmittel" required>
          <input name="amount" type="number" step="0.01" class="narrow" placeholder="€" required aria-label="Betrag">
          <button class="btn primary">+ Kosten</button>
        </form>
      </div>`;

    body.querySelectorAll('tr[data-cid] [data-f]').forEach((el) => el.addEventListener('change', () => {
      const cid = el.closest('tr').dataset.cid;
      update(e.id, (x) => {
        const c = x.costs.find((c) => c.id === cid);
        if (c) c[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.dataset.f === 'amount' ? num(el.value) : el.value;
      });
      renderDetail(e.id);
    }));
    $('#addCost').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      update(e.id, (x) => x.costs.push({ id: uid(), label: f.get('label').trim(), amount: num(f.get('amount')), paid: false }));
      renderDetail(e.id);
      $('#addCost input[name=label]').focus();
    });
  }

  function renderData() {
    app.innerHTML = `
      <div class="page-head"><h1>Daten</h1></div>
      <div class="grid two-col">
        <div class="card">
          <h2>Backup exportieren</h2>
          <p class="muted">Deine Events werden nur in diesem Browser gespeichert. Exportiere regelmäßig ein Backup – damit kannst du sie auch auf einem anderen Gerät importieren.</p>
          <button class="btn primary" id="exportBtn">JSON herunterladen</button>
          <button class="btn" id="csvBtn">Gästelisten als CSV</button>
        </div>
        <div class="card">
          <h2>Backup importieren</h2>
          <p class="muted">Lädt eine zuvor exportierte JSON-Datei. Du kannst wählen, ob ersetzt oder zusammengeführt wird.</p>
          <input type="file" id="importFile" accept="application/json,.json">
          <div class="add-row">
            <button class="btn" id="importMerge">Zusammenführen</button>
            <button class="btn danger" id="importReplace">Alles ersetzen</button>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:1rem">
        <h2>Alles löschen</h2>
        <p class="muted">Entfernt alle ${events.length} Events aus diesem Browser. Vorher exportieren!</p>
        <button class="btn danger" id="wipeBtn">Alle Daten löschen</button>
      </div>`;

    const download = (name, text, type) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#exportBtn').addEventListener('click', () => {
      download(`azakistable-events-${todayIso()}.json`, JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), events }, null, 2), 'application/json');
      toast('Backup exportiert');
    });
    $('#csvBtn').addEventListener('click', () => {
      const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [['Event', 'Datum', 'Name', 'Kontakt', 'Personen', 'Rückmeldung', 'Ernährung'].map(q).join(';')];
      [...events].sort(sortByDate).forEach((e) => e.guests.forEach((g) => lines.push([e.title, e.date, g.name, g.contact, g.count, g.rsvp, g.diet].map(q).join(';'))));
      download(`azakistable-gaeste-${todayIso()}.csv`, '﻿' + lines.join('\n'), 'text/csv');
    });
    const readImport = async () => {
      const file = $('#importFile').files[0];
      if (!file) { toast('Bitte zuerst eine Datei wählen'); return null; }
      try {
        const data = JSON.parse(await file.text());
        const list = Array.isArray(data) ? data : data.events;
        if (!Array.isArray(list)) throw new Error('Format');
        return list.map(normalize);
      } catch { toast('Datei konnte nicht gelesen werden'); return null; }
    };
    $('#importMerge').addEventListener('click', async () => {
      const list = await readImport(); if (!list) return;
      const map = new Map(events.map((e) => [e.id, e]));
      list.forEach((e) => map.set(e.id, e));
      events = [...map.values()]; save(); toast(`${list.length} Events importiert`); renderData();
    });
    $('#importReplace').addEventListener('click', async () => {
      const list = await readImport(); if (!list) return;
      if (!confirm(`Alle ${events.length} bestehenden Events durch ${list.length} importierte ersetzen?`)) return;
      events = list; save(); toast('Daten ersetzt'); renderData();
    });
    $('#wipeBtn').addEventListener('click', () => {
      if (!confirm('Wirklich alle Events löschen? Das kann nicht rückgängig gemacht werden.')) return;
      events = []; save(); toast('Alle Daten gelöscht'); renderData();
    });
  }

  // ---------- Event dialog ----------
  const dialog = $('#eventDialog');
  const form = $('#eventForm');
  form.status.innerHTML = STATUSES.map((s) => `<option>${s}</option>`).join('');
  let editingId = null;

  function openEventDialog(id = null, presetDate = null) {
    editingId = id;
    const e = id ? byId(id) : null;
    $('#eventDialogTitle').textContent = e ? 'Event bearbeiten' : 'Neues Event';
    form.reset();
    const v = e || { date: presetDate || todayIso(), status: 'Planung', type: 'Dinner', start: '19:00' };
    ['title', 'date', 'start', 'end', 'location', 'type', 'status', 'capacity', 'price', 'budget', 'notes'].forEach((k) => {
      if (v[k] !== undefined) form[k].value = v[k];
    });
    dialog.showModal();
    form.title.focus();
  }
  $('#eventCancel').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    f.title = f.title.trim();
    if (editingId) {
      update(editingId, (x) => Object.assign(x, f));
      toast('Event gespeichert');
    } else {
      const e = normalize(f);
      events.push(e); save();
      editingId = e.id;
      ui.detailTab = 'details';
      toast('Event angelegt');
    }
    dialog.close();
    if (location.hash !== `#/event/${editingId}`) location.hash = `#/event/${editingId}`;
    else route();
  });
  $('#newEventBtn').addEventListener('click', () => openEventDialog());

  // ---------- Global click delegation ----------
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button, [data-day], input[type=checkbox]');
    if (!t) return;
    const d = t.dataset;
    if (d.new !== undefined) return openEventDialog();
    if (d.edit) return openEventDialog(d.edit);
    if (d.tab) { ui.detailTab = d.tab; return route(); }
    if (d.cal !== undefined) {
      const step = Number(d.cal);
      if (step === 0) ui.calMonth = null;
      else ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() + step, 1);
      return renderCalendar();
    }
    if (d.day && !ev.target.closest('a')) return openEventDialog(null, d.day);
    if (d.toggleTask) {
      const [eid, tid] = d.toggleTask.split(':');
      update(eid, (x) => { const task = x.tasks.find((k) => k.id === tid); if (task) task.done = true; });
      toast('Aufgabe erledigt');
      return setTimeout(renderHome, 250);
    }
    if (d.dup) {
      const src = byId(d.dup);
      const copy = normalize(JSON.parse(JSON.stringify(src)));
      copy.id = uid(); copy.title = src.title + ' (Kopie)'; copy.status = 'Idee'; copy.createdAt = new Date().toISOString();
      copy.guests = [];
      copy.tasks = copy.tasks.map((k) => ({ ...k, id: uid(), done: false }));
      copy.costs = copy.costs.map((c) => ({ ...c, id: uid(), paid: false }));
      events.push(copy); save();
      toast('Event dupliziert (ohne Gäste)');
      location.hash = `#/event/${copy.id}`;
      return;
    }
    if (d.del) {
      const e = byId(d.del);
      if (!confirm(`„${e.title}“ wirklich löschen?`)) return;
      events = events.filter((x) => x.id !== d.del); save();
      toast('Event gelöscht');
      location.hash = '#/events';
      return;
    }
    const eid = (location.hash.match(/^#\/event\/([^/]+)/) || [])[1];
    if (d.rmGuest) { update(eid, (x) => (x.guests = x.guests.filter((g) => g.id !== d.rmGuest))); return renderDetail(eid); }
    if (d.rmTask) { update(eid, (x) => (x.tasks = x.tasks.filter((k) => k.id !== d.rmTask))); return renderDetail(eid); }
    if (d.rmCost) { update(eid, (x) => (x.costs = x.costs.filter((c) => c.id !== d.rmCost))); return renderDetail(eid); }
  });

  route();
})();
