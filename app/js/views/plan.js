// Tab "Plan" – Trainingstage und Übungen (Phase 3, Anforderungen A1 + A2).
//
// Seiten (Adresse → Inhalt):
//   #/plan                          Liste der Trainingstage
//   #/plan/uebungen                 zentrale Übungsliste
//   #/plan/uebung/neu               neue Übung
//   #/plan/uebung/<id>              Übung ändern / archivieren / löschen
//   #/plan/tag/neu                  neuer Trainingstag
//   #/plan/tag/<id>                 Tag: Name, Wochentage, Übungen
//   #/plan/tag/<id>/hinzufuegen     Übung zum Tag hinzufügen
//   #/plan/tag/<id>/neue-uebung     neue Übung anlegen + gleich hinzufügen
//   #/plan/tag/<id>/uebung/<id>     Übung ändern, "Zurück" führt zum Tag
//
// Jede Seite: Daten laden → HTML zeichnen → Knöpfe mit Funktionen verbinden.
// Alle Namen laufen durch esc(), damit sie nie als HTML ausgeführt werden.

import * as db from '../data.js';
import { esc, icon, toast, errorText, href } from '../ui.js';
import { makeSortable } from '../sortable.js';

// ISO-Wochentage: 1 = Montag … 7 = Sonntag (wie in der Datenbank)
const WEEKDAYS = [
  { n: 1, short: 'Mo', long: 'Montag' },
  { n: 2, short: 'Di', long: 'Dienstag' },
  { n: 3, short: 'Mi', long: 'Mittwoch' },
  { n: 4, short: 'Do', long: 'Donnerstag' },
  { n: 5, short: 'Fr', long: 'Freitag' },
  { n: 6, short: 'Sa', long: 'Samstag' },
  { n: 7, short: 'So', long: 'Sonntag' },
];

const TYPES = { weight: 'Gewicht', bodyweight: 'Körpergewicht', cardio: 'Cardio' };

// Jeder Seitenwechsel bekommt eine Nummer. Kommt eine langsame Antwort erst
// an, wenn man schon woanders ist, wird sie ignoriert (sonst würde die alte
// Seite die neue überschreiben).
let renderCount = 0;

export async function renderPlan(page, parts) {
  const mine = ++renderCount;
  const current = () => mine === renderCount;
  const [a, b, c, d] = parts;

  try {
    if (!a)                          return await daysPage(page, current);
    if (a === 'uebungen')            return await exercisesPage(page, current);
    if (a === 'uebung' && b === 'neu') return await exerciseForm(page, current, {});
    if (a === 'uebung' && b)         return await exerciseForm(page, current, { id: b });
    if (a === 'tag' && b === 'neu')  return newDayPage(page);
    if (a === 'tag' && b && !c)      return await dayPage(page, current, b);
    if (a === 'tag' && c === 'hinzufuegen') return await pickerPage(page, current, b);
    if (a === 'tag' && c === 'neue-uebung') return await exerciseForm(page, current, { dayId: b });
    if (a === 'tag' && c === 'uebung' && d) return await exerciseForm(page, current, { id: d, dayId: b });
    location.hash = '#/plan';          // unbekannte Adresse → Startseite des Tabs
  } catch (err) {
    console.error(err);
    if (current()) show(page, messagePage('Laden hat nicht geklappt', errorText(err)));
  }
}


// =====================================================================
// Seiten
// =====================================================================

// ---------- Liste der Trainingstage ----------
async function daysPage(page, current) {
  const days = await db.listDays();
  if (!current()) return;
  let editing = false;

  function draw() {
    show(page, `
      <div class="toolbar">
        ${days.length > 1
          ? `<button class="link-button" id="edit" type="button">${editing ? 'Fertig' : 'Bearbeiten'}</button>`
          : '<span></span>'}
        <a class="icon-button" href="${href('plan', 'tag', 'neu')}" aria-label="Neuer Trainingstag">${icon('plus')}</a>
      </div>
      <h1 class="large-title">Plan</h1>
      ${segmented('tage')}
      ${days.length
        ? `<div class="group"><div class="sortable" id="days">${days.map((day) => dayRow(day, editing)).join('')}</div></div>
           ${editing ? '<p class="footnote left">Zum Sortieren am Griff ziehen.</p>' : ''}`
        : emptyState('Noch keine Trainingstage', 'Tippe auf +, um deinen ersten Tag anzulegen, z. B. „Oberkörper“.')}
    `);

    page.querySelector('#edit')?.addEventListener('click', () => {
      editing = !editing;
      draw();
    });

    if (editing) {
      makeSortable(page.querySelector('#days'), async (ids) => {
        days.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id));
        try {
          await db.reorderDays(ids);
        } catch (err) {
          toast(errorText(err));
        }
      });
    }
  }
  draw();
}

// ---------- Zentrale Übungsliste ----------
async function exercisesPage(page, current) {
  const all = await db.listExercises();
  if (!current()) return;
  const active = all.filter((ex) => !ex.archived);
  const archived = all.filter((ex) => ex.archived);

  show(page, `
    <div class="toolbar">
      <span></span>
      <a class="icon-button" href="${href('plan', 'uebung', 'neu')}" aria-label="Neue Übung">${icon('plus')}</a>
    </div>
    <h1 class="large-title">Plan</h1>
    ${segmented('uebungen')}
    ${active.length
      ? `<div class="group">${active.map((ex) => exerciseLinkRow(ex, href('plan', 'uebung', ex.id))).join('')}</div>`
      : emptyState('Noch keine Übungen', 'Tippe auf +, um deine erste Übung anzulegen.')}
    ${archived.length
      ? `<p class="section-title">Archiviert</p>
         <div class="group archived">${archived.map((ex) => exerciseLinkRow(ex, href('plan', 'uebung', ex.id))).join('')}</div>`
      : ''}
  `);
}

// ---------- Neuer Trainingstag ----------
function newDayPage(page) {
  let weekdays = [];

  show(page, `
    ${navbar({
      back: href('plan'), backLabel: 'Plan', title: 'Neuer Tag',
      action: '<button class="link-button strong" type="submit" form="day-form">Hinzufügen</button>',
    })}
    <form id="day-form" novalidate>
      <p class="section-title">Name</p>
      <div class="group">
        <label class="row"><input name="name" maxlength="50" placeholder="z. B. Oberkörper" aria-label="Name" autocomplete="off"></label>
      </div>
    </form>
    <p class="section-title">Wochentage</p>
    <div class="group">${weekdayPicker([])}</div>
    <p class="footnote left">Optional. Ohne Auswahl hat der Tag keinen festen Wochentag.</p>
  `);

  bindWeekdays(page, (selected) => { weekdays = selected; });

  const form = page.querySelector('#day-form');
  const button = page.querySelector('[form="day-form"]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name) {
      toast('Bitte einen Namen eingeben.');
      return;
    }
    button.disabled = true;
    try {
      // Neuer Tag kommt ans Ende der Liste
      const days = await db.listDays();
      const position = Math.max(-1, ...days.map((day) => day.position)) + 1;
      const id = await db.createDay({ name, weekdays, position });
      location.hash = href('plan', 'tag', id);
    } catch (err) {
      button.disabled = false;
      toast(errorText(err));
    }
  });
}

// ---------- Ein Trainingstag ----------
async function dayPage(page, current, dayId) {
  const day = await db.getDay(dayId);
  if (!current()) return;
  if (!day) return show(page, messagePage('Nicht gefunden', 'Diesen Tag gibt es nicht mehr.'));
  let editing = false;

  function draw() {
    if (!day.exercises.length) editing = false;
    show(page, `
      ${navbar({
        back: href('plan'), backLabel: 'Plan', title: day.name,
        action: day.exercises.length
          ? `<button class="link-button" id="edit" type="button">${editing ? 'Fertig' : 'Bearbeiten'}</button>`
          : '',
      })}
      <p class="section-title">Name</p>
      <div class="group">
        <label class="row"><input id="name" value="${esc(day.name)}" maxlength="50" aria-label="Name" autocomplete="off"></label>
      </div>

      <p class="section-title">Wochentage</p>
      <div class="group">${weekdayPicker(day.weekdays)}</div>

      <p class="section-title">Übungen</p>
      <div class="group">
        <div class="sortable" id="exercises">${day.exercises.map((ex) => dayExerciseRow(ex, dayId, editing)).join('')}</div>
        <a class="row row-action" href="${href('plan', 'tag', dayId, 'hinzufuegen')}">${icon('plus')}<span>Übung hinzufügen</span></a>
      </div>
      ${editing
        ? '<p class="footnote left">Zum Sortieren am Griff ziehen. Mit dem roten Knopf entfernst du eine Übung aus diesem Tag – die Übung selbst bleibt erhalten.</p>'
        : ''}

      <div class="group">
        <button class="row row-button destructive" id="delete" type="button">Tag löschen</button>
      </div>
    `);

    // Bearbeiten / Fertig
    page.querySelector('#edit')?.addEventListener('click', () => {
      editing = !editing;
      draw();
    });

    // Name: wird gespeichert, sobald man das Feld verlässt ("change")
    const nameInput = page.querySelector('#name');
    nameInput.addEventListener('change', async () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.value = day.name;
        toast('Der Name darf nicht leer sein.');
        return;
      }
      if (name === day.name) return;
      try {
        await db.updateDay(dayId, { name });
        day.name = name;
        page.querySelector('.nav-title').textContent = name;
      } catch (err) {
        nameInput.value = day.name;
        toast(errorText(err));
      }
    });

    // Wochentage: jeder Tipp wird sofort gespeichert
    bindWeekdays(page, async (selected) => {
      const before = day.weekdays;
      day.weekdays = selected;
      try {
        await db.updateDay(dayId, { weekdays: selected });
      } catch (err) {
        day.weekdays = before;
        toast(errorText(err));
        draw();
      }
    });

    // Übung aus dem Tag entfernen (nur im Bearbeiten-Modus sichtbar)
    page.querySelectorAll('[data-remove]').forEach((button) => {
      button.addEventListener('click', async () => {
        const exerciseId = button.dataset.remove;
        button.disabled = true;
        try {
          await db.removeFromDay(dayId, exerciseId);
          day.exercises = day.exercises.filter((ex) => ex.id !== exerciseId);
          draw();
        } catch (err) {
          button.disabled = false;
          toast(errorText(err));
        }
      });
    });

    // Reihenfolge der Übungen
    if (editing) {
      makeSortable(page.querySelector('#exercises'), async (ids) => {
        day.exercises.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id));
        day.exercises.forEach((ex, i) => { ex.position = i; });
        try {
          await db.reorderDayExercises(dayId, ids);
        } catch (err) {
          toast(errorText(err));
        }
      });
    }

    // Tag löschen – mit Rückfrage
    page.querySelector('#delete').addEventListener('click', async () => {
      const ok = confirm(`„${day.name}“ löschen?\n\nTrainings, die du an diesem Tag gemacht hast, bleiben erhalten.`);
      if (!ok) return;
      try {
        await db.deleteDay(dayId);
        location.hash = href('plan');
      } catch (err) {
        toast(errorText(err));
      }
    });
  }
  draw();
}

// ---------- Übung zu einem Tag hinzufügen ----------
async function pickerPage(page, current, dayId) {
  const [day, all] = await Promise.all([db.getDay(dayId), db.listExercises()]);
  if (!current()) return;
  if (!day) return show(page, messagePage('Nicht gefunden', 'Diesen Tag gibt es nicht mehr.'));

  const inDay = new Set(day.exercises.map((ex) => ex.id));
  const active = all.filter((ex) => !ex.archived);
  const choices = active.filter((ex) => !inDay.has(ex.id));

  show(page, `
    ${navbar({ back: href('plan', 'tag', dayId), backLabel: day.name, title: 'Übung hinzufügen' })}
    <div class="group">
      <a class="row row-action" href="${href('plan', 'tag', dayId, 'neue-uebung')}">${icon('plus')}<span>Neue Übung anlegen</span></a>
    </div>
    <p class="section-title">Vorhandene Übungen</p>
    ${choices.length
      ? `<div class="group">${choices.map((ex) => `
          <button class="row row-pick" type="button" data-add="${esc(ex.id)}">
            ${rowText(ex.name, exerciseSummary(ex))}${icon('plus')}
          </button>`).join('')}</div>`
      : `<p class="footnote left">${active.length
          ? 'Alle deine Übungen sind schon in diesem Tag.'
          : 'Du hast noch keine Übungen. Lege oben eine neue an.'}</p>`}
  `);

  page.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', async () => {
      page.querySelectorAll('[data-add]').forEach((b) => { b.disabled = true; });
      try {
        await db.addToDay(dayId, button.dataset.add, nextPosition(day.exercises));
        location.hash = href('plan', 'tag', dayId);
      } catch (err) {
        page.querySelectorAll('[data-add]').forEach((b) => { b.disabled = false; });
        toast(errorText(err));
      }
    });
  });
}

// ---------- Übung anlegen / ändern ----------
// id    = vorhandene Übung ändern (sonst: neue anlegen)
// dayId = man kommt von einem Trainingstag ("Zurück" führt dorthin;
//         eine neue Übung wird gleich diesem Tag hinzugefügt)
async function exerciseForm(page, current, { id, dayId }) {
  const [exercise, day, hasEntries] = await Promise.all([
    id ? db.getExercise(id) : null,
    dayId ? db.getDay(dayId) : null,
    id ? db.exerciseHasEntries(id) : false,
  ]);
  if (!current()) return;
  if ((id && !exercise) || (dayId && !day)) {
    return show(page, messagePage('Nicht gefunden', 'Das gibt es nicht mehr.'));
  }

  const isNew = !id;
  const back = dayId ? href('plan', 'tag', dayId) : href('plan', 'uebungen');
  const ex = exercise ?? {
    name: '', type: 'weight', current_weight_kg: null, rep_min: null, rep_max: null,
    target_sets: null, increment_kg: null, archived: false,
  };
  let type = ex.type;

  show(page, `
    ${navbar({
      back, backLabel: day ? day.name : 'Übungen', title: isNew ? 'Neue Übung' : 'Übung',
      action: `<button class="link-button strong" type="submit" form="ex-form">${isNew ? 'Hinzufügen' : 'Sichern'}</button>`,
    })}
    <form id="ex-form" novalidate>
      <p class="section-title">Name</p>
      <div class="group">
        <label class="row"><input name="name" value="${esc(ex.name)}" maxlength="100" placeholder="z. B. Bankdrücken" aria-label="Name" autocomplete="off"></label>
      </div>

      <p class="section-title">Art</p>
      <div class="segmented" role="radiogroup" aria-label="Art">
        ${Object.entries(TYPES).map(([key, label]) => `
          <button type="button" role="radio" data-type="${key}" aria-checked="${key === type}"
                  class="${key === type ? 'selected' : ''}">${label}</button>`).join('')}
      </div>

      <div id="targets" ${type === 'cardio' ? 'hidden' : ''}>
        <p class="section-title">Aktuell</p>
        <div class="group">
          <label class="row">
            <span class="row-label" id="weight-label">${weightLabel(type)}</span>
            <input class="num" name="current_weight_kg" inputmode="decimal" value="${esc(kgInput(ex.current_weight_kg))}" placeholder="Optional">
            <span class="unit">kg</span>
          </label>
        </div>

        <p class="section-title">Ziel</p>
        <div class="group">
          <label class="row">
            <span class="row-label">Sätze</span>
            <input class="num" name="target_sets" inputmode="numeric" value="${esc(ex.target_sets ?? '')}" placeholder="Optional">
          </label>
          <div class="row">
            <span class="row-label">Wiederholungen</span>
            <span class="range">
              <input class="num" name="rep_min" inputmode="numeric" value="${esc(ex.rep_min ?? '')}" placeholder="von" aria-label="Wiederholungen von">
              –
              <input class="num" name="rep_max" inputmode="numeric" value="${esc(ex.rep_max ?? '')}" placeholder="bis" aria-label="Wiederholungen bis">
            </span>
          </div>
          <label class="row">
            <span class="row-label">Steigerung</span>
            <input class="num" name="increment_kg" inputmode="decimal" value="${esc(kgInput(ex.increment_kg))}" placeholder="Optional">
            <span class="unit">kg</span>
          </label>
        </div>
        <p class="footnote left" id="targets-note">${targetsNote(type)}</p>
      </div>
    </form>
    <p class="error" id="form-error" role="alert" hidden></p>
    ${isNew ? '' : manageSection(ex, hasEntries)}
  `);

  const form = page.querySelector('#ex-form');
  const saveButton = page.querySelector('[form="ex-form"]');
  const errorBox = page.querySelector('#form-error');

  // Art umschalten: bei Cardio gibt es keine Sätze/Wiederholungen/kg
  page.querySelectorAll('[data-type]').forEach((button) => {
    button.addEventListener('click', () => {
      type = button.dataset.type;
      page.querySelectorAll('[data-type]').forEach((b) => {
        const on = b === button;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-checked', on);
      });
      page.querySelector('#targets').hidden = type === 'cardio';
      page.querySelector('#targets-note').textContent = targetsNote(type);
      page.querySelector('#weight-label').textContent = weightLabel(type);
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const fields = readExerciseForm(form, type);
    if (typeof fields === 'string') {          // Text = Fehlermeldung
      errorBox.textContent = fields;
      errorBox.hidden = false;
      return;
    }

    saveButton.disabled = true;
    try {
      if (isNew) {
        const newId = await db.createExercise(fields);
        if (dayId) await db.addToDay(dayId, newId, nextPosition(day.exercises));
      } else {
        await db.updateExercise(id, fields);
      }
      location.hash = back;
    } catch (err) {
      saveButton.disabled = false;
      toast(errorText(err));
    }
  });

  // Archivieren / Wiederherstellen / Löschen
  page.querySelector('#archive')?.addEventListener('click', async () => {
    try {
      if (ex.archived) {
        await db.restoreExercise(id);
        location.hash = href('plan', 'uebungen');
      } else {
        const ok = confirm(`„${ex.name}“ archivieren?\n\nSie wird aus allen Trainingstagen entfernt. Alte Trainings bleiben erhalten.`);
        if (!ok) return;
        await db.archiveExercise(id);
        location.hash = back;
      }
    } catch (err) {
      toast(errorText(err));
    }
  });

  page.querySelector('#delete')?.addEventListener('click', async () => {
    const ok = confirm(`„${ex.name}“ endgültig löschen?\n\nDas kann nicht rückgängig gemacht werden.`);
    if (!ok) return;
    try {
      await db.deleteExercise(id);
      location.hash = back;
    } catch (err) {
      toast(errorText(err));
    }
  });
}


// =====================================================================
// Formular prüfen
// =====================================================================

// Liest das Übungs-Formular. Gibt entweder die Felder für die Datenbank
// zurück oder einen Text mit der Fehlermeldung.
function readExerciseForm(form, type) {
  const f = form.elements;
  const name = f.name.value.trim();
  if (!name) return 'Bitte einen Namen eingeben.';

  if (type === 'cardio') {
    return {
      name, type, current_weight_kg: null,
      target_sets: null, rep_min: null, rep_max: null, increment_kg: null,
    };
  }

  const sets = wholeNumber(f.target_sets.value);
  const repMin = wholeNumber(f.rep_min.value);
  const repMax = wholeNumber(f.rep_max.value);
  const increment = kgNumber(f.increment_kg.value);
  const weight = kgNumber(f.current_weight_kg.value, 9999);

  if ([sets, repMin, repMax].some(Number.isNaN)) {
    return 'Sätze und Wiederholungen bitte als ganze Zahl ab 1 eingeben.';
  }
  if (Number.isNaN(weight)) return 'Gewicht bitte als Zahl in kg eingeben, z. B. 62,5.';
  if (Number.isNaN(increment)) return 'Steigerung bitte als Zahl in kg eingeben, z. B. 2,5.';
  if (repMin && repMax && repMin > repMax) {
    return 'Bei den Wiederholungen muss „von“ kleiner oder gleich „bis“ sein.';
  }
  return {
    name, type, current_weight_kg: weight,
    target_sets: sets, rep_min: repMin, rep_max: repMax, increment_kg: increment,
  };
}

// "" → null (leer = nicht angegeben), "12" → 12, alles andere → NaN (Fehler)
function wholeNumber(text) {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d+$/.test(t)) return NaN;
  const n = Number(t);
  return n >= 1 && n <= 999 ? n : NaN;
}

// Kilogramm mit Komma oder Punkt, höchstens 2 Nachkommastellen ("2,5" → 2.5).
// max = größter erlaubter Wert (passend zur Spalte in der Datenbank).
function kgNumber(text, max = 999) {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  const n = Number(t);
  return n <= max ? n : NaN;
}


// =====================================================================
// HTML-Bausteine
// =====================================================================

// Seite in den Inhaltsbereich schreiben. Unterseiten (mit Navigationsleiste
// oben) brauchen oben keinen eigenen Abstand – den hat die Leiste.
function show(page, html) {
  page.innerHTML = html;
  page.classList.toggle('has-navbar', !!page.querySelector('.navbar'));
  window.scrollTo(0, 0);
}

function navbar({ back, backLabel, title, action = '' }) {
  return `
    <header class="navbar">
      <a class="nav-back" href="${esc(back)}">${icon('back')}<span>${esc(backLabel)}</span></a>
      <h1 class="nav-title">${esc(title)}</h1>
      <div class="nav-action">${action}</div>
    </header>`;
}

function segmented(active) {
  const item = (key, label, link) => `
    <a href="${link}" class="${active === key ? 'selected' : ''}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`;
  return `<nav class="segmented" aria-label="Ansicht">${item('tage', 'Tage', href('plan'))}${item('uebungen', 'Übungen', href('plan', 'uebungen'))}</nav>`;
}

function rowText(title, subtitle) {
  return `
    <span class="row-text">
      <span class="row-title">${esc(title)}</span>
      ${subtitle ? `<span class="row-subtitle">${esc(subtitle)}</span>` : ''}
    </span>`;
}

function dayRow(day, editing) {
  const count = day.plan_day_exercises.length;
  const subtitle = `${weekdaysText(day.weekdays)} · ${count === 1 ? '1 Übung' : `${count} Übungen`}`;
  if (editing) {
    return `<div class="row" data-id="${esc(day.id)}">${rowText(day.name, subtitle)}${dragHandle(day.name)}</div>`;
  }
  return `<a class="row row-link" data-id="${esc(day.id)}" href="${href('plan', 'tag', day.id)}">${rowText(day.name, subtitle)}${icon('chevron')}</a>`;
}

function dayExerciseRow(ex, dayId, editing) {
  if (editing) {
    return `
      <div class="row" data-id="${esc(ex.id)}">
        <button class="remove-button" type="button" data-remove="${esc(ex.id)}" aria-label="${esc(ex.name)} aus diesem Tag entfernen"><span>${icon('minus')}</span></button>
        ${rowText(ex.name, exerciseSummary(ex))}
        ${dragHandle(ex.name)}
      </div>`;
  }
  return exerciseLinkRow(ex, href('plan', 'tag', dayId, 'uebung', ex.id));
}

function exerciseLinkRow(ex, link) {
  return `<a class="row row-link" data-id="${esc(ex.id)}" href="${link}">${rowText(ex.name, exerciseSummary(ex))}${icon('chevron')}</a>`;
}

function dragHandle(name) {
  return `<span class="drag-handle" aria-label="${esc(name)} verschieben">${icon('grip')}</span>`;
}

function weekdayPicker(selected) {
  return `
    <div class="weekdays" role="group" aria-label="Wochentage">
      ${WEEKDAYS.map((w) => `
        <button type="button" class="weekday" data-weekday="${w.n}"
                aria-pressed="${selected.includes(w.n)}" aria-label="${w.long}">${w.short}</button>`).join('')}
    </div>`;
}

// Tippen auf einen Wochentag schaltet ihn an/aus und meldet die neue Auswahl
function bindWeekdays(page, onChange) {
  const buttons = [...page.querySelectorAll('[data-weekday]')];
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', on);
      const selected = buttons
        .filter((b) => b.getAttribute('aria-pressed') === 'true')
        .map((b) => Number(b.dataset.weekday));
      onChange(selected);
    });
  });
}

function manageSection(ex, hasEntries) {
  const note = ex.archived
    ? 'Archivierte Übungen erscheinen nicht in der Auswahl. Nach dem Wiederherstellen kannst du sie wieder Trainingstagen hinzufügen.'
    : 'Archivieren blendet die Übung aus und entfernt sie aus allen Trainingstagen. Alte Trainings bleiben erhalten.';
  return `
    <div class="group">
      <button class="row row-button" id="archive" type="button">${ex.archived ? 'Wiederherstellen' : 'Archivieren'}</button>
      ${hasEntries ? '' : '<button class="row row-button destructive" id="delete" type="button">Übung löschen</button>'}
    </div>
    <p class="footnote left">${note}${hasEntries ? ' Löschen geht nicht mehr, weil es schon Trainings mit dieser Übung gibt.' : ''}</p>`;
}

function emptyState(title, text) {
  return `<div class="empty small"><p>${esc(title)}</p><p class="hint">${esc(text)}</p></div>`;
}

function messagePage(title, text) {
  return `
    ${navbar({ back: href('plan'), backLabel: 'Plan', title: '' })}
    ${emptyState(title, text)}`;
}


// =====================================================================
// Texte
// =====================================================================

function weekdaysText(weekdays) {
  if (!weekdays?.length) return 'Kein fester Tag';
  return [...weekdays].sort((x, y) => x - y).map((n) => WEEKDAYS[n - 1].short).join(', ');
}

// Kurze Beschreibung unter dem Namen, z. B. "60 kg, 3 × 8–12"
// bzw. "Körpergewicht + 5 kg, 3 × 5–10". Die Steigerung steht nur im Formular.
function exerciseSummary(ex) {
  if (ex.type === 'cardio') return TYPES.cardio;
  const parts = [];

  const weight = ex.current_weight_kg;
  if (ex.type === 'weight') parts.push(weight != null ? `${kg(weight)} kg` : TYPES.weight);
  else parts.push(weight ? `${TYPES.bodyweight} + ${kg(weight)} kg` : TYPES.bodyweight);

  const min = ex.rep_min, max = ex.rep_max;
  const reps = min && max ? (min === max ? `${min}` : `${min}–${max}`) : (min || max || '');
  if (ex.target_sets && reps) parts.push(`${ex.target_sets} × ${reps}`);
  else if (ex.target_sets) parts.push(`${ex.target_sets} Sätze`);
  else if (reps) parts.push(`${reps} Wdh.`);

  return parts.join(', ');
}

function targetsNote(type) {
  return type === 'bodyweight'
    ? 'Alles optional. Steigerung = Zusatzgewicht pro Schritt. Wird später für die Steigerungs-Vorschläge gebraucht.'
    : 'Alles optional. Wird später für die Steigerungs-Vorschläge gebraucht.';
}

// Zahl deutsch schreiben: 62.5 → "62,5"
function kg(value) {
  return Number(value).toLocaleString('de-DE');
}

// Bei Körpergewicht trägt man nur das Zusatzgewicht ein
function weightLabel(type) {
  return type === 'bodyweight' ? 'Zusatzgewicht' : 'Gewicht';
}

function kgInput(value) {
  return value == null ? '' : String(Number(value)).replace('.', ',');
}

// Neue Übung kommt ans Ende des Tages
function nextPosition(exercises) {
  return Math.max(-1, ...exercises.map((ex) => ex.position ?? 0)) + 1;
}
