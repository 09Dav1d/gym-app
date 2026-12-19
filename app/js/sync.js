// Abgleich zwischen dem lokalen Speicher (store.js) und Supabase.
//
// Ablauf eines Abgleichs ("sync"):
//   1. HOCHLADEN: Die Warteschlange (outbox) der Reihe nach an Supabase
//      schicken. Jeder erfolgreich hochgeladene Eintrag wird gelöscht.
//      Kein Empfang → abbrechen, der Rest bleibt für später liegen.
//   2. HERUNTERLADEN: Ist die Warteschlange leer, den kompletten Stand vom
//      Server holen und die lokale Kopie damit ersetzen. So kommen auch
//      Änderungen von anderen Geräten (z. B. Safari am PC) aufs iPhone.
//
// Wann wird abgeglichen? Beim Start, nach jeder Änderung, wenn das iPhone
// wieder Empfang hat ("online") und wenn die App wieder geöffnet wird.
//
// "Letzte Änderung gewinnt" (Entscheidung 18.12.): Jede Änderung trägt die
// Uhrzeit, zu der du sie gemacht hast (changed_at). Beim Hochladen wird eine
// Zeile nur geändert, wenn die Zeile in der Datenbank ÄLTER ist. Siehe
// Migration 5 (supabase/migrations/20261218230000_offline_und_erhoehen.sql).

import { supabase } from './supabase.js';
import * as store from './store.js';

// Spalten, die die App von jeder Tabelle braucht (lokal genauso gespeichert)
export const COLUMNS = {
  exercises: ['id', 'name', 'type', 'current_weight_kg', 'rep_min', 'rep_max', 'target_sets',
              'increment_kg', 'archived', 'increase_next', 'hint_dismissed_entry_id',
              'created_at', 'changed_at'],
  plan_days: ['id', 'name', 'weekdays', 'position', 'created_at', 'changed_at'],
  plan_day_exercises: ['plan_day_id', 'exercise_id', 'position', 'changed_at'],
  workouts: ['id', 'date', 'plan_day_id', 'notes', 'created_at', 'changed_at'],
  workout_entries: ['id', 'workout_id', 'exercise_id', 'weight_kg', 'sets', 'reps',
                    'duration_min', 'distance_km', 'created_at', 'changed_at'],
  // Nur die Einstellungen, die die App schon benutzt (Phase 5, 6, 8 + A10)
  settings: ['user_id', 'progress_confirmations', 'view_mode', 'box_color', 'reminder_time',
             'partner_color', 'partner_name', 'changed_at'],
};

// Bei Konflikten (Zeile gibt es schon) erkennt Supabase die Zeile hieran
const CONFLICT_KEY = {
  exercises: 'id', plan_days: 'id', workouts: 'id', workout_entries: 'id',
  plan_day_exercises: 'plan_day_id,exercise_id', settings: 'user_id',
};

// Zeile in eine feste Form bringen: immer dieselben Spalten in derselben
// Reihenfolge, Zeitangaben einheitlich ("…Z"). Dann sehen lokale und
// heruntergeladene Zeilen gleich aus, wenn sie inhaltlich gleich sind.
export function normalize(table, row) {
  const out = {};
  for (const col of COLUMNS[table]) {
    let v = row[col] ?? null;
    if (v && (col === 'created_at' || col === 'changed_at')) v = new Date(v).toISOString();
    out[col] = v;
  }
  return out;
}


// ---------------------------------------------------------------------
// Status für die Anzeige "nicht synchronisiert"
// ---------------------------------------------------------------------

export const status = { pending: 0, online: navigator.onLine, syncing: false };

async function publish() {
  status.pending = await store.outboxCount();
  status.online = navigator.onLine;
  window.dispatchEvent(new CustomEvent('gym:sync', { detail: { ...status } }));
}


// ---------------------------------------------------------------------
// 1. Hochladen
// ---------------------------------------------------------------------

// Eine Warteschlangen-Operation an Supabase schicken.
//   insert: neue Zeile. "upsert … ignoreDuplicates" = gibt es die Zeile
//           schon (z. B. weil ein früherer Versuch doch angekommen ist),
//           passiert einfach nichts – nichts wird doppelt angelegt.
//   update: nur die geänderten Felder; nur wenn die Zeile in der Datenbank
//           älter ist als diese Änderung (letzte Änderung gewinnt).
//   delete: Zeile(n) löschen, die zu "match" passen.
function send(op) {
  const q = supabase.from(op.table);
  if (op.kind === 'insert') {
    return q.upsert(op.row, { onConflict: CONFLICT_KEY[op.table], ignoreDuplicates: true });
  }
  if (op.kind === 'update') {
    return q.update({ ...op.fields, changed_at: op.at }).match(op.match).lt('changed_at', op.at);
  }
  return q.delete().match(op.match);
}

// Vorübergehender Fehler (später nochmal versuchen) oder endgültiger?
//   status 0   = gar keine Antwort (kein Empfang)
//   401        = Anmeldung abgelaufen; supabase-js erneuert sie, sobald
//                wieder Empfang da ist
//   408/429/5xx = Server gerade nicht erreichbar / überlastet
function isTemporary(status) {
  return !navigator.onLine || status === 0 || status === 401 || status === 408 ||
         status === 429 || status >= 500;
}

// Gibt true zurück, wenn die Warteschlange danach leer ist.
async function pushAll() {
  const ops = await store.outboxAll();
  for (const op of ops) {
    let result;
    try {
      result = await send(op);
    } catch {
      return false;                              // Netzwerkfehler → später
    }
    if (result.error) {
      if (isTemporary(result.status)) return false;
      // Endgültig abgelehnt (z. B. Übung wurde inzwischen woanders gelöscht).
      // Eintrag verwerfen, sonst blockiert er die Warteschlange für immer.
      // Der anschließende Download stellt den richtigen Stand wieder her.
      console.warn('Änderung abgelehnt, wird verworfen:', op, result.error);
      window.dispatchEvent(new CustomEvent('gym:rejected'));
    }
    await store.outboxDelete(op.seq);
    await publish();
  }
  return true;
}


// ---------------------------------------------------------------------
// 2. Herunterladen
// ---------------------------------------------------------------------

// Supabase liefert höchstens 1000 Zeilen pro Anfrage. Deshalb seitenweise
// holen (range = von/bis), bis eine Seite weniger als 1000 Zeilen hat.
async function fetchTable(table) {
  const PAGE = 1000;
  const rows = [];
  // Feste Reihenfolge (nach Schlüssel), damit sich die Seiten nicht überlappen
  const keys = CONFLICT_KEY[table].split(',');
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select(COLUMNS[table].join(','));
    for (const key of keys) query = query.order(key);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows.map((r) => normalize(table, r));
  }
}

// Zum Vergleichen: alle Tabellen als ein Text, Zeilen nach Schlüssel sortiert
function fingerprint(data) {
  return JSON.stringify(Object.keys(store.TABLES).map((t) =>
    data[t].map((r) => JSON.stringify(normalize(t, r))).sort()));
}

async function pullAll() {
  const tables = Object.keys(store.TABLES);
  const fetched = await Promise.all(tables.map(fetchTable));
  const data = Object.fromEntries(tables.map((t, i) => [t, fetched[i]]));

  const local = await store.getAllMany(tables);
  const changed = fingerprint(data) !== fingerprint(local);
  if (changed && !(await store.replaceAll(data))) return;   // neue Änderung wartet

  await store.setMeta('lastSync', new Date().toISOString());
  // Seiten, die gerade Listen zeigen, neu zeichnen lassen
  if (changed) window.dispatchEvent(new CustomEvent('gym:data'));
}


// ---------------------------------------------------------------------
// Steuerung
// ---------------------------------------------------------------------

let running = null;
let again = false;

// Abgleich starten. Läuft schon einer, wird danach genau noch einer
// angehängt (statt mehrere gleichzeitig laufen zu lassen).
export function sync() {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    status.syncing = true;
    publish();
    try {
      do {
        again = false;
        if (await pushAll()) await pullAll();
      } while (again);
    } catch (err) {
      console.warn('Abgleich fehlgeschlagen (wird später wiederholt):', err);
    } finally {
      status.syncing = false;
      running = null;
      await publish();
    }
  })();
  return running;
}

// Nach einer Änderung kurz warten (mehrere schnelle Änderungen, z. B. beim
// Sortieren, landen so in einem Abgleich), dann abgleichen.
let timer = null;
export function scheduleSync() {
  publish();
  clearTimeout(timer);
  timer = setTimeout(sync, 400);
}

window.addEventListener('online', () => sync());
window.addEventListener('offline', () => publish());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sync();
});

// Vor dem Anzeigen der App: Gehören die lokalen Daten zu diesem Konto?
// Gibt true zurück, wenn Daten da sind (sonst braucht der allererste
// Start eine Verbindung).
export async function prepare(userId) {
  if ((await store.getMeta('userId')) !== userId) {
    await store.clearAll();
    await store.setMeta('userId', userId);
  }
  if (await store.getMeta('lastSync')) {
    sync();                       // im Hintergrund, App zeigt sofort lokale Daten
    return true;
  }
  await sync();                   // erster Start: auf die Daten warten
  return !!(await store.getMeta('lastSync'));
}

// Beim Abmelden: alle Daten vom Gerät löschen
export async function forget() {
  await store.clearAll();
  await publish();
}
