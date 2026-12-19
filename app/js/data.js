// Datenzugriff für Plan, Übungen und Trainings.
//
// Seit Phase 4 "offline-first": Alle Funktionen lesen und schreiben NUR
// den lokalen Speicher auf dem iPhone (store.js). Jede Änderung legt
// zusätzlich einen Eintrag in die Warteschlange; sync.js lädt sie hoch,
// sobald Empfang da ist. Deshalb funktioniert alles auch ohne Internet.
//
// Die Seiten (views/…) rufen nur diese Funktionen auf und wissen nichts
// über IndexedDB oder Supabase.
//
// Sicherheit: Wir schicken nie eine user_id mit. Die Datenbank setzt sie
// selbst (default auth.uid()), und RLS sorgt dafür, dass jede Person nur
// ihre eigenen Zeilen hochladen, sehen und ändern kann.

import * as store from './store.js';
import { scheduleSync, normalize } from './sync.js';
import { progressHint } from './progress.js';

// Deutsch sortieren ("Übung" bei U, nicht hinter Z)
const byName = (a, b) => a.name.localeCompare(b.name, 'de');

// Neue IDs entstehen schon auf dem iPhone (UUID = weltweit eindeutige
// Zufalls-ID). So hat ein offline angelegtes Training sofort seine
// endgültige ID, und beim Hochladen entsteht nichts doppelt.
const newId = () => crypto.randomUUID();

// Zeitstempel für changed_at. Jeder Aufruf liefert eine etwas spätere Zeit
// als der vorige – auch wenn zwei Änderungen in derselben Millisekunde
// passieren. Sonst könnte "letzte Änderung gewinnt" sie nicht ordnen.
let lastStamp = 0;
function stamp() {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return new Date(lastStamp).toISOString();
}

// Fehler im gleichen Format wie Postgres (code), damit errorText() in ui.js
// sie übersetzen kann.
function dbError(code) {
  return Object.assign(new Error(code), { code });
}


// ---------------------------------------------------------------------
// Bausteine für Änderungen
// ---------------------------------------------------------------------
// Jede Funktion liefert { changes, ops }: was lokal gespeichert wird und
// was in die Warteschlange kommt. save() speichert alles gemeinsam.

function insert(table, fields) {
  const t = stamp();
  const row = normalize(table, { created_at: t, ...fields, changed_at: t });
  // created_at nur lokal (zum Sortieren); die Datenbank setzt ihr eigenes
  const { created_at, ...toServer } = row;
  return {
    changes: [{ store: table, put: row }],
    ops: [{ kind: 'insert', table, row: toServer }],
  };
}

// row = die aktuelle lokale Zeile; key = Schlüssel-Felder, z. B. { id }
function update(table, row, key, fields) {
  const at = stamp();
  return {
    changes: [{ store: table, put: normalize(table, { ...row, ...fields, changed_at: at }) }],
    ops: [{ kind: 'update', table, match: key, fields, at }],
  };
}

// toServer = false: nur lokal löschen, weil die Datenbank das selbst macht
// (z. B. "on delete cascade" beim Löschen eines Plan-Tags)
function remove(table, localKey, match, toServer = true) {
  return {
    changes: [{ store: table, delete: localKey }],
    ops: toServer ? [{ kind: 'delete', table, match }] : [],
  };
}

async function save(...parts) {
  await store.commit(parts.flatMap((p) => p.changes), parts.flatMap((p) => p.ops));
  scheduleSync();
}

const all = (table) => store.getAll(table);
async function find(table, id) {
  return (await all(table)).find((r) => r.id === id) ?? null;
}


// ---------------------------------------------------------------------
// Plan-Tage
// ---------------------------------------------------------------------

const byPosition = (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at);

// Alle Plan-Tage in der eingestellten Reihenfolge. Pro Tag die IDs der
// zugeordneten (nicht archivierten) Übungen – reicht für "3 Übungen".
export async function listDays() {
  const { plan_days, plan_day_exercises, exercises } =
    await store.getAllMany(['plan_days', 'plan_day_exercises', 'exercises']);
  const active = new Set(exercises.filter((e) => !e.archived).map((e) => e.id));
  return plan_days.sort(byPosition).map((day) => ({
    ...day,
    plan_day_exercises: plan_day_exercises
      .filter((p) => p.plan_day_id === day.id && active.has(p.exercise_id))
      .map((p) => ({ exercise_id: p.exercise_id })),
  }));
}

// Ein Plan-Tag mit seinen Übungen (sortiert nach position)
export async function getDay(id) {
  const { plan_days, plan_day_exercises, exercises } =
    await store.getAllMany(['plan_days', 'plan_day_exercises', 'exercises']);
  const day = plan_days.find((d) => d.id === id);
  if (!day) return null;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  return {
    ...day,
    exercises: plan_day_exercises
      .filter((p) => p.plan_day_id === id)
      .sort((a, b) => a.position - b.position)
      .map((p) => ({ ...byId.get(p.exercise_id), position: p.position }))
      .filter((ex) => ex.id && !ex.archived),     // archivierte nie im Plan zeigen
  };
}

export async function createDay({ name, weekdays, position }) {
  const id = newId();
  await save(insert('plan_days', { id, name, weekdays, position }));
  return id;
}

export async function updateDay(id, fields) {
  const row = await find('plan_days', id);
  if (row) await save(update('plan_days', row, { id }, fields));
}

// Löschen: In der Datenbank verschwinden die Zuordnungen zu Übungen
// automatisch (on delete cascade), Trainings bleiben (on delete set null).
// Lokal machen wir dasselbe von Hand, ohne es extra hochzuladen.
export async function deleteDay(id) {
  const { plan_day_exercises, workouts } = await store.getAllMany(['plan_day_exercises', 'workouts']);
  await save(
    remove('plan_days', id, { id }),
    ...plan_day_exercises
      .filter((p) => p.plan_day_id === id)
      .map((p) => remove('plan_day_exercises', [p.plan_day_id, p.exercise_id], null, false)),
    ...workouts
      .filter((w) => w.plan_day_id === id)
      .map((w) => ({ changes: [{ store: 'workouts', put: { ...w, plan_day_id: null } }], ops: [] })),
  );
}

// Neue Reihenfolge: jede Zeile bekommt ihre Position 0, 1, 2 …
export async function reorderDays(ids) {
  const days = await all('plan_days');
  await save(...ids.map((id, position) =>
    update('plan_days', days.find((d) => d.id === id), { id }, { position })));
}


// ---------------------------------------------------------------------
// Übungen eines Plan-Tags
// ---------------------------------------------------------------------

export async function addToDay(dayId, exerciseId, position) {
  const rows = await all('plan_day_exercises');
  if (rows.some((p) => p.plan_day_id === dayId && p.exercise_id === exerciseId)) {
    throw dbError('23505');                            // "ist schon in diesem Tag"
  }
  await save(insert('plan_day_exercises', { plan_day_id: dayId, exercise_id: exerciseId, position }));
}

export async function removeFromDay(dayId, exerciseId) {
  await save(remove('plan_day_exercises', [dayId, exerciseId],
                    { plan_day_id: dayId, exercise_id: exerciseId }));
}

export async function reorderDayExercises(dayId, exerciseIds) {
  const rows = await all('plan_day_exercises');
  await save(...exerciseIds.map((exerciseId, position) => {
    const key = { plan_day_id: dayId, exercise_id: exerciseId };
    const row = rows.find((p) => p.plan_day_id === dayId && p.exercise_id === exerciseId);
    return update('plan_day_exercises', row, key, { position });
  }));
}


// ---------------------------------------------------------------------
// Übungen (zentrale Liste)
// ---------------------------------------------------------------------

export async function listExercises() {
  return (await all('exercises')).sort(byName);
}

export function getExercise(id) {
  return find('exercises', id);
}

export async function createExercise(fields) {
  const id = newId();
  await save(insert('exercises', {
    type: 'weight', archived: false, increase_next: false, ...fields, id,
  }));
  return id;
}

export async function updateExercise(id, fields) {
  const row = await find('exercises', id);
  if (row) await save(update('exercises', row, { id }, fields));
}

// Archivieren (Entscheidung 18.12.): Übung ausblenden UND aus allen
// Plan-Tagen entfernen. Alte Trainings-Einträge bleiben unberührt.
export async function archiveExercise(id) {
  const row = await find('exercises', id);
  const links = (await all('plan_day_exercises')).filter((p) => p.exercise_id === id);
  await save(
    update('exercises', row, { id }, { archived: true }),
    // In der Datenbank mit EINEM Befehl alle Zuordnungen löschen …
    { changes: [], ops: [{ kind: 'delete', table: 'plan_day_exercises', match: { exercise_id: id } }] },
    // … lokal jede einzeln
    ...links.map((p) => remove('plan_day_exercises', [p.plan_day_id, p.exercise_id], null, false)),
  );
}

export function restoreExercise(id) {
  return updateExercise(id, { archived: false });
}

// Gibt es schon Trainings-Einträge mit dieser Übung?
export async function exerciseHasEntries(id) {
  return (await all('workout_entries')).some((e) => e.exercise_id === id);
}

// Endgültig löschen – nur ohne Einträge. Die Datenbank verweigert es
// zusätzlich (on delete restrict), falls woanders doch Einträge entstanden.
export async function deleteExercise(id) {
  if (await exerciseHasEntries(id)) throw dbError('23503');
  const links = (await all('plan_day_exercises')).filter((p) => p.exercise_id === id);
  await save(
    remove('exercises', id, { id }),
    ...links.map((p) => remove('plan_day_exercises', [p.plan_day_id, p.exercise_id], null, false)),
  );
}


// ---------------------------------------------------------------------
// Trainings (Phase 4)
// ---------------------------------------------------------------------

// Neueste zuerst: nach Datum, bei gleichem Datum nach Anlegezeit
const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at);

// Die letzten Trainings mit Name des Plan-Tags und Anzahl der Übungen
export async function listWorkouts(limit = 20) {
  const { workouts, workout_entries, plan_days } =
    await store.getAllMany(['workouts', 'workout_entries', 'plan_days']);
  const dayName = new Map(plan_days.map((d) => [d.id, d.name]));
  return workouts.sort(newestFirst).slice(0, limit).map((w) => ({
    ...w,
    dayName: dayName.get(w.plan_day_id) ?? null,
    entryCount: workout_entries.filter((e) => e.workout_id === w.id).length,
  }));
}

// Ein Training mit seinen Einträgen (oder null)
export async function getWorkout(id) {
  const { workouts, workout_entries } = await store.getAllMany(['workouts', 'workout_entries']);
  const workout = workouts.find((w) => w.id === id);
  if (!workout) return null;
  return { ...workout, entries: workout_entries.filter((e) => e.workout_id === id) };
}

// Alle Einträge einer Übung mit dem Datum ihres Trainings, NEUESTER ZUERST.
// exceptWorkoutId: das gerade geöffnete Training nicht mitzählen.
function entriesOf(exerciseId, exceptWorkoutId, workouts, workout_entries) {
  const byId = new Map(workouts.map((w) => [w.id, w]));
  return workout_entries
    .filter((e) => e.exercise_id === exerciseId && e.workout_id !== exceptWorkoutId && byId.has(e.workout_id))
    .map((e) => ({ ...e, date: byId.get(e.workout_id).date, workoutCreated: byId.get(e.workout_id).created_at }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.workoutCreated.localeCompare(a.workoutCreated));
}

// Letzter Eintrag einer Übung (für "Zuletzt …" und zum Vorausfüllen).
export async function lastEntry(exerciseId, exceptWorkoutId) {
  const { workouts, workout_entries } = await store.getAllMany(['workouts', 'workout_entries']);
  return entriesOf(exerciseId, exceptWorkoutId, workouts, workout_entries)[0] ?? null;
}

// Einen Eintrag speichern.
//   workout: { id, date, plan_day_id } – gibt es das Training noch nicht
//            (erste gesicherte Übung), wird es jetzt angelegt.
//   values:  { weight_kg, sets, reps, duration_min, distance_km }
//   increaseNext: Schalter "Nächstes Mal erhöhen" war an
// Außerdem (Entscheidungen 18.12.): Das eingetragene Gewicht wird zum
// aktuellen Gewicht der Übung.
export async function saveEntry({ workout, exercise, values, increaseNext }) {
  const { workouts, workout_entries } = await store.getAllMany(['workouts', 'workout_entries']);
  const parts = [];

  if (!workouts.some((w) => w.id === workout.id)) {
    parts.push(insert('workouts', {
      id: workout.id, date: workout.date, plan_day_id: workout.plan_day_id, notes: null,
    }));
  }

  const existing = workout_entries.find((e) => e.workout_id === workout.id && e.exercise_id === exercise.id);
  if (existing) {
    parts.push(update('workout_entries', existing, { id: existing.id }, values));
  } else {
    parts.push(insert('workout_entries', {
      id: newId(), workout_id: workout.id, exercise_id: exercise.id, ...values,
    }));
  }

  // Übung anpassen – beides in EINER Änderung
  const exFields = {};
  if (exercise.type !== 'cardio' && values.weight_kg != null &&
      Number(values.weight_kg) !== Number(exercise.current_weight_kg)) {
    exFields.current_weight_kg = values.weight_kg;
  }
  if (increaseNext && !exercise.increase_next) exFields.increase_next = true;
  if (Object.keys(exFields).length) {
    parts.push(update('exercises', exercise, { id: exercise.id }, exFields));
  }

  await save(...parts);
}

export async function deleteEntry(id) {
  await save(remove('workout_entries', id, { id }));
}

export async function updateWorkout(id, fields) {
  const row = await find('workouts', id);
  if (row) await save(update('workouts', row, { id }, fields));
}

// Training löschen: Einträge verschwinden in der Datenbank automatisch
// (on delete cascade), lokal von Hand.
export async function deleteWorkout(id) {
  const entries = (await all('workout_entries')).filter((e) => e.workout_id === id);
  await save(
    remove('workouts', id, { id }),
    ...entries.map((e) => remove('workout_entries', e.id, null, false)),
  );
}

// Hinweis "Heute erhöhen!" wegtippen
export function dismissIncrease(exerciseId) {
  return updateExercise(exerciseId, { increase_next: false });
}


// ---------------------------------------------------------------------
// Steigerungs-Hinweise (Phase 5)
// ---------------------------------------------------------------------

// Hinweise für mehrere Übungen eines Trainings: Map Übungs-ID → Hinweis
// (siehe progress.js). Das geöffnete Training zählt nicht mit – sonst würde
// ein gerade gesicherter Eintrag den Hinweis für heute schon verändern.
export async function progressHints(exercises, exceptWorkoutId, today) {
  const { workouts, workout_entries } = await store.getAllMany(['workouts', 'workout_entries']);
  const { progress_confirmations } = await getSettings();
  return new Map(exercises.map((ex) => {
    const history = entriesOf(ex.id, exceptWorkoutId, workouts, workout_entries).reverse();
    return [ex.id, progressHint(ex, history, progress_confirmations, today)];
  }));
}

// Hinweis wegtippen: den damals neuesten Eintrag merken (Migration 6).
// Danach zählen nur neuere Einträge.
export async function dismissHint(exerciseId, exceptWorkoutId) {
  const { workouts, workout_entries } = await store.getAllMany(['workouts', 'workout_entries']);
  const latest = entriesOf(exerciseId, exceptWorkoutId, workouts, workout_entries)[0];
  if (latest) await updateExercise(exerciseId, { hint_dismissed_entry_id: latest.id });
}


// ---------------------------------------------------------------------
// Einstellungen (Phase 5, 6 + 8)
// ---------------------------------------------------------------------

const DEFAULT_SETTINGS = { progress_confirmations: 1, view_mode: 'year', box_color: 'blue', partner_color: 'purple' };

// Eigene Einstellungen (oder Standardwerte, solange es keine Zeile gibt).
// Leere Felder (null) überschreiben die Standardwerte nicht – z. B. in einer
// Zeile, die noch von einer älteren App-Version auf dem iPhone liegt.
export async function getSettings() {
  const [row] = await all('settings');
  const filled = Object.fromEntries(Object.entries(row ?? {}).filter(([, v]) => v != null));
  return { ...DEFAULT_SETTINGS, ...filled };
}

// Eine oder mehrere Einstellungen ändern, z. B. { box_color: 'green' }
async function setSettings(fields) {
  const [row] = await all('settings');
  if (row) return save(update('settings', row, { user_id: row.user_id }, fields));

  // Noch keine Zeile auf dem Gerät (z. B. ein neu angelegtes Konto).
  // Ausnahme von der Regel oben: user_id muss hier mit, weil sie der
  // Schlüssel der Tabelle ist. RLS lässt trotzdem nur die eigene ID zu.
  // Gibt es die Zeile auf dem Server doch schon, wird das Anlegen
  // übersprungen (ignoreDuplicates) – darum zusätzlich ein "update".
  const user_id = await store.getMeta('userId');
  const created = insert('settings', { user_id, ...DEFAULT_SETTINGS, ...fields });
  const at = created.changes[0].put.changed_at;
  await save(created, {
    changes: [],
    ops: [{ kind: 'update', table: 'settings', match: { user_id }, fields, at }],
  });
}

// "Zeit zu steigern" nach 1× oder 2× in Folge (Phase 5)
export function setProgressConfirmations(n) {
  return setSettings({ progress_confirmations: n });
}

// Zuletzt gewählte Ansicht in der Übersicht: 'month', 'year' oder 'shared' (A9, A10)
export function setViewMode(mode) {
  return setSettings({ view_mode: mode });
}

// Farbe der Kästchen (A14), Name einer Apple-Farbe – siehe BOX_COLORS in ui.js.
// Ist es die Farbe der anderen Person (A10), tauschen die beiden – sonst
// wären in der gemeinsamen Übersicht beide gleich.
export async function setBoxColor(color) {
  const { box_color, partner_color } = await getSettings();
  return setSettings(color === partner_color
    ? { box_color: color, partner_color: box_color }
    : { box_color: color });
}

// Farbe der anderen Person in der gemeinsamen Übersicht (A10), mit Tausch wie oben
export async function setPartnerColor(color) {
  const { box_color, partner_color } = await getSettings();
  return setSettings(color === box_color
    ? { partner_color: color, box_color: partner_color }
    : { partner_color: color });
}

// Selbst gewählter Name der anderen Person (A10). Leer → null ("Partner")
export function setPartnerName(name) {
  const clean = name.trim().slice(0, 30);
  return setSettings({ partner_name: clean || null });
}

// Uhrzeit der Gym-Erinnerung (A8, Phase 8): "17:30" oder null = aus.
// Die Datenbank speichert eine Uhrzeit als "17:30:00" – darum ":00" dran,
// dann sehen lokale und heruntergeladene Zeile gleich aus.
// Die Mitteilung selbst plant das Widget-Skript (Scriptable), siehe
// widget/gym-widget.js → updateReminders.
export function setReminderTime(time) {
  return setSettings({ reminder_time: time ? `${time}:00` : null });
}


// ---------------------------------------------------------------------
// Übersicht (Phase 6)
// ---------------------------------------------------------------------

// Alle Gym-Tage als Menge von Datums-Texten ("2026-12-19").
// Gym-Tag = jeder Tag mit mindestens einem Training (Entscheidung 19.12.).
// Zwei Trainings am selben Tag zählen als EIN Gym-Tag – dafür sorgt Set.
// Ein Training entsteht erst beim Sichern der ersten Übung (Phase 4),
// leere Trainings gibt es also nicht.
export async function gymDays() {
  return new Set((await all('workouts')).map((w) => w.date));
}

// Übungen, für die es ein Kraft-Diagramm gibt: Gewicht und Körpergewicht
// mit mindestens einem Eintrag (Cardio hat kein Gewicht). Archivierte
// Übungen bleiben wählbar – ihr Verlauf ist ja noch da.
// Pro Übung: die Punkte fürs Diagramm, ÄLTESTER ZUERST.
//   Körpergewicht ohne Zusatzgewicht zählt als 0 kg (wie in Phase 5).
//   Mehrere Einträge an einem Tag: der schwerste zählt.
export async function strengthHistory() {
  const { exercises, workouts, workout_entries } =
    await store.getAllMany(['exercises', 'workouts', 'workout_entries']);
  const dateOf = new Map(workouts.map((w) => [w.id, w.date]));

  const result = [];
  for (const ex of exercises.filter((e) => e.type !== 'cardio').sort(byName)) {
    const byDate = new Map();
    for (const e of workout_entries) {
      const date = dateOf.get(e.workout_id);
      if (e.exercise_id !== ex.id || !date) continue;
      const weight = e.weight_kg != null ? Number(e.weight_kg) : ex.type === 'bodyweight' ? 0 : null;
      if (weight == null) continue;
      const prev = byDate.get(date);
      if (!prev || weight > prev.weight) {
        byDate.set(date, { date, weight, sets: e.sets, reps: e.reps });
      }
    }
    if (byDate.size) {
      const points = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
      result.push({ exercise: ex, points });
    }
  }
  return result;
}
