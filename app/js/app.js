// Einstiegspunkt der App.
//
// Ablauf:
//  1. Service Worker anmelden (Offline-Fähigkeit).
//  2. Supabase meldet, ob jemand angemeldet ist.
//     → nicht angemeldet: Login-Seite
//     → angemeldet: App mit Tab-Leiste
//  3. Navigation über den "Hash" in der Adresse (#/plan, #/training …).
//     Vorteil: funktioniert auf GitHub Pages ohne Server-Einstellungen.

import { supabase } from './supabase.js';
import { renderLogin } from './views/login.js';
import { renderTabs } from './views/tabs.js';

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

function render() {
  if (currentUser) {
    renderTabs(root, currentUser);
  } else {
    renderLogin(root);
  }
}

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
