// Steigerungs-Hinweise (Phase 5, Anforderungen A4 + A5).
//
// Diese Datei RECHNET nur – sie liest und speichert nichts. Sie bekommt
// eine Übung und deren bisherige Einträge und sagt, welcher Hinweis in der
// Übungsliste des Trainings erscheinen soll. Weil sie sonst nichts kann,
// lässt sie sich gut testen (siehe docs/03-PLAN.md, Phase 5).
//
// Regeln (Entscheidungen 19.12., docs/04-ENTSCHEIDUNGEN.md):
//   • Nur für Gewicht und Körpergewicht (dort zählt das Zusatzgewicht,
//     "ohne Zusatz" = 0 kg). Cardio bekommt keine Hinweise.
//   • Eingetragene Wiederholungen = GESCHAFFTE Wiederholungen.
//   • Pro Zeile nur EIN Hinweis, in dieser Reihenfolge:
//       1. "Heute erhöhen!"       – selbst vorgenommen (A12)
//       2. "Zeit zu steigern"     – obere Wdh.-Grenze geschafft
//       3. "Seit X Einheiten gleiches Gewicht" – zu lange gleich
//   • "Zeit zu steigern": alle Ziel-Sätze (falls eingestellt) mit
//     mindestens rep_max Wiederholungen – je nach Einstellung beim letzten
//     Mal (1×) oder bei den letzten zwei Malen mit demselben Gewicht (2×).
//     Ohne rep_max gibt es diesen Hinweis nicht.
//   • "Zu lange gleich": ca. 3 Wochen. Umgerechnet in Einheiten nach der
//     Häufigkeit der Übung in den letzten 4 Wochen (A5), mindestens 3.
//   • Weggetippt: Die Übung merkt sich den damals neuesten Eintrag
//     (hint_dismissed_entry_id). Gezählt werden danach nur neuere Einträge.
//   • Höheres Gewicht eingetragen → die Reihe "gleiches Gewicht" beginnt
//     neu, dadurch verschwinden beide Hinweise von selbst.

export const STALE_WEEKS = 3;        // "ca. 3 Wochen"
export const MIN_STALE_UNITS = 3;    // frühestens nach 3 Einheiten
const FREQUENCY_DAYS = 28;           // Häufigkeit aus den letzten 4 Wochen

// Gewicht eines Eintrags als Zahl (leer = 0 kg, z. B. Körpergewicht ohne Zusatz)
const weightOf = (entry) => Number(entry.weight_kg ?? 0);

// Hat dieser Eintrag die obere Grenze geschafft?
export function reachedTop(exercise, entry) {
  if (exercise.rep_max == null || entry.reps == null) return false;
  if (entry.reps < exercise.rep_max) return false;
  // Ohne Ziel-Sätze zählen nur die Wiederholungen (Entscheidung 19.12.)
  return exercise.target_sets == null || (entry.sets ?? 0) >= exercise.target_sets;
}

// Ab wie vielen Einheiten mit gleichem Gewicht wird erinnert?
// Beispiel: 8 Einträge in den letzten 28 Tagen = 2 pro Woche → 3 Wochen = 6.
export function staleThreshold(history, today) {
  const cutoff = addDays(today, -FREQUENCY_DAYS);
  const recent = history.filter((e) => e.date > cutoff && e.date <= today).length;
  const perWeek = recent / (FREQUENCY_DAYS / 7);
  return Math.max(MIN_STALE_UNITS, Math.round(STALE_WEEKS * perWeek));
}

// Der Hinweis für eine Übung.
//   exercise:      Zeile aus exercises
//   history:       ihre Einträge, ÄLTESTER ZUERST, je mit { id, date,
//                  weight_kg, sets, reps } (date = Datum des Trainings)
//   confirmations: Einstellung 1 oder 2
//   today:         heutiges Datum als "2026-12-19"
// Ergebnis: null, { kind: 'increase' }, { kind: 'progress' } oder
//           { kind: 'stale', units: <Einheiten mit gleichem Gewicht> }
export function progressHint(exercise, history, confirmations, today) {
  if (exercise.type === 'cardio') return null;
  if (exercise.increase_next) return { kind: 'increase' };
  if (!history.length) return null;

  const latest = history[history.length - 1];

  // Wie viele Einheiten zuletzt hintereinander mit genau diesem Gewicht?
  let sameWeight = 0;
  for (let i = history.length - 1; i >= 0 && weightOf(history[i]) === weightOf(latest); i--) {
    sameWeight++;
  }

  // Wie viele Einträge kamen NACH dem Wegtippen? (Nie weggetippt oder der
  // gemerkte Eintrag wurde gelöscht → alle zählen.)
  const dismissedAt = exercise.hint_dismissed_entry_id
    ? history.findIndex((e) => e.id === exercise.hint_dismissed_entry_id)
    : -1;
  const sinceDismissed = history.length - 1 - dismissedAt;

  // 2. "Zeit zu steigern"
  const needed = confirmations === 2 ? 2 : 1;
  if (sinceDismissed >= 1 && sameWeight >= needed &&
      history.slice(-needed).every((e) => reachedTop(exercise, e))) {
    return { kind: 'progress' };
  }

  // 3. "Seit X Einheiten gleiches Gewicht"
  if (Math.min(sameWeight, sinceDismissed) >= staleThreshold(history, today)) {
    return { kind: 'stale', units: sameWeight };
  }

  return null;
}

// "2026-12-19" + n Tage → "2026-…" (Rechnung in UTC, damit Sommer-/
// Winterzeit keinen Tag verschluckt)
function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}
