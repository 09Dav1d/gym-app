// Grundgerüst der App: Inhalt oben, Tab-Leiste unten (wie bei Apple-Apps).
// Fertig: Training (Phase 4/5), Plan (Phase 3) und Einstellungen. Übersicht
// ist noch ein Platzhalter (siehe docs/03-PLAN.md).

import { supabase } from '../supabase.js';
import { esc, icon, toast } from '../ui.js';
import { renderPlan } from './plan.js';
import { renderTraining } from './training.js';
import { status, forget } from '../sync.js';
import * as db from '../data.js';

const TABS = [
  { id: 'training',      title: 'Training',      phase: 'Phase 4: Training eintragen' },
  { id: 'plan',          title: 'Plan',          phase: 'Phase 3: Trainingsplan & Übungen' },
  { id: 'uebersicht',    title: 'Übersicht',     phase: 'Phase 6: Monats- und Jahresansicht' },
  { id: 'einstellungen', title: 'Einstellungen', phase: null },
];

export function renderTabs(root, user) {
  // Adresse zerlegen, z. B. "#/plan/tag/123" → ["plan", "tag", "123"].
  // Der erste Teil ist der Tab, der Rest die Unterseite darin.
  const [id, ...rest] = location.hash.replace(/^#\/?/, '').split('/').map(safeDecode);
  const active = TABS.find((t) => t.id === id) ?? TABS[0];

  root.innerHTML = `
    <main class="page" id="page">
      ${OWN_PAGES.includes(active.id) ? '' : `<h1 class="large-title">${esc(active.title)}</h1>`}
      ${active.id === 'einstellungen' ? settingsContent(user)
        : OWN_PAGES.includes(active.id) ? '' : placeholder(active)}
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

  showSyncStatus(status);
  if (active.id === 'einstellungen') setupProgressSetting(root);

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
const OWN_PAGES = ['plan', 'training'];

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

function placeholder(tab) {
  return `
    <div class="empty">
      ${icon(tab.id)}
      <p>Kommt bald</p>
      <p class="hint">${esc(tab.phase)}</p>
    </div>`;
}

function settingsContent(user) {
  return `
    <p class="section-title">„Zeit zu steigern“ zeigen</p>
    <div class="segmented" id="progress-setting" role="radiogroup" aria-label="Zeit zu steigern zeigen">
      <button type="button" role="radio" data-n="1" aria-checked="false">Beim 1. Mal</button>
      <button type="button" role="radio" data-n="2" aria-checked="false">2× in Folge</button>
    </div>
    <p class="footnote left">Sobald du alle Ziel-Sätze mit der oberen Wiederholungs-Grenze geschafft hast – beim ersten Mal oder erst zweimal hintereinander mit demselben Gewicht.</p>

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

    <p class="footnote">Gym · Version 0.4.1 (Phase 5)</p>`;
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

// Kaputte Adressen (z. B. "%E0") sollen die App nicht abstürzen lassen
function safeDecode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return '';
  }
}
