// Die Verbindung zur Datenbank – einmal erstellen, überall importieren.
//
// Die Bibliothek supabase-js laden wir als fertiges Modul vom CDN jsDelivr.
// Die Version ist fest eingetragen (2.120.1), damit sich nichts unbemerkt
// ändert. Der Service Worker speichert sie, damit sie auch offline da ist.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,     // angemeldet bleiben (im Speicher des iPhones)
    autoRefreshToken: true,   // Login automatisch verlängern
  },
});
