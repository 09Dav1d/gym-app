// Kleine Hilfsfunktionen für die Oberfläche.

// Text sicher in HTML einsetzen. Ohne das könnte ein Name wie
// "<img onerror=…>" als echter HTML-Code ausgeführt werden (XSS).
export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Einfache Strich-Icons im Apple-Stil (SVG = Vektorgrafik, gestochen scharf)
const ICON_PATHS = {
  // Hantel: waagerecht gezeichnet, dann um 45° gedreht
  training: '<g transform="rotate(-45 12 12)"><path d="M7 12h10M2.5 10v4M21.5 10v4"/><rect x="4" y="7.5" width="3" height="9" rx="1"/><rect x="17" y="7.5" width="3" height="9" rx="1"/></g>',
  plan: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  uebersicht: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  einstellungen: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
};

// Kleine Symbole für Listen und Navigation
Object.assign(ICON_PATHS, {
  back: '<path d="M15 4l-8 8 8 8"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grip: '<path d="M4 8h16M4 12h16M4 16h16"/>',
  minus: '<path d="M7 12h10"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  up: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
});

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] ?? ''}</svg>`;
}

// Kurze Meldung unten am Bildschirm, verschwindet nach ein paar Sekunden.
// role="alert" sorgt dafür, dass VoiceOver sie vorliest.
export function toast(message) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'alert');
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.remove('show'), 3500);
}

// Fehler von Supabase/Postgres in verständliches Deutsch übersetzen.
// Die Codes sind Postgres-Fehlernummern (z. B. 23505 = "gibt es schon").
// Seit Phase 4 speichert die App alles zuerst auf dem iPhone – fehlender
// Empfang ist deshalb kein Fehler mehr (siehe data.js / sync.js).
export function errorText(error) {
  switch (error?.code) {
    case '23503': return 'Diese Übung hat Trainings-Einträge. Du kannst sie nur archivieren.';
    case '23505': return 'Diese Übung ist schon in diesem Tag.';
    case '23514': return 'Ein Wert ist ungültig. Bitte die Eingaben prüfen.';
    case '22P02': return 'Nicht gefunden.';
  }
  return 'Das hat nicht geklappt. Bitte später erneut versuchen.';
}

// Farben für die Kästchen der Übersicht (A14). Die Farbwerte (hell/dunkel)
// stehen in app.css als --box-blue usw.; hier nur Name und Reihenfolge.
// Dieselben Namen erlaubt die Datenbank (Migration 7, settings.box_color).
export const BOX_COLORS = [
  { id: 'blue', name: 'Blau' },
  { id: 'green', name: 'Grün' },
  { id: 'teal', name: 'Türkis' },
  { id: 'indigo', name: 'Indigo' },
  { id: 'purple', name: 'Lila' },
  { id: 'pink', name: 'Pink' },
  { id: 'red', name: 'Rot' },
  { id: 'orange', name: 'Orange' },
];

// Sichere Links: nur eigene IDs (UUIDs) in Adressen einsetzen
export function href(...parts) {
  return '#/' + parts.map((p) => encodeURIComponent(p)).join('/');
}
