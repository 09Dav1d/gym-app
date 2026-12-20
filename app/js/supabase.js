// Die Verbindung zur Datenbank – einmal erstellen, überall importieren.
//
// Die Bibliothek supabase-js liegt als Datei in unserem eigenen Repo
// (app/vendor/supabase-js-2.120.1.js), NICHT mehr auf einem fremden Server.
// Grund (Sicherheits-Review 20.12.2026, F-CDN): Würde ein fremder Server
// gehackt, liefe dessen Code mit deinem Login in der App.
//
// Die Datei ist die offizielle "UMD"-Fassung aus dem npm-Paket
// @supabase/supabase-js@2.120.1 (Prüfsumme mit npm verglichen).
// index.html lädt sie vor app.js mit einem normalen <script>-Tag;
// sie legt dabei die globale Variable "supabase" an (window.supabase).
//
// Update auf eine neue Version: neue Datei aus dem npm-Paket
// (dist/umd/supabase.js) nach app/vendor/ legen, Dateinamen in index.html
// und sw.js (APP_SHELL) anpassen, VERSION in sw.js erhöhen.

import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const { createClient } = window.supabase;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,     // angemeldet bleiben (im Speicher des iPhones)
    autoRefreshToken: true,   // Login automatisch verlängern
  },
});
