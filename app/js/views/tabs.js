// Grundgerüst der App: Inhalt oben, Tab-Leiste unten (wie bei Apple-Apps).
// Die Inhalte der Tabs sind noch Platzhalter – sie kommen in den
// nächsten Phasen (siehe docs/03-PLAN.md).

import { supabase } from '../supabase.js';
import { esc, icon } from '../ui.js';

const TABS = [
  { id: 'training',      title: 'Training',      phase: 'Phase 4: Training eintragen' },
  { id: 'plan',          title: 'Plan',          phase: 'Phase 3: Trainingsplan & Übungen' },
  { id: 'uebersicht',    title: 'Übersicht',     phase: 'Phase 6: Monats- und Jahresansicht' },
  { id: 'einstellungen', title: 'Einstellungen', phase: null },
];

export function renderTabs(root, user) {
  // Aktiven Tab aus der Adresse lesen, z. B. "#/plan" → "plan"
  const id = location.hash.replace('#/', '');
  const active = TABS.find((t) => t.id === id) ?? TABS[0];

  root.innerHTML = `
    <main class="page">
      <h1 class="large-title">${esc(active.title)}</h1>
      ${active.id === 'einstellungen' ? settingsContent(user) : placeholder(active)}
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

    <p class="footnote">Gym · Version 0.1.1 (Phase 2)</p>`;
}
