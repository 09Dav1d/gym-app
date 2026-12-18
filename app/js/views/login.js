// Login-Seite. Bewusst OHNE "Registrieren" – Konten werden nur im
// Supabase-Dashboard angelegt (geschlossener Nutzerkreis).

import { supabase } from '../supabase.js';
import { icon } from '../ui.js';

export function renderLogin(root) {
  root.innerHTML = `
    <main class="login">
      <div class="login-logo">${icon('training')}</div>
      <h1 class="large-title">Gym</h1>
      <p class="login-sub">Melde dich mit deinem Konto an.</p>

      <form class="group" id="login-form" novalidate>
        <label class="row">
          <span class="row-label">E-Mail</span>
          <input name="email" type="email" autocomplete="username" inputmode="email"
                 autocapitalize="off" spellcheck="false" placeholder="name@beispiel.de" required>
        </label>
        <label class="row">
          <span class="row-label">Passwort</span>
          <input name="password" type="password" autocomplete="current-password" placeholder="Passwort" required>
        </label>
      </form>

      <p class="error" id="login-error" role="alert" hidden></p>
      <button class="btn-primary" type="submit" form="login-form">Anmelden</button>
    </main>
  `;

  const form = root.querySelector('#login-form');
  const errorBox = root.querySelector('#login-error');
  const button = root.querySelector('.btn-primary');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();                      // Seite nicht neu laden
    errorBox.hidden = true;

    const email = form.email.value.trim();
    const password = form.password.value;
    if (!email || !password) {
      showError('Bitte E-Mail und Passwort eingeben.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Anmelden …';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    // Bei Erfolg wechselt app.js automatisch zur App (onAuthStateChange).
    if (error) {
      button.disabled = false;
      button.textContent = 'Anmelden';
      showError(translate(error));
    }
  });

  function showError(text) {
    errorBox.textContent = text;
    errorBox.hidden = false;
  }
}

// Fehlermeldungen von Supabase auf Deutsch übersetzen
function translate(error) {
  if (!navigator.onLine) return 'Keine Internetverbindung. Für die Anmeldung brauchst du Internet.';
  if (error.code === 'invalid_credentials') return 'E-Mail oder Passwort ist falsch.';
  if (error.status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
  return 'Anmeldung fehlgeschlagen. Bitte später erneut versuchen.';
}
