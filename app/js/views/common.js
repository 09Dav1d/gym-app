// Bausteine, die mehrere Tabs brauchen (Plan, Training).

import { esc, icon } from '../ui.js';

// ISO-Wochentage: 1 = Montag … 7 = Sonntag (wie in der Datenbank)
export const WEEKDAYS = [
  { n: 1, short: 'Mo', long: 'Montag' },
  { n: 2, short: 'Di', long: 'Dienstag' },
  { n: 3, short: 'Mi', long: 'Mittwoch' },
  { n: 4, short: 'Do', long: 'Donnerstag' },
  { n: 5, short: 'Fr', long: 'Freitag' },
  { n: 6, short: 'Sa', long: 'Samstag' },
  { n: 7, short: 'So', long: 'Sonntag' },
];

export const TYPES = { weight: 'Gewicht', bodyweight: 'Körpergewicht', cardio: 'Cardio' };

// Kopfleiste der Unterseiten: "‹ Zurück" links, Titel Mitte, Knopf rechts
export function navbar({ back, backLabel, title, action = '' }) {
  return `
    <header class="navbar">
      <a class="nav-back" href="${esc(back)}">${icon('back')}<span>${esc(backLabel)}</span></a>
      <h1 class="nav-title">${esc(title)}</h1>
      <div class="nav-action">${action}</div>
    </header>`;
}

// Zeile mit Titel und (optional) grauer Unterzeile
export function rowText(title, subtitle) {
  return `
    <span class="row-text">
      <span class="row-title">${esc(title)}</span>
      ${subtitle ? `<span class="row-subtitle">${esc(subtitle)}</span>` : ''}
    </span>`;
}

export function emptyState(title, text) {
  return `<div class="empty small"><p>${esc(title)}</p><p class="hint">${esc(text)}</p></div>`;
}

// Zahl deutsch schreiben: 62.5 → "62,5"
export function kg(value) {
  return Number(value).toLocaleString('de-DE');
}

// Zahl fürs Eingabefeld: 62.5 → "62,5", leer bleibt leer
export function kgInput(value) {
  return value == null ? '' : String(Number(value)).replace('.', ',');
}

// "" → null (leer = nicht angegeben), "12" → 12, alles andere → NaN (Fehler)
export function wholeNumber(text) {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d+$/.test(t)) return NaN;
  const n = Number(t);
  return n >= 1 && n <= 999 ? n : NaN;
}

// Kilogramm mit Komma oder Punkt, höchstens 2 Nachkommastellen ("2,5" → 2.5).
// max = größter erlaubter Wert (passend zur Spalte in der Datenbank).
export function kgNumber(text, max = 999) {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  const n = Number(t);
  return n <= max ? n : NaN;
}
