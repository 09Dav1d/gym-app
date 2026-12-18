// Datenzugriff für Plan-Tage und Übungen.
//
// Alle Datenbank-Abfragen dieser Seiten stehen hier gesammelt. Die Seiten
// (views/plan.js) rufen nur diese Funktionen auf und müssen nichts über
// Supabase wissen.
//
// Wichtig zur Sicherheit: Wir schicken nie eine user_id mit. Die Datenbank
// setzt sie selbst (default auth.uid()), und die RLS-Regeln sorgen dafür,
// dass jede Person nur ihre eigenen Zeilen sieht und ändert.

import { supabase } from './supabase.js';

// Kleiner Helfer: supabase-js liefert { data, error }. Wir machen daraus
// "Ergebnis zurückgeben oder Fehler werfen" – dann reicht in den Seiten ein
// einziges try/catch.
async function run(query) {
  const { data, error, count } = await query;
  if (error) throw error;
  return count ?? data;
}

// Die Spalten einer Übung, die die App braucht (nicht "*", damit klar ist,
// was gelesen wird).
const EXERCISE_COLS =
  'id, name, type, current_weight_kg, rep_min, rep_max, target_sets, increment_kg, archived';

// Deutsch sortieren ("Übung" bei U, nicht hinter Z)
const byName = (a, b) => a.name.localeCompare(b.name, 'de');


// ---------------------------------------------------------------------
// Plan-Tage
// ---------------------------------------------------------------------

// Alle Plan-Tage in der eingestellten Reihenfolge. Pro Tag nur die IDs der
// zugeordneten Übungen – reicht, um "3 Übungen" anzuzeigen.
export function listDays() {
  return run(
    supabase
      .from('plan_days')
      .select('id, name, weekdays, position, plan_day_exercises(exercise_id)')
      .order('position')
      .order('created_at')
  );
}

// Ein Plan-Tag mit seinen Übungen (sortiert nach position).
// "exercise:exercises(...)" holt die verknüpfte Übung gleich mit und nennt
// das Feld "exercise" (ein JOIN, den supabase-js für uns baut).
export async function getDay(id) {
  const day = await run(
    supabase
      .from('plan_days')
      .select(`id, name, weekdays,
               plan_day_exercises(position, exercise:exercises(${EXERCISE_COLS}))`)
      .eq('id', id)
      .order('position', { referencedTable: 'plan_day_exercises' })
      .maybeSingle()                      // null statt Fehler, wenn es ihn nicht gibt
  );
  if (!day) return null;
  // Sicherheitsnetz: archivierte Übungen nie im Plan zeigen
  day.exercises = day.plan_day_exercises
    .filter((row) => row.exercise && !row.exercise.archived)
    .map((row) => ({ ...row.exercise, position: row.position }));
  delete day.plan_day_exercises;
  return day;
}

export async function createDay({ name, weekdays, position }) {
  const row = await run(
    supabase.from('plan_days').insert({ name, weekdays, position }).select('id').single()
  );
  return row.id;
}

export function updateDay(id, fields) {
  return run(supabase.from('plan_days').update(fields).eq('id', id));
}

// Löschen: die Zuordnungen zu Übungen verschwinden automatisch mit
// (on delete cascade), Trainings bleiben erhalten (on delete set null).
export function deleteDay(id) {
  return run(supabase.from('plan_days').delete().eq('id', id));
}

// Neue Reihenfolge speichern: jede Zeile bekommt ihre Position 0, 1, 2 …
// Bei einer Handvoll Tagen sind ein paar kleine Updates völlig in Ordnung.
export function reorderDays(ids) {
  return Promise.all(
    ids.map((id, position) => run(supabase.from('plan_days').update({ position }).eq('id', id)))
  );
}


// ---------------------------------------------------------------------
// Übungen eines Plan-Tags
// ---------------------------------------------------------------------

export function addToDay(dayId, exerciseId, position) {
  return run(
    supabase.from('plan_day_exercises').insert({ plan_day_id: dayId, exercise_id: exerciseId, position })
  );
}

export function removeFromDay(dayId, exerciseId) {
  return run(
    supabase.from('plan_day_exercises').delete().eq('plan_day_id', dayId).eq('exercise_id', exerciseId)
  );
}

export function reorderDayExercises(dayId, exerciseIds) {
  return Promise.all(
    exerciseIds.map((exerciseId, position) =>
      run(
        supabase.from('plan_day_exercises')
          .update({ position })
          .eq('plan_day_id', dayId)
          .eq('exercise_id', exerciseId)
      )
    )
  );
}


// ---------------------------------------------------------------------
// Übungen (zentrale Liste)
// ---------------------------------------------------------------------

export async function listExercises() {
  const rows = await run(supabase.from('exercises').select(EXERCISE_COLS));
  return rows.sort(byName);
}

export function getExercise(id) {
  return run(supabase.from('exercises').select(EXERCISE_COLS).eq('id', id).maybeSingle());
}

export async function createExercise(fields) {
  const row = await run(supabase.from('exercises').insert(fields).select('id').single());
  return row.id;
}

export function updateExercise(id, fields) {
  return run(supabase.from('exercises').update(fields).eq('id', id));
}

// Archivieren (Entscheidung 18.12.): Übung ausblenden UND aus allen
// Plan-Tagen entfernen. Alte Trainings-Einträge bleiben unberührt.
export async function archiveExercise(id) {
  await updateExercise(id, { archived: true });
  await run(supabase.from('plan_day_exercises').delete().eq('exercise_id', id));
}

export function restoreExercise(id) {
  return updateExercise(id, { archived: false });
}

// Gibt es schon Trainings-Einträge mit dieser Übung?
// head: true = nur zählen, keine Zeilen herunterladen.
export async function exerciseHasEntries(id) {
  const count = await run(
    supabase.from('workout_entries').select('id', { count: 'exact', head: true }).eq('exercise_id', id)
  );
  return count > 0;
}

// Endgültig löschen – nur ohne Einträge. Die Datenbank verweigert es
// ohnehin, falls doch welche existieren (on delete restrict).
export function deleteExercise(id) {
  return run(supabase.from('exercises').delete().eq('id', id));
}
