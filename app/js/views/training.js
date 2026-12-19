// Tab "Training" – Gewichte eintragen (Phase 4, Anforderungen A3 + A12).
//
// Seiten (Adresse → Inhalt):
//   #/training                         Start: Vorschlag für heute, alle
//                                      Plan-Tage, letzte Trainings
//   #/training/neu/<tagId>             neues Training für diesen Plan-Tag
//                                      (leitet weiter auf #/training/<id>)
//   #/training/<id>                    ein Training: Datum + Übungen
//   #/training/<id>/uebung/<übungId>   Eintrag für eine Übung
//   #/training/<id>/hinzufuegen        Übung zusätzlich ins Training nehmen
//
// Entscheidungen (18.12.): Jede Übung wird beim Sichern sofort gespeichert,
// es gibt kein "Training beenden". Ein Plan-Tag antippen startet jedes Mal
// ein neues Training. Angelegt wird es erst beim Sichern der ersten Übung –
// bis dahin ist es nur ein "Entwurf" im Arbeitsspeicher.
// Alles funktioniert offline (data.js speichert auf dem iPhone).

import * as db from '../data.js';
import { esc, icon, toast, errorText, href } from '../ui.js';
import { WEEKDAYS, TYPES, navbar, rowText, emptyState, kg, kgInput, wholeNumber, kgNumber } from './common.js';

// Entwürfe: Trainings, die angefangen, aber noch nicht gespeichert sind.
// id → { id, plan_day_id, date }
const drafts = new Map();

let renderCount = 0;

export async function renderTraining(page, parts) {
  const mine = ++renderCount;
  const current = () => mine === renderCount;
  const [a, b, c, d] = parts;

  try {
    if (!a)                         return await startPage(page, current);
    if (a === 'neu' && b)           return startDraft(b);
    if (a && !b)                    return await workoutPage(page, current, a);
    if (b === 'uebung' && c)        return await entryPage(page, current, a, c);
    if (b === 'hinzufuegen')        return await pickerPage(page, current, a);
    location.hash = '#/training';
  } catch (err) {
    console.error(err);
    if (current()) show(page, messagePage('Laden hat nicht geklappt', errorText(err)));
  }
}


// =====================================================================
// Seiten
// =====================================================================

// ---------- Start ----------
async function startPage(page, current) {
  const [days, workouts] = await Promise.all([db.listDays(), db.listWorkouts(20)]);
  if (!current()) return;

  // Plan-Tage für heute (ISO-Wochentag: Montag = 1 … Sonntag = 7)
  const todayNr = new Date().getDay() || 7;
  const todays = days.filter((d) => d.weekdays?.includes(todayNr));

  show(page, `
    <h1 class="large-title">Training</h1>

    ${todays.length ? `
      <p class="section-title">Heute laut Plan</p>
      ${todays.map((day) => `
        <a class="btn-primary start-button" href="${href('training', 'neu', day.id)}">
          ${esc(day.name)} starten
        </a>`).join('')}
    ` : ''}

    <p class="section-title">Plan-Tage</p>
    ${days.length
      ? `<div class="group">${days.map((day) => `
          <a class="row row-link" href="${href('training', 'neu', day.id)}">
            ${rowText(day.name, `${weekdaysText(day.weekdays)} · ${count(day.plan_day_exercises.length, 'Übung', 'Übungen')}`)}
            ${icon('chevron')}
          </a>`).join('')}</div>`
      : emptyState('Noch keine Trainingstage', 'Lege zuerst im Tab „Plan“ deine Trainingstage an.')}

    <p class="section-title">Letzte Trainings</p>
    ${workouts.length
      ? `<div class="group">${workouts.map((w) => `
          <a class="row row-link" href="${href('training', w.id)}">
            ${rowText(w.dayName ?? 'Training', `${dateText(w.date)} · ${count(w.entryCount, 'Übung', 'Übungen')}`)}
            ${icon('chevron')}
          </a>`).join('')}</div>
         <p class="footnote left">Antippen zum Ansehen, Ändern oder Weitermachen.</p>`
      : '<p class="footnote left">Noch keine Trainings eingetragen.</p>'}
  `);
}

// ---------- Neues Training (Entwurf) ----------
function startDraft(dayId) {
  const id = crypto.randomUUID();
  drafts.set(id, { id, plan_day_id: dayId, date: todayIso() });
  // replace: "Zurück" soll nicht wieder hier landen (sonst neuer Entwurf)
  location.replace(href('training', id));
}

// Training laden: gespeichertes Training oder Entwurf (oder null)
async function loadWorkout(id) {
  const saved = await db.getWorkout(id);
  if (saved) {
    drafts.delete(id);
    return { ...saved, isDraft: false };
  }
  const draft = drafts.get(id);
  return draft ? { ...draft, entries: [], isDraft: true } : null;
}

// Die Übungen eines Trainings: erst die des Plan-Tags (in Plan-Reihenfolge),
// dann zusätzlich eingetragene. Jede mit ihrem Eintrag (falls vorhanden).
async function workoutExercises(workout) {
  const [day, allExercises] = await Promise.all([
    workout.plan_day_id ? db.getDay(workout.plan_day_id) : null,
    db.listExercises(),
  ]);
  const byId = new Map(allExercises.map((e) => [e.id, e]));
  const list = day ? [...day.exercises] : [];
  for (const entry of workout.entries) {
    if (!list.some((ex) => ex.id === entry.exercise_id) && byId.has(entry.exercise_id)) {
      list.push(byId.get(entry.exercise_id));
    }
  }
  return {
    day,
    items: list.map((ex) => ({ ex, entry: workout.entries.find((e) => e.exercise_id === ex.id) })),
  };
}

// ---------- Ein Training ----------
async function workoutPage(page, current, id) {
  const workout = await loadWorkout(id);
  if (!current()) return;
  if (!workout) return show(page, messagePage('Nicht gefunden', 'Dieses Training gibt es nicht (mehr).'));

  const { day, items } = await workoutExercises(workout);
  const [lasts, hints] = await Promise.all([
    Promise.all(items.map(({ ex }) => db.lastEntry(ex.id, id))),
    db.progressHints(items.map(({ ex }) => ex), id, todayIso()),
  ]);
  if (!current()) return;

  show(page, `
    ${navbar({ back: href('training'), backLabel: 'Training', title: day?.name ?? 'Training' })}

    <div class="group">
      <label class="row">
        <span class="row-label">Datum</span>
        <input type="date" id="date" value="${esc(workout.date)}" max="${todayIso()}" required>
      </label>
    </div>

    <p class="section-title">Übungen</p>
    <div class="group">
      ${items.map(({ ex, entry }, i) => exerciseRow(id, ex, entry, lasts[i], entry ? null : hints.get(ex.id))).join('')}
      <a class="row row-action" href="${href('training', id, 'hinzufuegen')}">${icon('plus')}<span>Übung hinzufügen</span></a>
    </div>
    <p class="footnote left">${workout.isDraft
      ? 'Das Training wird gespeichert, sobald du die erste Übung sicherst.'
      : 'Grau rechts: Werte vom letzten Mal.'}</p>

    ${workout.isDraft ? '' : `
      <div class="group">
        <button class="row row-button destructive" id="delete" type="button">Training löschen</button>
      </div>`}
  `);

  // Datum ändern (zum Nachtragen)
  page.querySelector('#date').addEventListener('change', async (e) => {
    const date = e.target.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > todayIso()) {
      e.target.value = workout.date;
      return toast('Bitte ein Datum bis heute wählen.');
    }
    workout.date = date;
    if (workout.isDraft) drafts.get(id).date = date;
    else {
      try {
        await db.updateWorkout(id, { date });
      } catch (err) {
        toast(errorText(err));
      }
    }
  });

  // Steigerungs-Hinweis antippen → nachfragen → ausblenden (Entscheidung 19.12.)
  for (const button of page.querySelectorAll('.hint-pill')) {
    button.addEventListener('click', async () => {
      const ex = items.find((it) => it.ex.id === button.dataset.exercise)?.ex;
      if (!ex || !confirm(`Hinweis „${button.dataset.text}“ für „${ex.name}“ ausblenden?`)) return;
      try {
        await db.dismissHint(ex.id, id);
        button.remove();                         // ohne Neuzeichnen: Liste springt nicht nach oben
      } catch (err) {
        toast(errorText(err));
      }
    });
  }

  page.querySelector('#delete')?.addEventListener('click', async () => {
    const ok = confirm(`Training vom ${dateText(workout.date)} löschen?\n\nAlle Einträge darin werden gelöscht. Das kann nicht rückgängig gemacht werden.`);
    if (!ok) return;
    try {
      await db.deleteWorkout(id);
      location.hash = href('training');
    } catch (err) {
      toast(errorText(err));
    }
  });
}

// ---------- Eintrag für eine Übung ----------
async function entryPage(page, current, workoutId, exerciseId) {
  const [workout, exercise] = await Promise.all([loadWorkout(workoutId), db.getExercise(exerciseId)]);
  if (!current()) return;
  if (!workout || !exercise) return show(page, messagePage('Nicht gefunden', 'Das gibt es nicht (mehr).'));

  const [last, day] = await Promise.all([
    db.lastEntry(exerciseId, workoutId),
    workout.plan_day_id ? db.getDay(workout.plan_day_id) : null,
  ]);
  if (!current()) return;

  const existing = workout.entries.find((e) => e.exercise_id === exerciseId);
  // Vorausfüllen (Entscheidung 18.12.): vorhandener Eintrag → letzte Werte →
  // beim ersten Mal aktuelles Gewicht + Vorgabe der Übung
  const v = existing ?? last ?? {
    weight_kg: exercise.current_weight_kg,
    sets: exercise.target_sets,
    reps: exercise.rep_min,
    duration_min: null,
    distance_km: null,
  };
  const cardio = exercise.type === 'cardio';
  const back = href('training', workoutId);

  show(page, `
    ${navbar({
      back, backLabel: day?.name ?? 'Training', title: exercise.name,
      action: '<button class="link-button strong" type="submit" form="entry-form">Sichern</button>',
    })}

    ${exercise.increase_next ? `
      <div class="group increase-hint" id="hint">
        <div class="row">
          <span class="hint-icon">${icon('up')}</span>
          <span class="row-text"><span class="row-title">Heute erhöhen!</span>
            <span class="row-subtitle">Du hattest dir das beim letzten Mal vorgenommen.</span></span>
          <button class="link-button" id="dismiss" type="button">Ausblenden</button>
        </div>
      </div>` : ''}

    <form id="entry-form" novalidate>
      <p class="section-title">${existing ? 'Eingetragen' : 'Heute'}</p>
      <div class="group">
        ${cardio ? `
          <label class="row">
            <span class="row-label">Dauer</span>
            <input class="num" name="duration_min" inputmode="decimal" value="${esc(kgInput(v.duration_min))}" placeholder="0">
            <span class="unit">min</span>
          </label>
          <label class="row">
            <span class="row-label">Distanz</span>
            <input class="num" name="distance_km" inputmode="decimal" value="${esc(kgInput(v.distance_km))}" placeholder="Optional">
            <span class="unit">km</span>
          </label>
        ` : `
          <label class="row">
            <span class="row-label">${exercise.type === 'bodyweight' ? 'Zusatzgewicht' : 'Gewicht'}</span>
            <input class="num" name="weight_kg" inputmode="decimal" value="${esc(kgInput(v.weight_kg))}" placeholder="${exercise.type === 'bodyweight' ? 'Optional' : '0'}">
            <span class="unit">kg</span>
          </label>
          <label class="row">
            <span class="row-label">Sätze</span>
            <input class="num" name="sets" inputmode="numeric" value="${esc(v.sets ?? '')}" placeholder="0">
          </label>
          <label class="row">
            <span class="row-label">Wiederholungen</span>
            <input class="num" name="reps" inputmode="numeric" value="${esc(v.reps ?? '')}" placeholder="0">
          </label>
        `}
      </div>
      <p class="footnote left">${esc(infoText(exercise, last, existing))}</p>

      ${cardio ? '' : `
        <div class="group">
          <label class="row switch-row">
            <span class="row-text"><span class="row-title">Nächstes Mal erhöhen</span></span>
            <input type="checkbox" class="switch" name="increase_next" role="switch">
          </label>
        </div>
        <p class="footnote left">Beim nächsten Training erscheint dann „Heute erhöhen!“ bei dieser Übung.</p>
      `}
    </form>
    <p class="error" id="form-error" role="alert" hidden></p>

    ${existing ? `
      <div class="group">
        <button class="row row-button destructive" id="delete" type="button">Eintrag löschen</button>
      </div>` : ''}
  `);

  const form = page.querySelector('#entry-form');
  const saveButton = page.querySelector('[form="entry-form"]');
  const errorBox = page.querySelector('#form-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const values = readEntryForm(form, exercise.type);
    if (typeof values === 'string') {            // Text = Fehlermeldung
      errorBox.textContent = values;
      errorBox.hidden = false;
      return;
    }
    saveButton.disabled = true;
    try {
      await db.saveEntry({
        workout: { id: workoutId, date: workout.date, plan_day_id: workout.plan_day_id },
        exercise,
        values,
        increaseNext: !cardio && form.elements.increase_next.checked,
      });
      drafts.delete(workoutId);
      location.hash = back;
    } catch (err) {
      saveButton.disabled = false;
      toast(errorText(err));
    }
  });

  page.querySelector('#dismiss')?.addEventListener('click', async () => {
    try {
      await db.dismissIncrease(exerciseId);
      exercise.increase_next = false;
      page.querySelector('#hint').remove();
    } catch (err) {
      toast(errorText(err));
    }
  });

  page.querySelector('#delete')?.addEventListener('click', async () => {
    if (!confirm(`Eintrag für „${exercise.name}“ löschen?`)) return;
    try {
      await db.deleteEntry(existing.id);
      location.hash = back;
    } catch (err) {
      toast(errorText(err));
    }
  });
}

// ---------- Übung zusätzlich hinzufügen ----------
async function pickerPage(page, current, workoutId) {
  const workout = await loadWorkout(workoutId);
  if (!current()) return;
  if (!workout) return show(page, messagePage('Nicht gefunden', 'Dieses Training gibt es nicht (mehr).'));

  const [{ items }, all] = await Promise.all([workoutExercises(workout), db.listExercises()]);
  if (!current()) return;
  const taken = new Set(items.map(({ ex }) => ex.id));
  const choices = all.filter((ex) => !ex.archived && !taken.has(ex.id));

  show(page, `
    ${navbar({ back: href('training', workoutId), backLabel: 'Zurück', title: 'Übung hinzufügen' })}
    ${choices.length
      ? `<div class="group">${choices.map((ex) => `
          <a class="row row-link" href="${href('training', workoutId, 'uebung', ex.id)}">
            ${rowText(ex.name, TYPES[ex.type])}${icon('chevron')}
          </a>`).join('')}</div>
         <p class="footnote left">Die Übung zählt nur für dieses Training. Dein Plan bleibt gleich.</p>`
      : emptyState('Keine weiteren Übungen', 'Neue Übungen legst du im Tab „Plan“ unter „Übungen“ an.')}
  `);
}


// =====================================================================
// Formular prüfen
// =====================================================================

// Gibt die Werte für die Datenbank zurück oder einen Text mit dem Fehler
function readEntryForm(form, type) {
  const f = form.elements;
  if (type === 'cardio') {
    const duration = decimal(f.duration_min.value, 1, 9999);
    const distance = kgNumber(f.distance_km.value, 9999);
    if (duration === null) return 'Bitte die Dauer in Minuten eingeben.';
    if (Number.isNaN(duration) || duration <= 0) return 'Dauer bitte als Zahl in Minuten eingeben, z. B. 30 oder 22,5.';
    if (Number.isNaN(distance)) return 'Distanz bitte als Zahl in km eingeben, z. B. 5,2.';
    return { weight_kg: null, sets: null, reps: null, duration_min: duration, distance_km: distance };
  }

  const weight = kgNumber(f.weight_kg.value, 9999);
  const sets = wholeNumber(f.sets.value);
  const reps = wholeNumber(f.reps.value);
  if (Number.isNaN(weight)) return 'Gewicht bitte als Zahl in kg eingeben, z. B. 62,5.';
  if (type === 'weight' && weight === null) return 'Bitte das Gewicht eingeben.';
  if (Number.isNaN(sets) || Number.isNaN(reps)) return 'Sätze und Wiederholungen bitte als ganze Zahl ab 1 eingeben.';
  if (sets === null || reps === null) return 'Bitte Sätze und Wiederholungen eingeben.';
  return { weight_kg: weight, sets, reps, duration_min: null, distance_km: null };
}

// Zahl mit höchstens `places` Nachkommastellen ("22,5" → 22.5), leer → null
function decimal(text, places, max) {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  if (!new RegExp(`^\\d+(\\.\\d{1,${places}})?$`).test(t)) return NaN;
  const n = Number(t);
  return n <= max ? n : NaN;
}


// =====================================================================
// Texte und kleine Bausteine
// =====================================================================

function show(page, html) {
  page.innerHTML = html;
  window.scrollTo(0, 0);
}

function messagePage(title, text) {
  return `
    ${navbar({ back: href('training'), backLabel: 'Training', title: '' })}
    ${emptyState(title, text)}`;
}

// Eine Zeile der Übungsliste eines Trainings.
//   Erledigt:          Häkchen + eingetragene Werte
//   Offen:             grau rechts die Werte vom letzten Mal
//   "Heute erhöhen!":  blauer Text rechts (A12, wie in Phase 4)
//   Steigerungs-Hinweis (Phase 5): eigener kleiner Knopf in einer zweiten
//     Zeile unter dem Namen (volle Breite, damit der Text nicht abbricht).
//     Weil ein Knopf nicht IN einem Link liegen darf, ist die Zeile hier
//     ein <div>; ein unsichtbarer Link (.row-cover) liegt über der ganzen
//     Zeile und öffnet die Übung, der Knopf liegt darüber.
function exerciseRow(workoutId, ex, entry, last, hint) {
  const link = href('training', workoutId, 'uebung', ex.id);
  const mark = `<span class="done-mark" aria-label="${entry ? 'erledigt' : 'offen'}">${entry ? icon('check') : ''}</span>`;
  const lastValue = last ? `<span class="row-value">${esc(valueText(ex, last))}</span>` : '';

  if (hint?.kind === 'progress' || hint?.kind === 'stale') {
    const text = hint.kind === 'progress'
      ? 'Zeit zu steigern'
      : `Seit ${hint.units} Einheiten gleiches Gewicht`;
    return `
      <div class="row row-link has-hint">
        <a class="row-cover" href="${link}" aria-label="${esc(ex.name)}"></a>
        ${mark}
        ${rowText(ex.name, '')}
        ${lastValue}
        ${icon('chevron')}
        <div class="hint-line">
          <button class="hint-pill ${hint.kind}" type="button" data-exercise="${esc(ex.id)}" data-text="${esc(text)}"
                  aria-label="${esc(text)} – antippen zum Ausblenden">${icon('up')}<span>${esc(text)}</span></button>
        </div>
      </div>`;
  }

  return `
    <a class="row row-link ${entry ? 'done' : ''}" href="${link}">
      ${mark}
      ${rowText(ex.name, entry ? valueText(ex, entry) : '')}
      ${hint?.kind === 'increase' ? '<span class="badge-up">Heute erhöhen!</span>' : entry ? '' : lastValue}
      ${icon('chevron')}
    </a>`;
}

// Werte eines Eintrags kurz: "60 kg · 3 × 10", "+ 5 kg · 3 × 8", "30 min · 5 km"
function valueText(ex, e) {
  if (ex.type === 'cardio') {
    return [e.duration_min != null && `${kg(e.duration_min)} min`,
            e.distance_km != null && `${kg(e.distance_km)} km`].filter(Boolean).join(' · ');
  }
  const weight = e.weight_kg != null
    ? (ex.type === 'bodyweight' ? `+ ${kg(e.weight_kg)} kg` : `${kg(e.weight_kg)} kg`)
    : (ex.type === 'bodyweight' ? 'ohne Zusatz' : '');
  const setsReps = e.sets && e.reps ? `${e.sets} × ${e.reps}` : '';
  return [weight, setsReps].filter(Boolean).join(' · ');
}

// Zeile unter den Feldern: letztes Mal + Ziel der Übung
function infoText(ex, last, existing) {
  const parts = [];
  if (last) parts.push(`Zuletzt (${dateText(last.date)}): ${valueText(ex, last)}`);
  else if (!existing) parts.push('Erstes Mal – vorausgefüllt mit den Werten der Übung.');
  if (ex.type !== 'cardio' && ex.target_sets && ex.rep_min) {
    const reps = ex.rep_max && ex.rep_max !== ex.rep_min ? `${ex.rep_min}–${ex.rep_max}` : ex.rep_min;
    parts.push(`Ziel: ${ex.target_sets} × ${reps}`);
  }
  return parts.join(' · ');
}

// Heutiges Datum als "2026-12-18" – in der Zeitzone des iPhones
// (toISOString wäre UTC und kurz nach Mitternacht noch "gestern").
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "Heute", "Gestern" oder z. B. "Mo, 16.12.2026"
function dateText(iso) {
  const today = todayIso();
  if (iso === today) return 'Heute';
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (iso === yesterday) return 'Gestern';
  const [yy, mm, dd] = iso.split('-').map(Number);
  const date = new Date(yy, mm - 1, dd);
  return `${WEEKDAYS[(date.getDay() || 7) - 1].short}, ${dd}.${mm}.${yy}`;
}

function weekdaysText(weekdays) {
  if (!weekdays?.length) return 'Kein fester Tag';
  return [...weekdays].sort((x, y) => x - y).map((n) => WEEKDAYS[n - 1].short).join(', ');
}

function count(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}
