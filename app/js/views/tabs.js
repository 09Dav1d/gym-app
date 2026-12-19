// Grundgerüst der App: Inhalt oben, Tab-Leiste unten (wie bei Apple-Apps).
// Training (Phase 4/5), Plan (Phase 3), Übersicht (Phase 6), Einstellungen.

import { supabase } from '../supabase.js';
import { esc, icon, toast, BOX_COLORS } from '../ui.js';
import { renderPlan } from './plan.js';
import { renderTraining } from './training.js';
import { renderOverview } from './overview.js';
import { renderWidgetSetup } from './widget.js';
import { renderShare } from './share.js';
import * as sharing from '../sharing.js';
import { status, forget } from '../sync.js';
import * as db from '../data.js';

const TABS = [
  { id: 'training',      title: 'Training' },
  { id: 'plan',          title: 'Plan' },
  { id: 'uebersicht',    title: 'Übersicht' },
  { id: 'einstellungen', title: 'Einstellungen' },
];

export function renderTabs(root, user) {
  // Adresse zerlegen, z. B. "#/plan/tag/123" → ["plan", "tag", "123"].
  // Der erste Teil ist der Tab, der Rest die Unterseite darin.
  const [id, ...rest] = location.hash.replace(/^#\/?/, '').split('/').map(safeDecode);
  const active = TABS.find((t) => t.id === id) ?? TABS[0];
  // Unterseite "Einstellungen → Widget" (Phase 7)
  const widgetPage = active.id === 'einstellungen' && rest[0] === 'widget';
  // Unterseite "Einstellungen → Gemeinsame Übersicht" (A10)
  const sharePage = active.id === 'einstellungen' && rest[0] === 'teilen';
  const settingsPage = active.id === 'einstellungen' && !widgetPage && !sharePage;
  const ownPage = OWN_PAGES.includes(active.id) || widgetPage || sharePage;

  root.innerHTML = `
    <main class="page" id="page">
      ${ownPage ? '' : `<h1 class="large-title">${esc(active.title)}</h1>`}
      ${settingsPage ? settingsContent(user) : ''}
    </main>

    <!-- Hinweis, solange Änderungen nur auf dem iPhone liegen -->
    <div class="sync-status" id="sync-status" role="status" hidden></div>

    <nav class="tabbar">
      ${TABS.map((t) => `
        <a href="#/${t.id}" class="tab ${t.id === active.id ? 'active' : ''}"
           ${t.id === active.id ? 'aria-current="page"' : ''}>
          ${icon(t.id)}
          <span>${esc(t.title)}</span>
        </a>`).join('')}
    </nav>
  `;

  // Training und Plan zeichnen ihren Inhalt selbst
  if (active.id === 'plan') renderPlan(root.querySelector('#page'), rest);
  if (active.id === 'training') renderTraining(root.querySelector('#page'), rest);
  if (active.id === 'uebersicht') renderOverview(root.querySelector('#page'));
  if (widgetPage) renderWidgetSetup(root.querySelector('#page'));
  if (sharePage) renderShare(root.querySelector('#page'));

  showSyncStatus(status);
  if (settingsPage) {
    setupProgressSetting(root);
    setupBoxColor(root);
    setupReminder(root);
    showShareState(root);
  }

  const logout = root.querySelector('#logout');
  if (logout) {
    logout.addEventListener('click', async () => {
      // Abmelden löscht die Daten vom iPhone. Liegen noch Änderungen nur
      // hier (kein Empfang), wären sie verloren → vorher fragen.
      if (status.pending > 0) {
        const ok = confirm(`${changesText(status.pending)} noch nicht hochgeladen (kein Empfang).\n\nBeim Abmelden gehen sie verloren. Trotzdem abmelden?`);
        if (!ok) return;
      }
      // Ohne Empfang klappt die normale Abmeldung beim Server nicht –
      // dann wenigstens auf diesem Gerät abmelden.
      const { error } = await supabase.auth.signOut();
      if (error) await supabase.auth.signOut({ scope: 'local' });
      await forget();
      location.hash = '';
    });
  }
}

// Tabs, die ihren Inhalt (inkl. Titel) selbst zeichnen
const OWN_PAGES = ['plan', 'training', 'uebersicht'];

// "2 Änderungen nicht synchronisiert" – nur sichtbar, wenn etwas wartet
function showSyncStatus({ pending, online, syncing }) {
  const el = document.getElementById('sync-status');
  if (!el) return;
  el.hidden = pending === 0;
  el.textContent = !online ? `Offline · ${changesText(pending)} nicht synchronisiert`
    : syncing ? `${changesText(pending)} werden hochgeladen …`
    : `${changesText(pending)} nicht synchronisiert`;
}

function changesText(n) {
  return n === 1 ? '1 Änderung' : `${n} Änderungen`;
}

window.addEventListener('gym:sync', (e) => showSyncStatus(e.detail));

// Vom Server abgelehnte Änderung (sehr selten, z. B. Übung woanders gelöscht)
window.addEventListener('gym:rejected', () => {
  toast('Eine Änderung passte nicht mehr zum Stand auf dem Server und wurde verworfen.');
});

function settingsContent(user) {
  return `
    <p class="section-title">„Zeit zu steigern“ zeigen</p>
    <div class="segmented" id="progress-setting" role="radiogroup" aria-label="Zeit zu steigern zeigen">
      <button type="button" role="radio" data-n="1" aria-checked="false">Beim 1. Mal</button>
      <button type="button" role="radio" data-n="2" aria-checked="false">2× in Folge</button>
    </div>
    <p class="footnote left">Sobald du alle Ziel-Sätze mit der oberen Wiederholungs-Grenze geschafft hast – beim ersten Mal oder erst zweimal hintereinander mit demselben Gewicht.</p>

    <p class="section-title">Farbe der Kästchen</p>
    <div class="group">
      <div class="swatches" id="box-color" role="radiogroup" aria-label="Farbe der Kästchen">
        ${BOX_COLORS.map((c) => `
          <button type="button" class="swatch" role="radio" data-color="${c.id}"
                  style="--swatch: var(--box-${c.id})" aria-label="${esc(c.name)}" aria-checked="false"></button>`).join('')}
      </div>
    </div>
    <p class="footnote left">Gym-Tage in der Übersicht.</p>

    <p class="section-title">Erinnerung</p>
    <div class="group">
      <label class="row switch-row">
        <span class="row-title">Gym-Erinnerung</span>
        <input type="checkbox" class="switch" id="reminder-on" role="switch">
      </label>
      <label class="row" id="reminder-time-row" hidden>
        <span class="row-label">Uhrzeit</span>
        <input type="time" id="reminder-time" value="${DEFAULT_REMINDER}">
      </label>
    </div>
    <p class="footnote left">Mitteilung an deinen Plan-Tagen zur gewählten Uhrzeit – nicht, wenn du an dem Tag schon trainiert hast. Kommt über das Widget (Scriptable), es muss also eingerichtet sein.</p>

    <p class="section-title">Gemeinsame Übersicht</p>
    <div class="group">
      <a class="row row-link" href="#/einstellungen/teilen">
        <span class="row-title">Gym-Tage teilen</span>
        <span class="row-value" id="share-state"></span>${icon('chevron')}
      </a>
    </div>
    <p class="footnote left">Eure Gym-Tage zusammen in einer Jahresansicht, in zwei Farben.</p>

    <p class="section-title">Widget</p>
    <div class="group">
      <a class="row row-link" href="#/einstellungen/widget"><span class="row-title">Widget einrichten</span>${icon('chevron')}</a>
    </div>

    <p class="section-title">Konto</p>
    <div class="group">
      <div class="row">
        <span class="row-label">Angemeldet als</span>
        <span class="row-value">${esc(user.email)}</span>
      </div>
    </div>

    <div class="group">
      <button class="row row-button destructive" id="logout" type="button">Abmelden</button>
    </div>

    <p class="footnote">Gym · Version 0.8.0 (Gemeinsame Übersicht)</p>`;
}

// Umschalter "Zeit zu steigern zeigen": 1× oder 2× in Folge (Phase 5).
// Der Wert liegt auf dem iPhone und wird mit Supabase abgeglichen.
async function setupProgressSetting(root) {
  const box = root.querySelector('#progress-setting');
  const mark = (n) => {
    for (const b of box.children) {
      const on = Number(b.dataset.n) === n;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-checked', String(on));
    }
  };
  mark((await db.getSettings()).progress_confirmations);
  box.addEventListener('click', async (e) => {
    const n = Number(e.target.closest('button')?.dataset.n);
    if (!n) return;
    mark(n);
    try {
      await db.setProgressConfirmations(n);
    } catch (err) {
      toast('Speichern hat nicht geklappt.');
      mark((await db.getSettings()).progress_confirmations);
    }
  });
}

// Farbe der Kästchen (A14): Kreis antippen → sofort übernehmen und speichern.
// Gespeichert wird der Name ('blue' …); die Farbwerte stehen in app.css.
async function setupBoxColor(root) {
  const box = root.querySelector('#box-color');
  const mark = (color) => {
    document.documentElement.dataset.box = color;
    for (const b of box.children) b.setAttribute('aria-checked', String(b.dataset.color === color));
  };
  mark((await db.getSettings()).box_color);
  box.addEventListener('click', async (e) => {
    const color = e.target.closest('button')?.dataset.color;
    if (!color) return;
    mark(color);
    try {
      await db.setBoxColor(color);
    } catch (err) {
      toast('Speichern hat nicht geklappt.');
      mark((await db.getSettings()).box_color);
    }
  });
}

// Gym-Erinnerung (A8, Phase 8): Schalter + Uhrzeit.
// Gespeichert wird nur die Uhrzeit (settings.reminder_time); leer = aus.
// Beim Einschalten steht erst DEFAULT_REMINDER da – änderbar über das Feld.
const DEFAULT_REMINDER = '17:00';

async function setupReminder(root) {
  const toggle = root.querySelector('#reminder-on');
  const timeRow = root.querySelector('#reminder-time-row');
  const input = root.querySelector('#reminder-time');

  const show = (time) => {                         // time = "17:30" oder null
    toggle.checked = Boolean(time);
    timeRow.hidden = !time;
    if (time) input.value = time;
  };
  // Aus der Datenbank kommt "17:30:00" → nur Stunden und Minuten zeigen
  const current = async () => (await db.getSettings()).reminder_time?.slice(0, 5) ?? null;
  const saveTime = async (time) => {
    show(time);
    try {
      await db.setReminderTime(time);
    } catch (err) {
      toast('Speichern hat nicht geklappt.');
      show(await current());
    }
  };

  show(await current());
  toggle.addEventListener('change', () => saveTime(toggle.checked ? input.value || DEFAULT_REMINDER : null));
  // "change" kommt auf dem iPhone, sobald das Uhrzeit-Rad geschlossen wird.
  // Leeres Feld (z. B. gelöscht) → vorige Uhrzeit behalten.
  input.addEventListener('change', async () => {
    if (input.value) saveTime(input.value);
    else show(await current());
  });
}

// Zeile "Gym-Tage teilen": rechts der Stand (Aus · Wartet · Aktiv).
// Erst der gemerkte Stand (sofort, offline), dann der frische vom Server.
async function showShareState(root) {
  const el = root.querySelector('#share-state');
  const { partner_name } = await db.getSettings();
  const text = (s) => (!s ? 'Aus' : s.mutual ? (partner_name ? `Mit ${partner_name}` : 'Aktiv') : 'Wartet');
  el.textContent = text(await sharing.cachedStatus());
  if (navigator.onLine) {
    const { status } = await sharing.refreshStatus();
    if (el.isConnected) el.textContent = text(status);
  }
}

// Kaputte Adressen (z. B. "%E0") sollen die App nicht abstürzen lassen
function safeDecode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return '';
  }
}
