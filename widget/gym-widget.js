// =====================================================================
// Gym-Widget für Scriptable (Phase 7, Anforderung A7)
// ---------------------------------------------------------------------
// Zeigt deine Gym-Tage als Kästchen – wie die Übersicht in der App.
//   Klein           → aktueller Monat
//   Mittel          → letzte 6 Monate als Raster (Spalten = Wochen)
//   Groß            → ganzes Jahr als 12 kleine Monatskalender
//   Sperrbildschirm → aktueller Monat (rechteckig)
//
// Außerdem (Phase 8, A8): Gym-Erinnerung als Mitteilung an Plan-Tagen.
// Bei jedem Neuladen plant das Widget die Mitteilungen der nächsten 14 Tage
// neu – ohne die Tage, an denen du schon trainiert hast.
//
// Einrichten (Anleitung auch in der App: Einstellungen → Widget):
//   1. Dieses Skript in Scriptable einfügen, Name "Gym".
//   2. In der Gym-App einen Widget-Code erstellen und kopieren.
//   3. Skript in Scriptable einmal starten → Code einfügen.
//   4. Widget auf dem Home- oder Sperrbildschirm hinzufügen → Script: Gym.
//
// Sicherheit:
//   • Der Code liegt nur im Schlüsselbund (Keychain) dieses iPhones –
//     nicht im Skript. Das Skript selbst enthält nichts Geheimes.
//   • Mit dem Code liefert die Datenbank NUR die Daten deiner Gym-Tage und
//     die Kästchen-Farbe (Funktion widget_data, Migration 8) sowie
//     Erinnerungs-Uhrzeit + Namen/Wochentage der Plan-Tage
//     (Funktion widget_reminders, Migration 9).
//   • Der Schlüssel unten ist der öffentliche "publishable key" – derselbe
//     wie in der App. Er ist dafür gedacht, öffentlich zu sein.
//
// Ohne Empfang zeigt das Widget den zuletzt geladenen Stand.
// =====================================================================

const SUPABASE_URL = 'https://cbskkulpekuflylprfkt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_09oIO0osX11JuMUR8B_N_A_srbdOc9U';
const KEYCHAIN_KEY = 'gym-widget-code';
const CACHE_FILE = 'gym-widget-cache.json';

// Erinnerungen (Phase 8)
const REMINDER_PREFIX = 'gym-reminder-';    // + Datum, z. B. gym-reminder-2026-12-22
const REMINDER_DAYS = 14;                   // so weit im Voraus planen
const REMINDER_TITLE = 'Zeit fürs Gym! 💪';

// Kästchen-Farben (Namen wie in der App, settings.box_color).
// Ein gezeichnetes Bild behält seine Farbe, auch wenn das iPhone zwischen
// hell und dunkel wechselt. Deshalb je EIN Farbton, der auf beiden
// Hintergründen funktioniert (nachgerechnet: Kontrast zu einem leeren
// Kästchen ≈ 3:1 oder mehr, hell und dunkel).
const BOX_COLORS = {
  blue: '#0a7cff',
  green: '#1e9a42',
  teal: '#088fa8',
  indigo: '#6e6cf0',
  purple: '#b455e6',
  pink: '#ff2d55',
  red: '#ff3b30',
  orange: '#e06500',
};

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli',
                'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

// Texte und Hintergrund dürfen "dynamisch" sein (wechseln mit hell/dunkel)
const TEXT = Color.dynamic(new Color('#000000'), new Color('#ffffff'));
const TEXT_2 = Color.dynamic(new Color('#3c3c43', 0.6), new Color('#ebebf5', 0.6));
const BACKGROUND = Color.dynamic(new Color('#ffffff'), new Color('#1c1c1e'));


// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------

async function main() {
  if (config.runsInWidget) {
    Script.setWidget(await buildWidget(config.widgetFamily, true));
  } else {
    await appMenu();               // in Scriptable selbst gestartet
  }
  Script.complete();
}


// ---------------------------------------------------------------------
// Menü in Scriptable: Code eingeben, Vorschau ansehen
// ---------------------------------------------------------------------

async function appMenu() {
  if (!Keychain.contains(KEYCHAIN_KEY)) {
    const ok = await askCode();
    if (!ok) return;
  }
  // Erinnerungen gleich hier planen: Beim ersten Mal fragt iOS dabei, ob
  // Scriptable Mitteilungen schicken darf (im Widget ginge das nicht).
  await syncReminders(await loadData(new Date().getFullYear()));
  for (;;) {
    const menu = new Alert();
    menu.title = 'Gym-Widget';
    menu.message = 'Code ist gespeichert. Füge das Widget auf dem Home- oder Sperrbildschirm hinzu (Script: Gym).\n\n'
      + await reminderStatus();
    menu.addAction('Vorschau: Klein (Monat)');
    menu.addAction('Vorschau: Mittel (6 Monate)');
    menu.addAction('Vorschau: Groß (Jahr)');
    menu.addAction('Vorschau: Sperrbildschirm');
    menu.addAction('Test-Mitteilung (in 5 Sekunden)');
    menu.addAction('Neuen Code eingeben');
    menu.addDestructiveAction('Code von diesem iPhone entfernen');
    menu.addCancelAction('Fertig');
    const choice = await menu.presentSheet();
    if (choice === -1) return;
    if (choice === 0) await (await buildWidget('small')).presentSmall();
    if (choice === 1) await (await buildWidget('medium')).presentMedium();
    if (choice === 2) await (await buildWidget('large')).presentLarge();
    if (choice === 3) await (await buildWidget('accessoryRectangular')).presentAccessoryRectangular();
    if (choice === 4) await testNotification();
    if (choice === 5) await askCode();
    if (choice === 6) {
      Keychain.remove(KEYCHAIN_KEY);
      deleteCache();
      await removeReminders();
      return;
    }
  }
}

// Code abfragen, prüfen (einmal laden) und im Schlüsselbund speichern
async function askCode() {
  const alert = new Alert();
  alert.title = 'Widget-Code';
  alert.message = 'In der Gym-App: Einstellungen → Widget → Code erstellen → Code kopieren. Dann hier einfügen.';
  alert.addTextField('gym_…');
  alert.addAction('Speichern');
  alert.addCancelAction('Abbrechen');
  if (await alert.presentAlert() === -1) return false;

  const code = alert.textFieldValue(0).trim();
  if (!/^gym_[0-9a-f]{64}$/.test(code)) {
    await message('Das ist kein gültiger Code', 'Ein Widget-Code beginnt mit „gym_“ und hat danach 64 Zeichen. Bitte in der App erneut kopieren.');
    return false;
  }
  try {
    const data = await fetchData(code, new Date().getFullYear());
    if (!data) {
      await message('Code ungültig', 'Dieser Code ist nicht (mehr) gültig. Erstelle in der App einen neuen.');
      return false;
    }
  } catch {
    await message('Keine Verbindung', 'Der Code konnte nicht geprüft werden. Bitte mit Internet erneut versuchen.');
    return false;
  }
  Keychain.set(KEYCHAIN_KEY, code);
  deleteCache();
  return true;
}

async function message(title, text) {
  const a = new Alert();
  a.title = title;
  a.message = text;
  a.addAction('OK');
  await a.presentAlert();
}


// ---------------------------------------------------------------------
// Daten laden (mit Zwischenspeicher für "kein Empfang")
// ---------------------------------------------------------------------

// Ruft die SQL-Funktion widget_data auf. Antwort:
//   null                           → Code ungültig
//   { color: 'blue', days: [...] } → alles gut
// Kein Empfang → Fehler (throw)
function fetchData(code, year) {
  return rpc('widget_data', { p_token: code, p_year: year });
}

// Ruft eine SQL-Funktion der Datenbank auf ("remote procedure call")
async function rpc(name, body) {
  const req = new Request(`${SUPABASE_URL}/rest/v1/rpc/${name}`);
  req.method = 'POST';
  // Neue Supabase-Schlüssel gehören NUR in die Kopfzeile "apikey"
  // (nicht als "Authorization: Bearer"). Die Anfrage läuft dann als "anon".
  req.headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  req.body = JSON.stringify(body);
  req.timeoutInterval = 15;
  const json = await req.loadJSON();
  if (req.response.statusCode !== 200) throw new Error(`HTTP ${req.response.statusCode}`);
  return json;
}

function cachePath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), CACHE_FILE);
}

function deleteCache() {
  const fm = FileManager.local();
  if (fm.fileExists(cachePath())) fm.remove(cachePath());
}

// Lädt dieses UND das vorige Jahr: Das mittlere Widget zeigt die letzten
// 6 Monate, die von Januar bis Mai ins Vorjahr reichen.
// Ergebnis: { state: 'ok' | 'offline' | 'nocode' | 'invalid' | 'error', color, days: Set }
async function loadData(year) {
  if (!Keychain.contains(KEYCHAIN_KEY)) return { state: 'nocode' };
  const code = Keychain.get(KEYCHAIN_KEY);
  const fm = FileManager.local();
  try {
    const [data, before] = await Promise.all([fetchData(code, year), fetchData(code, year - 1)]);
    if (!data || !before) return { state: 'invalid' };
    const days = [...before.days, ...data.days];
    fm.writeString(cachePath(), JSON.stringify({ year, color: data.color, days }));
    return { state: 'ok', code, color: data.color, days: new Set(days) };
  } catch {
    // Kein Empfang: letzten Stand zeigen (wenn er zum Jahr passt)
    if (fm.fileExists(cachePath())) {
      const cached = JSON.parse(fm.readString(cachePath()));
      if (cached.year === year) return { state: 'offline', color: cached.color, days: new Set(cached.days) };
    }
    return { state: 'error' };
  }
}


// ---------------------------------------------------------------------
// Widget bauen
// ---------------------------------------------------------------------

// reminders = true: danach auch die Erinnerungen neu planen
async function buildWidget(family, reminders = false) {
  const now = new Date();
  const data = await loadData(now.getFullYear());
  if (reminders) await syncReminders(data);
  const lock = family === 'accessoryRectangular' || family === 'accessoryInline' || family === 'accessoryCircular';

  const w = new ListWidget();
  if (!lock) w.backgroundColor = BACKGROUND;
  // Frühestens in 30 Minuten neu laden (wann genau, entscheidet iOS)
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  if (data.state === 'nocode' || data.state === 'invalid' || data.state === 'error') {
    const texts = {
      nocode: ['Gym', 'Skript in Scriptable einmal öffnen und den Widget-Code eingeben.'],
      invalid: ['Code ungültig', 'In der Gym-App unter Einstellungen → Widget einen neuen Code erstellen.'],
      error: ['Keine Verbindung', 'Das Widget lädt, sobald wieder Internet da ist.'],
    }[data.state];
    errorView(w, texts, lock);
    return w;
  }

  // Farben fürs Zeichnen. Sperrbildschirm: iOS färbt alles selbst ein –
  // dort zählt nur hell/durchsichtig, deshalb Weiß mit Transparenz.
  const palette = lock
    ? { gym: new Color('#ffffff'), empty: new Color('#ffffff', 0.28), future: new Color('#ffffff', 0.1), ring: new Color('#ffffff') }
    : { gym: new Color(BOX_COLORS[data.color] ?? BOX_COLORS.blue), empty: new Color('#8e8e93', 0.16),
        future: new Color('#8e8e93', 0.07), ring: new Color('#8e8e93', 0.9) };
  const ctx = { now, today: iso(now.getFullYear(), now.getMonth(), now.getDate()), days: data.days, palette,
                offline: data.state === 'offline' };

  if (lock) lockView(w, ctx);
  else if (family === 'small') smallView(w, ctx);
  else if (family === 'medium') mediumView(w, ctx);
  else largeView(w, ctx);
  return w;
}

function errorView(w, [title, text], lock) {
  w.setPadding(12, 14, 12, 14);
  const t = w.addText(title);
  t.font = Font.boldSystemFont(lock ? 13 : 15);
  if (!lock) t.textColor = TEXT;
  w.addSpacer(4);
  const s = w.addText(text);
  s.font = Font.systemFont(lock ? 11 : 12);
  s.minimumScaleFactor = 0.7;
  if (!lock) s.textColor = TEXT_2;
  w.addSpacer();
}

// Kopfzeile: Titel links, Anzahl rechts (oder darunter)
// below = true: Anzahl unter dem Titel (kleines Widget). Der äußere Stapel
// mit Abstand rechts sorgt dafür, dass alles links steht.
function addHeader(w, title, count, offline, below = false) {
  const row = w.addStack();
  row.centerAlignContent();
  const head = below ? row.addStack() : row;
  if (below) head.layoutVertically();
  const t = head.addText(title);
  t.font = Font.boldSystemFont(15);
  t.textColor = TEXT;
  t.lineLimit = 1;
  if (!below) row.addSpacer();
  const c = head.addText(countText(count) + (offline ? ' · offline' : ''));
  c.font = Font.systemFont(12);
  c.textColor = TEXT_2;
  c.lineLimit = 1;
  c.minimumScaleFactor = 0.8;
  if (below) row.addSpacer();
}

function smallView(w, ctx) {
  const y = ctx.now.getFullYear();
  const m = ctx.now.getMonth();
  w.setPadding(14, 14, 14, 14);
  addHeader(w, MONTHS[m], monthCount(ctx, y, m), ctx.offline, true);
  w.addSpacer();
  addImage(w, monthImage(ctx, y, m, 12.5, 2.6, 3.5));   // 6 Zeilen à 15 pt passen unter die Kopfzeile
}

// Mittel: die letzten 6 Monate (dieser + 5 davor), Spalten = Wochen.
// Ganzes Jahr wäre zu klein (53 Spalten → Kästchen nur ~5 pt, iPhone-Test
// 19.12.); mit ~27 Spalten werden sie etwa doppelt so groß.
function mediumView(w, ctx) {
  const start = new Date(ctx.now.getFullYear(), ctx.now.getMonth() - 5, 1);
  const end = new Date(ctx.now.getFullYear(), ctx.now.getMonth() + 1, 0);   // letzter Tag dieses Monats
  w.setPadding(14, 16, 14, 16);
  addHeader(w, `${MONTHS_SHORT[start.getMonth()]} – ${MONTHS_SHORT[end.getMonth()]}`,
            rangeCount(ctx, start, end), ctx.offline);
  w.addSpacer();
  addImage(w, weeksImage(ctx, start, end));
  w.addSpacer();
}

function largeView(w, ctx) {
  const y = ctx.now.getFullYear();
  w.setPadding(16, 16, 16, 16);
  addHeader(w, String(y), yearCount(ctx, y), ctx.offline);
  w.addSpacer();
  addImage(w, yearImage(ctx, y));
  w.addSpacer();
}

// Sperrbildschirm: links Monat + Zahl, rechts das Raster
function lockView(w, ctx) {
  const y = ctx.now.getFullYear();
  const m = ctx.now.getMonth();
  w.setPadding(0, 0, 0, 0);
  const row = w.addStack();
  row.centerAlignContent();
  const left = row.addStack();
  left.layoutVertically();
  const name = left.addText(MONTHS_SHORT[m]);
  name.font = Font.semiboldSystemFont(12);
  const n = left.addText(String(monthCount(ctx, y, m)));
  n.font = Font.boldRoundedSystemFont(26);
  const unit = left.addText('Gym-Tage');
  unit.font = Font.systemFont(10);
  unit.lineLimit = 1;
  unit.minimumScaleFactor = 0.8;
  row.addSpacer(8);
  const image = monthImage(ctx, y, m, 9, 2, 2);
  row.addImage(image).imageSize = image.size;     // feste Größe, nicht strecken
}

function addImage(w, image) {
  const row = w.addStack();
  row.addSpacer();
  const img = row.addImage(image);
  img.resizable = true;
  row.addSpacer();
}


// ---------------------------------------------------------------------
// Erinnerungen (Phase 8, A8)
// ---------------------------------------------------------------------
// Warum nicht einfach "jeden Dienstag 17:00" (setWeeklyTrigger)?
// Weil die Erinnerung wegfallen soll, wenn du an dem Tag schon trainiert
// hast (Entscheidung 19.12.). Eine wöchentliche Wiederholung kann iOS nicht
// für einen einzelnen Tag aussetzen. Darum plant das Widget jede Erinnerung
// einzeln mit festem Datum – immer für die nächsten 14 Tage. Lädt das
// Widget mal länger nicht, kommen die schon geplanten trotzdem.
//
// Jede Erinnerung hat eine Kennung mit Datum ("gym-reminder-2026-12-22").
// Daran erkennt das Skript seine eigenen Mitteilungen wieder und kann sie
// gezielt ändern oder löschen.

// Nach dem Laden der Gym-Tage: Erinnerungen an den Stand anpassen
async function syncReminders(data) {
  try {
    if (data.state === 'nocode' || data.state === 'invalid') {
      await removeReminders();                  // kein gültiger Code → keine Erinnerungen
      return;
    }
    if (data.state !== 'ok') return;            // kein Empfang → geplante bleiben, wie sie sind
    const info = await rpc('widget_reminders', { p_token: data.code });
    if (!info) return removeReminders();
    await scheduleReminders(plannedReminders(info, data.days, new Date()));
  } catch (e) {
    console.log(`Erinnerungen nicht aktualisiert: ${e}`);   // Widget trotzdem zeigen
  }
}

// Welche Erinnerungen soll es geben? info = Antwort von widget_reminders:
//   { time: "17:30" | null, plan: [{ name: "Push", weekdays: [1, 4] }, …] }
function plannedReminders(info, gymDays, now) {
  if (!info.time) return [];                    // Erinnerung in der App ausgeschaltet
  const [hour, minute] = info.time.split(':').map(Number);
  const result = [];
  for (let i = 0; i < REMINDER_DAYS; i++) {
    // new Date rechnet Monatsenden und Sommer-/Winterzeit selbst richtig
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute);
    if (at <= now) continue;                    // heute schon vorbei
    const weekday = (at.getDay() + 6) % 7 + 1;  // JavaScript: 0 = So → ISO wie in der DB: 1 = Mo … 7 = So
    const names = info.plan.filter((d) => d.weekdays.includes(weekday)).map((d) => d.name);
    if (!names.length) continue;                // kein Plan-Tag
    const day = isoOf(at);
    if (gymDays.has(day)) continue;             // schon trainiert
    result.push({ id: REMINDER_PREFIX + day, date: at, body: `Heute ist ${joinNames(names)} dran.` });
  }
  return result;
}

// ["Push"] → "Push", ["Push", "Pull"] → "Push oder Pull", 3 → "A, B oder C"
function joinNames(names) {
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} oder ${names[names.length - 1]}`;
}

// Nur die eigenen Mitteilungen (andere Scriptable-Skripte nicht anfassen)
async function pendingReminders() {
  return (await Notification.allPending()).filter((n) => n.identifier?.startsWith(REMINDER_PREFIX));
}

// Geplante Mitteilungen an die Wunschliste anpassen:
//   nicht mehr gewünscht → löschen, neu oder geändert → (neu) planen,
//   unverändert → in Ruhe lassen.
async function scheduleReminders(wanted) {
  const pending = await pendingReminders();
  const wantedIds = new Set(wanted.map((w) => w.id));
  const stale = pending.map((n) => n.identifier).filter((id) => !wantedIds.has(id));
  if (stale.length) await Notification.removePending(stale);

  const byId = new Map(pending.map((n) => [n.identifier, n]));
  for (const w of wanted) {
    const old = byId.get(w.id);
    if (old && old.body === w.body && old.nextTriggerDate?.getTime() === w.date.getTime()) continue;
    const n = new Notification();
    n.identifier = w.id;                        // gleiche Kennung = ersetzt die alte
    n.threadIdentifier = 'gym-reminder';        // in der Mitteilungszentrale gruppiert
    n.title = REMINDER_TITLE;
    n.body = w.body;
    n.sound = 'default';
    n.setTriggerDate(w.date);
    await n.schedule();
  }
}

async function removeReminders() {
  const ids = (await pendingReminders()).map((n) => n.identifier);
  if (ids.length) await Notification.removePending(ids);
}

// Text fürs Menü: "Nächste Erinnerung: Di, 22.12. um 17:00 (3 geplant)"
async function reminderStatus() {
  const pending = (await pendingReminders())
    .filter((n) => n.nextTriggerDate)
    .sort((a, b) => a.nextTriggerDate - b.nextTriggerDate);
  if (!pending.length) {
    return 'Erinnerung: keine geplant. Einschalten in der Gym-App unter Einstellungen → Erinnerung (Plan-Tage brauchen Wochentage).';
  }
  const d = pending[0].nextTriggerDate;
  const when = d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `Nächste Erinnerung: ${when} um ${time} (${pending.length} geplant, nächste 14 Tage).`;
}

// Zum Ausprobieren: kommt die Mitteilung an? (Mitteilungen erlaubt? Ton?)
// Nach dem Antippen Scriptable schließen oder den Bildschirm sperren –
// solange Scriptable offen ist, zeigt iOS das Banner oft nicht.
async function testNotification() {
  const n = new Notification();
  n.identifier = 'gym-test';
  n.title = REMINDER_TITLE;
  n.body = 'Test: So sieht deine Gym-Erinnerung aus.';
  n.sound = 'default';
  n.setTriggerDate(new Date(Date.now() + 5000));
  await n.schedule();
  await message('Test geplant', 'Jetzt Scriptable schließen oder das iPhone sperren – in 5 Sekunden kommt die Mitteilung.');
}


// ---------------------------------------------------------------------
// Rechnen mit Daten
// ---------------------------------------------------------------------

const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const firstWeekday = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7;   // 0 = Montag
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const countText = (n) => (n === 1 ? '1 Gym-Tag' : `${n} Gym-Tage`);

function monthCount(ctx, y, m) {
  let n = 0;
  for (let d = 1; d <= daysInMonth(y, m); d++) if (ctx.days.has(iso(y, m, d))) n++;
  return n;
}

function yearCount(ctx, y) {
  return [...ctx.days].filter((s) => s.startsWith(`${y}-`)).length;
}

const isoOf = (d) => iso(d.getFullYear(), d.getMonth(), d.getDate());

function rangeCount(ctx, start, end) {
  const from = isoOf(start);
  const to = isoOf(end);
  return [...ctx.days].filter((s) => s >= from && s <= to).length;
}


// ---------------------------------------------------------------------
// Zeichnen (DrawContext = Zeichenfläche, ergibt ein Bild)
// ---------------------------------------------------------------------

function canvas(width, height) {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;               // durchsichtiger Hintergrund
  dc.respectScreenScale = true;    // gestochen scharf auf dem Retina-Display
  return dc;
}

// Ein Kästchen. date = "2026-12-19"
function cell(dc, ctx, x, y, size, radius, date) {
  const p = ctx.palette;
  const color = ctx.days.has(date) ? p.gym : date > ctx.today ? p.future : p.empty;
  const path = new Path();
  path.addRoundedRect(new Rect(x, y, size, size), radius, radius);
  dc.addPath(path);
  dc.setFillColor(color);
  dc.fillPath();
  if (date === ctx.today) {
    const ring = new Path();
    const r = Math.max(1, size * 0.12);
    ring.addRoundedRect(new Rect(x + r / 2, y + r / 2, size - r, size - r), radius, radius);
    dc.addPath(ring);
    dc.setStrokeColor(ctx.days.has(date) ? new Color('#ffffff', 0.9) : p.ring);
    dc.setLineWidth(r);
    dc.strokePath();
  }
}

// Ein Monat als Kalender: 7 Spalten (Mo–So), so viele Zeilen wie nötig
function monthImage(ctx, y, m, size, gap, radius) {
  const offset = firstWeekday(y, m);
  const rows = Math.ceil((offset + daysInMonth(y, m)) / 7);
  const step = size + gap;
  const dc = canvas(7 * step - gap, rows * step - gap);
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    const i = offset + d - 1;
    cell(dc, ctx, (i % 7) * step, Math.floor(i / 7) * step, size, radius, iso(y, m, d));
  }
  return dc.getImage();
}

// Zeitraum als Raster: Spalten = Wochen, Zeilen = Mo–So (Mittel).
// Über der Spalte, in der ein Monat beginnt, steht sein Name.
function weeksImage(ctx, start, end) {
  const size = 10;
  const gap = 2.2;
  const step = size + gap;
  const labelH = 14;
  // Erste Spalte = Woche mit dem Start-Tag (beginnt am Montag davor)
  const lead = (start.getDay() + 6) % 7;
  const first = new Date(start.getFullYear(), start.getMonth(), start.getDate() - lead);
  const total = Math.round((end - first) / 864e5) + 1;
  const weeks = Math.ceil(total / 7);
  const dc = canvas(weeks * step - gap, labelH + 7 * step - gap);

  dc.setFont(Font.systemFont(10));
  dc.setTextColor(new Color('#8e8e93'));
  for (let i = 0; i < total; i++) {
    const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
    if (day < start) continue;                 // Tage vor dem Zeitraum leer lassen
    const col = Math.floor(i / 7);
    if (day.getDate() === 1) dc.drawText(MONTHS_SHORT[day.getMonth()], new Point(col * step, 0));
    cell(dc, ctx, col * step, labelH + (i % 7) * step, size, 2.5, isoOf(day));
  }
  return dc.getImage();
}

// Jahr als 12 kleine Monatskalender, 4 nebeneinander (Groß)
function yearImage(ctx, y) {
  const size = 8;
  const gap = 1.8;
  const step = size + gap;
  const miniW = 7 * step - gap;
  const labelH = 14;
  const miniH = labelH + 6 * step - gap;
  const colGap = 12;
  const rowGap = 10;
  const dc = canvas(4 * miniW + 3 * colGap, 3 * miniH + 2 * rowGap);
  dc.setFont(Font.semiboldSystemFont(10));
  dc.setTextColor(new Color('#8e8e93'));
  for (let m = 0; m < 12; m++) {
    const ox = (m % 4) * (miniW + colGap);
    const oy = Math.floor(m / 4) * (miniH + rowGap);
    dc.drawText(MONTHS_SHORT[m], new Point(ox, oy));
    const offset = firstWeekday(y, m);
    for (let d = 1; d <= daysInMonth(y, m); d++) {
      const i = offset + d - 1;
      cell(dc, ctx, ox + (i % 7) * step, oy + labelH + Math.floor(i / 7) * step, size, 2, iso(y, m, d));
    }
  }
  return dc.getImage();
}

await main();
