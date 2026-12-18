// Grundgerüst der App: Inhalt oben, Tab-Leiste unten (wie bei Apple-Apps).
// Fertig: Plan (Phase 3) und Einstellungen. Training und Übersicht sind
// noch Platzhalter (siehe docs/03-PLAN.md).

import { supabase } from '../supabase.js';
import { esc, icon } from '../ui.js';
import { renderPlan } from './plan.js';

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
      ${active.id === 'plan' ? '' : `<h1 class="large-title">${esc(active.title)}</h1>`}
      ${active.id === 'einstellungen' ? settingsContent(user)
        : active.id === 'plan' ? '' : placeholder(active)}
    </main>

    <nav class="tabbar">
      ${TABS.map((t) => `
        <a href="#/${t.id}" class="tab ${t.id === active.id ? 'active' : ''}"
           ${t.id === active.id ? 'aria-current="page"' : ''}>
          ${icon(t.id)}
          <span>${esc(t.title)}</span>
        </a>`).join('')}
    </nav>
  `;

  // Der Plan-Tab zeichnet seinen Inhalt selbst (lädt Daten aus Supabase)
  if (active.id === 'plan') renderPlan(root.querySelector('#page'), rest);

  const logout = root.querySelector('#logout');
  if (logout) {
    logout.addEventListener('click', async () => {
      await supabase.auth.signOut();
      location.hash = '';
    });
  }
}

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

    <!-- Vorübergehend: Testseite zur Fehlersuche "Unschärfe oben".
         Wird gelöscht, sobald die Ursache gefunden ist. -->
    <p class="section-title">Fehlersuche</p>
    <div class="group">
      <a class="row row-button" href="test-oben.html">Test: Unschärfe oben</a>
    </div>

    <p class="footnote">Gym · Version 0.2.4 (Phase 3)</p>`;
}

// Kaputte Adressen (z. B. "%E0") sollen die App nicht abstürzen lassen
function safeDecode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return '';
  }
}
