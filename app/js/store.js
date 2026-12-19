// Lokaler Speicher auf dem iPhone (IndexedDB).
//
// Warum? Die App soll auch ohne Empfang funktionieren (Entscheidung 18.12.):
// Plan ansehen und ändern, Trainings eintragen. Deshalb liegt eine Kopie
// aller eigenen Daten auf dem Gerät. Die App liest und schreibt NUR hier;
// sync.js gleicht diese Kopie im Hintergrund mit Supabase ab.
//
// IndexedDB ist eine kleine Datenbank im Browser. Sie besteht aus
// "Object Stores" (ähnlich wie Tabellen). Wir haben:
//   • je einen Store pro Supabase-Tabelle (gleiche Namen, gleiche Spalten)
//   • outbox: die Warteschlange – jede Änderung, die noch hochgeladen
//     werden muss, in der Reihenfolge, in der sie gemacht wurde
//   • meta:   Kleinkram, z. B. welches Konto die Daten gehören und wann
//             zuletzt abgeglichen wurde
//
// Wichtig: Eine Änderung schreibt die neuen Daten UND den Eintrag in der
// Warteschlange in EINER Transaktion. Entweder klappt beides oder nichts –
// so geht nie eine Änderung verloren oder wird doppelt hochgeladen.

const DB_NAME = 'gym';
// Version 2 (Phase 5): neuer Store "settings" für die Einstellungen
const DB_VERSION = 2;

// Store-Name → Schlüssel (wie der Primärschlüssel in der Datenbank)
export const TABLES = {
  exercises: 'id',
  plan_days: 'id',
  plan_day_exercises: ['plan_day_id', 'exercise_id'],   // zusammengesetzter Schlüssel
  workouts: 'id',
  workout_entries: 'id',
  settings: 'user_id',                                   // genau eine Zeile pro Person
};

let dbPromise = null;

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    // Läuft beim allerersten Öffnen und wenn DB_VERSION steigt. Es werden
    // nur Stores angelegt, die es noch nicht gibt – vorhandene Daten (auch
    // eine wartende Warteschlange) bleiben beim Update erhalten.
    req.onupgradeneeded = () => {
      const db = req.result;
      const has = (name) => db.objectStoreNames.contains(name);
      for (const [name, keyPath] of Object.entries(TABLES)) {
        if (!has(name)) db.createObjectStore(name, { keyPath });
      }
      if (!has('outbox')) db.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
      if (!has('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => {
      const db = req.result;
      // Will eine neuere App-Version (anderer Tab) die Datenbank umbauen,
      // geben wir sie frei, statt das Update zu blockieren. Der nächste
      // Zugriff öffnet die Datenbank dann neu (statt die geschlossene
      // Verbindung weiterzubenutzen).
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

// Eine Transaktion ausführen. fn bekommt die Transaktion und muss alle
// Anfragen SOFORT stellen (nicht nach einem await – sonst schließt
// IndexedDB die Transaktion vorher). Das Ergebnis von fn kommt zurück,
// sobald die Transaktion vollständig gespeichert ist.
async function run(stores, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const out = {};
    fn(t, out);
    t.oncomplete = () => resolve(out.value);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error('Transaktion abgebrochen'));
  });
}

// Alle Zeilen eines Stores
export function getAll(store) {
  return run([store], 'readonly', (t, out) => {
    t.objectStore(store).getAll().onsuccess = (e) => { out.value = e.target.result; };
  });
}

// Mehrere Stores auf einmal lesen: { exercises: [...], plan_days: [...] }
export function getAllMany(stores) {
  return run(stores, 'readonly', (t, out) => {
    out.value = {};
    for (const s of stores) {
      t.objectStore(s).getAll().onsuccess = (e) => { out.value[s] = e.target.result; };
    }
  });
}

// Änderungen + Warteschlangen-Einträge gemeinsam speichern.
//   changes: [{ store, put: zeile }] oder [{ store, delete: schlüssel }]
//   ops:     Einträge für die Warteschlange (siehe sync.js)
export function commit(changes, ops = []) {
  const stores = [...new Set([...changes.map((c) => c.store), 'outbox'])];
  return run(stores, 'readwrite', (t) => {
    for (const c of changes) {
      const s = t.objectStore(c.store);
      if ('put' in c) s.put(c.put);
      else s.delete(c.delete);
    }
    const outbox = t.objectStore('outbox');
    for (const op of ops) outbox.add(op);
  });
}

// ---------- Warteschlange ----------

export function outboxAll() {
  return getAll('outbox');      // nach seq sortiert = Reihenfolge der Änderungen
}

export function outboxCount() {
  return run(['outbox'], 'readonly', (t, out) => {
    t.objectStore('outbox').count().onsuccess = (e) => { out.value = e.target.result; };
  });
}

export function outboxDelete(seq) {
  return run(['outbox'], 'readwrite', (t) => t.objectStore('outbox').delete(seq));
}

// Alle Tabellen durch den Stand vom Server ersetzen – aber nur, wenn die
// Warteschlange leer ist. Sonst würden wir eine Änderung überschreiben, die
// gerade eben gemacht und noch nicht hochgeladen wurde.
// Gibt true zurück, wenn ersetzt wurde.
export function replaceAll(data) {
  const stores = [...Object.keys(TABLES), 'outbox'];
  return run(stores, 'readwrite', (t, out) => {
    out.value = false;
    t.objectStore('outbox').count().onsuccess = (e) => {
      if (e.target.result > 0) return;           // neue Änderung wartet → nichts tun
      for (const name of Object.keys(TABLES)) {
        const s = t.objectStore(name);
        s.clear();
        for (const row of data[name]) s.put(row);
      }
      out.value = true;
    };
  });
}

// ---------- meta ----------

export function getMeta(key) {
  return run(['meta'], 'readonly', (t, out) => {
    t.objectStore('meta').get(key).onsuccess = (e) => { out.value = e.target.result; };
  });
}

export function setMeta(key, value) {
  return run(['meta'], 'readwrite', (t) => t.objectStore('meta').put(value, key));
}

// Alles löschen (Abmelden oder anderes Konto)
export function clearAll() {
  const stores = [...Object.keys(TABLES), 'outbox', 'meta'];
  return run(stores, 'readwrite', (t) => {
    for (const s of stores) t.objectStore(s).clear();
  });
}
