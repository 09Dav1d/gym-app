// Übersicht (Phase 6): Gym-Tage als Kästchen + Kraftsteigerungs-Diagramm.
//
// Aufbau der Seite:
//   1. Umschalter "Monat | Jahr" (A9) – die Wahl wird gespeichert.
//      Haben du und eine andere Person euch gegenseitig freigegeben (A10),
//      gibt es einen dritten Reiter "Gemeinsam": Jahresansicht mit zwei
//      Farben, Tage mit euch beiden in der Mischfarbe.
//   2. Karte mit dem Kästchenraster. Jedes Kästchen ist ein Tag; gefüllt =
//      an diesem Tag gab es ein Training (Gym-Tag, Entscheidung 19.12.).
//      Mit ‹ › blättert man zu früheren Monaten/Jahren.
//      Jahr  = 12 kleine Monatskalender (Kalenderjahr, Jan–Dez)
//      Monat = ein großer Kalender mit Tageszahlen
//   3. "Kraftsteigerung" (A13): Übung wählen → Gewicht über die Zeit
//
// Die Farbe der Kästchen (A14) kommt aus den Einstellungen und steckt in
// der CSS-Variable --box (siehe app.css, [data-box="…"]).
//
// Alles kommt aus dem lokalen Speicher – funktioniert also auch offline.

import { esc, icon } from '../ui.js';
import { kg, emptyState } from './common.js';
import * as db from '../data.js';
import * as sharing from '../sharing.js';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli',
                'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

// Was gerade angezeigt wird. Liegt außerhalb der Funktion, damit es erhalten
// bleibt, wenn die Seite neu gezeichnet wird (z. B. nach einem Abgleich).
const state = {
  year: null,         // angezeigtes Jahr
  month: null,        // angezeigter Monat (0 = Januar) – nur in der Monatsansicht
  exerciseId: null,   // Übung im Diagramm
  checkedAt: 0,       // wann zuletzt der Teilen-Stand vom Server geholt wurde
};

export async function renderOverview(page) {
  const [settings, days, history, share, partnerDays] = await Promise.all([
    db.getSettings(), db.gymDays(), db.strengthHistory(),
    sharing.cachedStatus(), sharing.cachedPartnerDays(),
  ]);
  document.documentElement.dataset.box = settings.box_color;
  document.documentElement.dataset.partner = settings.partner_color;
  const shared = Boolean(share?.mutual);

  const now = new Date();
  state.year ??= now.getFullYear();
  state.month ??= now.getMonth();

  // Blättern: zurück bis zum ersten Training, vor bis heute (nicht in die Zukunft)
  // (Trainings liegen nie in der Zukunft – das Datum lässt die App nicht zu.)
  // In der gemeinsamen Ansicht zählt auch das erste Training der anderen Person.
  const first = [...days, ...(shared ? partnerDays : [])].sort()[0];
  const limits = {
    minYear: first ? Number(first.slice(0, 4)) : now.getFullYear(),
    minMonth: first ? Number(first.slice(5, 7)) - 1 : now.getMonth(),
    maxYear: now.getFullYear(),
    maxMonth: now.getMonth(),
  };

  // "Gemeinsam" gespeichert, aber das Teilen ist inzwischen beendet → Jahr
  const mode = settings.view_mode === 'shared' && !shared ? 'year' : settings.view_mode;
  const modes = [['month', 'Monat'], ['year', 'Jahr'], ...(shared ? [['shared', 'Gemeinsam']] : [])];
  const partnerName = settings.partner_name || 'Partner';
  page.innerHTML = `
    <h1 class="large-title">Übersicht</h1>

    <div class="segmented" id="view-mode" role="radiogroup" aria-label="Ansicht">
      ${modes.map(([id, label]) => `
        <button type="button" role="radio" data-mode="${id}" aria-checked="${mode === id}"
                class="${mode === id ? 'selected' : ''}">${label}</button>`).join('')}
    </div>

    <section class="group heat" aria-label="Gym-Tage">
      ${mode === 'shared' ? sharedView(days, partnerDays, partnerName, limits)
        : mode === 'year' ? yearView(days, limits) : monthView(days, limits)}
    </section>

    <p class="section-title">Kraftsteigerung</p>
    <section id="strength"></section>
  `;

  // Monat | Jahr umschalten (und merken)
  page.querySelector('#view-mode').addEventListener('click', async (e) => {
    const next = e.target.closest('button')?.dataset.mode;
    if (!next || next === mode) return;
    await db.setViewMode(next);
    renderOverview(page);
  });

  // ‹ › blättern
  page.querySelector('.heat').addEventListener('click', (e) => {
    const nav = e.target.closest('[data-step]');
    const monthLink = e.target.closest('[data-month]');
    if (nav && !nav.disabled) {
      step(mode === 'shared' ? 'year' : mode, Number(nav.dataset.step));
      renderOverview(page);
    } else if (monthLink) {
      // Monat in der Jahresansicht antippen → diesen Monat groß zeigen
      state.month = Number(monthLink.dataset.month);
      db.setViewMode('month').then(() => renderOverview(page));
    }
  });

  strengthSection(page.querySelector('#strength'), history);
  refreshSharing(page);
}

// Teilen-Stand im Hintergrund vom Server holen (höchstens einmal pro Minute).
// Hat sich etwas geändert (z. B. die andere Person hat gerade freigegeben
// oder neu trainiert), die Seite neu zeichnen – sofern sie noch offen ist.
async function refreshSharing(page) {
  if (Date.now() - state.checkedAt < 60_000 || !navigator.onLine) return;
  state.checkedAt = Date.now();
  const { status, changed } = await sharing.refreshStatus();
  const days = status?.mutual ? await sharing.refreshPartnerDays() : { changed: false };
  if ((changed || days.changed) && page.isConnected && location.hash.startsWith('#/uebersicht')) {
    renderOverview(page);
  }
}

// Einen Monat bzw. ein Jahr vor oder zurück
function step(mode, dir) {
  if (mode === 'year') {
    state.year += dir;
    return;
  }
  state.month += dir;
  if (state.month < 0) { state.month = 11; state.year -= 1; }
  if (state.month > 11) { state.month = 0; state.year += 1; }
}


// ---------------------------------------------------------------------
// Kästchenraster
// ---------------------------------------------------------------------

// Datum als Text "2026-12-05" (so steht es auch in der Datenbank)
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

function todayIso() {
  const t = new Date();
  return iso(t.getFullYear(), t.getMonth(), t.getDate());
}

// Wochentag des 1. eines Monats: 0 = Montag … 6 = Sonntag
// (getDay() zählt ab Sonntag = 0, in Deutschland beginnt die Woche montags)
const firstWeekday = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7;
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();

function countText(n) {
  return n === 1 ? '1 Gym-Tag' : `${n} Gym-Tage`;
}

// Kopf der Karte: "Dezember 2026", darunter die Anzahl, rechts ‹ ›
function header(title, count, canBack, canNext, mode) {
  const unit = mode === 'year' ? 'Jahr' : 'Monat';
  return `
    <div class="heat-head">
      <div>
        <h2 class="heat-title">${esc(title)}</h2>
        <p class="heat-count">${esc(countText(count))}</p>
      </div>
      <div class="heat-nav">
        <button type="button" class="icon-button" data-step="-1" ${canBack ? '' : 'disabled'}
                aria-label="Vorheriges ${unit}">${icon('back')}</button>
        <button type="button" class="icon-button" data-step="1" ${canNext ? '' : 'disabled'}
                aria-label="Nächstes ${unit}">${icon('chevron')}</button>
      </div>
    </div>`;
}

// Jahresansicht: 12 kleine Monatskalender (3 nebeneinander)
function yearView(days, limits) {
  const y = state.year;
  const today = todayIso();
  let total = 0;
  const months = MONTHS.map((name, m) => {
    let count = 0;
    let cells = '<span></span>'.repeat(firstWeekday(y, m));        // leere Felder vor dem 1.
    for (let d = 1; d <= daysInMonth(y, m); d++) {
      const date = iso(y, m, d);
      const gym = days.has(date);
      if (gym) count++;
      cells += `<span class="${cellClass(date, gym, today)}"></span>`;
    }
    total += count;
    const label = `${name}: ${countText(count)}`;
    return `
      <button type="button" class="mini" data-month="${m}" aria-label="${esc(label)}">
        <span class="mini-name">${MONTHS_SHORT[m]}</span>
        <span class="mini-grid" aria-hidden="true">${cells}</span>
      </button>`;
  }).join('');

  return header(String(y), total, y > limits.minYear, y < limits.maxYear, 'year')
    + `<div class="year-grid">${months}</div>`;
}

// Gemeinsame Ansicht (A10): Jahr wie oben, aber jedes Kästchen hat eine
// von drei Farben – nur du (deine Farbe), nur die andere Person (ihre
// Farbe) oder ihr beide (Mischfarbe, siehe .day.both in app.css).
// Monate sind hier nicht antippbar (gemeinsam gibt es nur das Jahr).
function sharedView(mine, theirs, partnerName, limits) {
  const y = state.year;
  const today = todayIso();
  const count = { me: 0, partner: 0, both: 0 };
  const months = MONTHS.map((name, m) => {
    let cells = '<span></span>'.repeat(firstWeekday(y, m));
    for (let d = 1; d <= daysInMonth(y, m); d++) {
      const date = iso(y, m, d);
      const me = mine.has(date);
      const partner = theirs.has(date);
      if (me) count.me++;
      if (partner) count.partner++;
      if (me && partner) count.both++;
      const who = me && partner ? 'both' : me ? 'mine' : partner ? 'theirs' : '';
      const cls = cellClass(date, false, today) + (who ? ` ${who}` : '');
      cells += `<span class="${cls}"></span>`;
    }
    return `
      <div class="mini">
        <span class="mini-name">${MONTHS_SHORT[m]}</span>
        <span class="mini-grid" aria-hidden="true">${cells}</span>
      </div>`;
  }).join('');

  // Legende: zugleich die Zählung ("Du 22 · Name 18 · Beide 9")
  const legend = [['mine', 'Du', count.me], ['theirs', partnerName, count.partner], ['both', 'Beide', count.both]]
    .map(([cls, label, n]) => `<span class="legend-item"><span class="legend-dot ${cls}"></span>${esc(label)} ${n}</span>`)
    .join('');

  return `
    <div class="heat-head">
      <div>
        <h2 class="heat-title">${y}</h2>
        <p class="heat-count legend">${legend}</p>
      </div>
      <div class="heat-nav">
        <button type="button" class="icon-button" data-step="-1" ${y > limits.minYear ? '' : 'disabled'}
                aria-label="Vorheriges Jahr">${icon('back')}</button>
        <button type="button" class="icon-button" data-step="1" ${y < limits.maxYear ? '' : 'disabled'}
                aria-label="Nächstes Jahr">${icon('chevron')}</button>
      </div>
    </div>
    <div class="year-grid">${months}</div>`;
}

// Monatsansicht: großer Kalender mit Tageszahlen
function monthView(days, limits) {
  const { year: y, month: m } = state;
  const today = todayIso();
  let count = 0;
  let cells = '<span></span>'.repeat(firstWeekday(y, m));
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    const date = iso(y, m, d);
    const gym = days.has(date);
    if (gym) count++;
    const label = `${d}. ${MONTHS[m]}${gym ? ', Gym-Tag' : ''}${date === today ? ', heute' : ''}`;
    cells += `<span class="${cellClass(date, gym, today)}" role="img" aria-label="${esc(label)}">${d}</span>`;
  }

  const ym = y * 12 + m;
  return header(`${MONTHS[m]} ${y}`, count,
                ym > limits.minYear * 12 + limits.minMonth,
                ym < limits.maxYear * 12 + limits.maxMonth, 'month')
    + `
    <div class="month-grid weekdays-head" aria-hidden="true">
      ${WEEKDAYS_SHORT.map((w) => `<span>${w}</span>`).join('')}
    </div>
    <div class="month-grid">${cells}</div>`;
}

// gym = gefüllt · future = noch nicht passiert (blasser) · today = Rahmen
function cellClass(date, gym, today) {
  return ['day', gym && 'gym', date > today && 'future', date === today && 'today']
    .filter(Boolean).join(' ');
}


// ---------------------------------------------------------------------
// Kraftsteigerung (A13)
// ---------------------------------------------------------------------
// Ein Liniendiagramm: waagerecht die Zeit, senkrecht das Gewicht. Jeder
// Punkt ist ein Trainingstag dieser Übung. Gezeichnet als SVG (Vektor-
// grafik) direkt im Browser – keine Bibliothek nötig.
// Finger aufs Diagramm legen und ziehen → oben stehen Gewicht und Datum
// des nächstgelegenen Punkts (wie in Apples Health-App).

function strengthSection(box, history) {
  if (!history.length) {
    box.innerHTML = `<div class="group">${emptyState('Noch keine Einträge',
      'Sobald du Trainings mit Gewicht einträgst, siehst du hier, wie es steigt.')}</div>`;
    return;
  }

  // Ausgewählte Übung: die zuletzt gewählte, sonst die zuletzt trainierte
  const lastDate = (h) => h.points.at(-1).date;
  let current = history.find((h) => h.exercise.id === state.exerciseId);
  if (!current) {
    current = [...history].sort((a, b) => lastDate(b).localeCompare(lastDate(a)))[0];
    state.exerciseId = current.exercise.id;
  }

  const active = history.filter((h) => !h.exercise.archived);
  const archived = history.filter((h) => h.exercise.archived);
  const option = (h) => `<option value="${esc(h.exercise.id)}" ${h === current ? 'selected' : ''}>${esc(h.exercise.name)}</option>`;

  box.innerHTML = `
    <div class="group">
      <label class="row select-row">
        <span class="row-label">Übung</span>
        <select id="exercise">
          ${active.map(option).join('')}
          ${archived.length ? `<optgroup label="Archiviert">${archived.map(option).join('')}</optgroup>` : ''}
        </select>
        ${icon('chevron')}
      </label>
      <div class="chart" id="chart"></div>
    </div>`;

  box.querySelector('#exercise').addEventListener('change', (e) => {
    state.exerciseId = e.target.value;
    strengthSection(box, history);
  });

  drawChart(box.querySelector('#chart'), current);
}

// "2026-11-04" → "4. Nov. 2026"
function dateText(isoDate, withYear = true) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d}. ${MONTHS_SHORT[m - 1]}.${withYear ? ` ${y}` : ''}`;
}

function signedKg(diff) {
  if (diff === 0) return '± 0 kg';
  return `${diff > 0 ? '+' : '−'}${kg(Math.abs(diff))} kg`;
}

// Saubere Achsen-Werte, z. B. 40 · 50 · 60 statt 43,7 · 51,2 …
function niceTicks(min, max) {
  if (min === max) { min -= 5; max += 5; }
  const raw = (max - min) / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const stepSize = [1, 2, 2.5, 5, 10].map((f) => f * pow).find((s) => s >= raw);
  const lo = Math.max(0, Math.floor(min / stepSize) * stepSize);
  const hi = Math.ceil(max / stepSize) * stepSize;
  const ticks = [];
  for (let v = lo; v <= hi + 1e-9; v += stepSize) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

function drawChart(el, { exercise, points }) {
  const first = points[0];
  const last = points.at(-1);
  const bw = exercise.type === 'bodyweight';

  // Kopf: aktuelles Gewicht groß, darunter die Veränderung seit dem Anfang.
  // Beim Ziehen über das Diagramm zeigt er stattdessen den gewählten Punkt.
  const summary = points.length > 1
    ? `${signedKg(last.weight - first.weight)} seit ${dateText(first.date)}`
    : 'Ab dem zweiten Training siehst du hier einen Verlauf.';

  // Maße: Breite = Breite der Karte, Höhe fest. Rechts Platz für die
  // Achsen-Werte (wie in Apples Health-App), unten für die Daten.
  const W = Math.max(260, el.clientWidth || 320);
  const H = 190;
  const pad = { top: 12, right: 44, bottom: 26, left: 16 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const ticks = niceTicks(Math.min(...points.map((p) => p.weight)), Math.max(...points.map((p) => p.weight)));
  const yMin = ticks[0];
  const yMax = ticks.at(-1);

  // Zeit → x. Tage seit dem ersten Punkt (Date.UTC: keine Sommerzeit-Sprünge)
  const dayNr = (s) => Date.UTC(...s.split('-').map((v, i) => Number(v) - (i === 1 ? 1 : 0))) / 864e5;
  const d0 = dayNr(first.date);
  const span = dayNr(last.date) - d0;
  const x = (p) => pad.left + (span ? ((dayNr(p.date) - d0) / span) * plotW : plotW / 2);
  const y = (v) => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)},${y(p.weight).toFixed(1)}`).join('');
  const area = points.length > 1
    ? `${line}L${x(last).toFixed(1)},${pad.top + plotH}L${x(first).toFixed(1)},${pad.top + plotH}Z` : '';
  // Bei sehr vielen Punkten nur den letzten markieren, sonst wird es unruhig
  const marked = points.length <= 40 ? points : [last];

  el.innerHTML = `
    <div class="chart-head" aria-live="polite">
      <p class="chart-value"><span id="chart-kg">${esc(kg(last.weight))}</span> kg${bw ? ' <span class="chart-unit">zusätzlich</span>' : ''}</p>
      <p class="chart-sub" id="chart-sub">${esc(summary)}</p>
    </div>
    <svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"
         aria-label="Gewichtsverlauf ${esc(exercise.name)}">
      ${ticks.map((t) => `
        <line class="grid" x1="${pad.left}" x2="${pad.left + plotW}" y1="${y(t)}" y2="${y(t)}"/>
        <text class="axis" x="${W - 4}" y="${y(t) + 4}" text-anchor="end">${esc(kg(t))}</text>`).join('')}
      <text class="axis" x="${pad.left}" y="${H - 6}" text-anchor="start">${esc(dateText(first.date, false))}</text>
      ${points.length > 1 ? `<text class="axis" x="${pad.left + plotW}" y="${H - 6}" text-anchor="end">${esc(dateText(last.date, false))}</text>` : ''}
      ${area ? `<path class="area" d="${area}"/>` : ''}
      <path class="line" d="${line}"/>
      <line class="cursor" id="cursor" y1="${pad.top}" y2="${pad.top + plotH}" visibility="hidden"/>
      ${marked.map((p) => `<circle class="dot" cx="${x(p)}" cy="${y(p.weight)}" r="4"/>`).join('')}
      <circle class="dot active" id="active-dot" r="5" visibility="hidden"/>
    </svg>
    <table class="sr-only">
      <caption>Gewichtsverlauf ${esc(exercise.name)}</caption>
      <tr><th>Datum</th><th>Gewicht</th></tr>
      ${points.map((p) => `<tr><td>${esc(dateText(p.date))}</td><td>${esc(kg(p.weight))} kg</td></tr>`).join('')}
    </table>`;

  // ---- Finger/Maus über dem Diagramm: nächsten Punkt zeigen ----
  const svg = el.querySelector('svg');
  const cursor = el.querySelector('#cursor');
  const dot = el.querySelector('#active-dot');
  const kgEl = el.querySelector('#chart-kg');
  const subEl = el.querySelector('#chart-sub');

  const show = (clientX) => {
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const p = points.reduce((best, q) => (Math.abs(x(q) - px) < Math.abs(x(best) - px) ? q : best));
    cursor.setAttribute('x1', x(p));
    cursor.setAttribute('x2', x(p));
    dot.setAttribute('cx', x(p));
    dot.setAttribute('cy', y(p.weight));
    cursor.setAttribute('visibility', 'visible');
    dot.setAttribute('visibility', 'visible');
    kgEl.textContent = kg(p.weight);
    const reps = p.sets && p.reps ? ` · ${p.sets} × ${p.reps}` : p.reps ? ` · ${p.reps} Wdh.` : '';
    subEl.textContent = `${dateText(p.date)}${reps}`;
  };
  const hide = () => {
    cursor.setAttribute('visibility', 'hidden');
    dot.setAttribute('visibility', 'hidden');
    kgEl.textContent = kg(last.weight);
    subEl.textContent = summary;
  };

  svg.addEventListener('pointerdown', (e) => show(e.clientX));
  svg.addEventListener('pointermove', (e) => {
    // Maus: schon beim Drüberfahren; Finger: nur solange er aufliegt
    if (e.pointerType === 'mouse' || e.buttons) show(e.clientX);
  });
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') hide(); });
  svg.addEventListener('pointercancel', hide);
}
