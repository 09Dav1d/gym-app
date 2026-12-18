// Einstiegspunkt der App.
//
// Ablauf:
//  1. Service Worker anmelden (Offline-Fähigkeit).
//  2. Supabase meldet, ob jemand angemeldet ist.
//     → nicht angemeldet: Login-Seite
//     → angemeldet: lokale Daten vorbereiten (sync.js), dann App mit Tab-Leiste
//  3. Navigation über den "Hash" in der Adresse (#/plan, #/training …).
//     Vorteil: funktioniert auf GitHub Pages ohne Server-Einstellungen.

import { supabase } from './supabase.js';
import { renderLogin } from './views/login.js';
import { renderTabs } from './views/tabs.js';
import { prepare } from './sync.js';

const root = document.getElementById('app');

if ('serviceWorker' in navigator) {
  // Gab es beim Start schon einen Service Worker? Dann ist ein späterer
  // Wechsel ein Update → Seite einmal neu laden, damit die neue Version
  // sofort sichtbar ist (statt erst beim übernächsten Öffnen).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) {
      reloading = true;
      location.reload();
    }
  });

  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((err) =>
    console.warn('Service Worker konnte nicht registriert werden:', err)
  );
}

let currentUser = null;
let started = false;

// Lokale Daten für ein Konto vorbereiten – einmal pro Konto. Das Versprechen
// (Promise) wird gemerkt, damit mehrere schnelle render()-Aufrufe nicht
// mehrfach vorbereiten.
let prepared = { userId: null, promise: null };

async function render() {
  if (!currentUser) {
    prepared = { userId: null, promise: null };
    renderLogin(root);
    return;
  }

  const userId = currentUser.id;
  if (prepared.userId !== userId) {
    prepared = { userId, promise: prepare(userId) };
    root.innerHTML = '<div class="splash" aria-label="Lädt"></div>';
  }
  const ok = await prepared.promise;
  if (currentUser?.id !== userId) return;          // inzwischen abgemeldet

  if (!ok) {
    // Allererster Start ohne Empfang: Es gibt noch keine Daten auf dem Gerät
    prepared = { userId: null, promise: null };
    root.innerHTML = `
      <main class="page">
        <div class="empty">
          <p>Keine Verbindung</p>
          <p class="hint">Beim ersten Start braucht die App einmal Internet, um deine Daten zu laden. Danach geht alles auch offline.</p>
        </div>
        <button class="btn-primary" id="retry" type="button">Erneut versuchen</button>
      </main>`;
    root.querySelector('#retry').addEventListener('click', render);
    return;
  }
  renderTabs(root, currentUser);
}

// Neue Daten vom Server (z. B. am PC geändert): Listen-Seiten neu zeichnen.
// Formulare NICHT – sonst wären gerade getippte Eingaben weg.
const LIST_PAGES = ['', 'training', 'plan', 'plan/uebungen', 'uebersicht', 'einstellungen'];
window.addEventListener('gym:data', () => {
  const route = location.hash.replace(/^#\/?/, '');
  if (currentUser && prepared.userId === currentUser.id && LIST_PAGES.includes(route) &&
      !document.querySelector('.drag-handle')) {    // nicht im Bearbeiten-Modus
    render();
  }
});

// Wird beim Start einmal aufgerufen (aktueller Stand) und danach bei jedem
// Anmelden/Abmelden. Laut Supabase-Doku sollen in diesem Callback keine
// weiteren Supabase-Aufrufe direkt passieren – deshalb setTimeout.
supabase.auth.onAuthStateChange((_event, session) => {
  const user = session?.user ?? null;
  const changed = user?.id !== currentUser?.id;
  if (!started || changed) {
    started = true;
    currentUser = user;
    setTimeout(render, 0);
  }
});

window.addEventListener('hashchange', () => {
  if (currentUser) render();
});
