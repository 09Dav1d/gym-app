// Einstellungen → Widget (Phase 7): Anleitung + Widget-Code verwalten.
//
// Der Widget-Code ist der "Schlüssel" fürs Widget (siehe Migration 8):
//   • "Code erstellen" fragt die Datenbank nach einem neuen Zufalls-Code.
//     Sie speichert nur dessen Hash und gibt den Code EINMAL zurück.
//   • Die App zeigt ihn nur, solange diese Seite offen ist – danach ist er
//     nirgends mehr zu sehen (auch nicht in der App).
//   • Ein neuer Code ersetzt den alten, "Code löschen" schaltet das Widget ab.
//
// Anders als der Rest der App braucht diese Seite Internet: Der Code
// entsteht in der Datenbank, nicht auf dem iPhone.
//
// "Skript kopieren" holt widget/gym-widget.js direkt von GitHub und legt
// es in die Zwischenablage. Das Skript wird schon beim Öffnen der Seite
// geladen: iOS erlaubt das Kopieren nur direkt beim Antippen, nicht erst
// nach einer Wartezeit.

import { supabase } from '../supabase.js';
import { esc, icon, toast } from '../ui.js';
import { navbar } from './common.js';

const SCRIPT_URL = 'https://raw.githubusercontent.com/09Dav1d/gym-app/main/widget/gym-widget.js';
const APP_STORE_URL = 'https://apps.apple.com/de/app/scriptable/id1405459188';

let script = null;          // Text des Widget-Skripts (oder null)
let freshCode = null;       // gerade erstellter Code – nur solange die Seite offen ist

export async function renderWidgetSetup(page) {
  freshCode = null;
  page.innerHTML = `
    ${navbar({ back: '#/einstellungen', backLabel: 'Einstellungen', title: 'Widget' })}
    <p class="footnote left intro">Deine Gym-Tage auf dem Home- oder Sperrbildschirm. Die Größe bestimmt die Ansicht: klein und Sperrbildschirm zeigen den Monat, mittel die letzten 6 Monate, groß das ganze Jahr.</p>

    <p class="section-title">1. Scriptable laden</p>
    <div class="group">
      <a class="row row-link" href="${APP_STORE_URL}" target="_blank" rel="noopener">
        <span class="row-title">Scriptable im App Store</span>${icon('chevron')}
      </a>
    </div>
    <p class="footnote left">Kostenlos. Scriptable führt das Widget-Skript aus.</p>

    <p class="section-title">2. Skript kopieren</p>
    <div class="group">
      <button class="row row-button" id="copy-script" type="button" disabled>Skript wird geladen …</button>
    </div>
    <p class="footnote left">In Scriptable oben rechts auf + tippen, einfügen und oben als Namen „Gym“ eintragen.</p>

    <p class="section-title">3. Widget-Code</p>
    <div id="code-box"><div class="group"><div class="row"><span class="row-label">Lädt …</span></div></div></div>

    <p class="section-title">4. Widget hinzufügen</p>
    <div class="group steps">
      <p><strong>Home-Bildschirm:</strong> eine freie Stelle gedrückt halten → Bearbeiten → Widget hinzufügen → Scriptable → Größe wählen. Danach das Widget gedrückt halten → Widget bearbeiten → Script: Gym.</p>
      <p><strong>Sperrbildschirm:</strong> Sperrbildschirm gedrückt halten → Anpassen → Sperrbildschirm → Feld unter der Uhr antippen → Scriptable (rechteckig). Dann das Widget antippen → Script: Gym.</p>
    </div>
    <p class="footnote left">Das Widget aktualisiert sich von selbst, wann genau entscheidet iOS (meist alle 15–60 Minuten).</p>

    <p class="section-title">5. Erinnerung (optional)</p>
    <div class="group steps">
      <p>In der Gym-App unter <strong>Einstellungen → Erinnerung</strong> einschalten und die Uhrzeit wählen. Dann das Skript „Gym“ in Scriptable <strong>einmal antippen</strong> und Mitteilungen erlauben.</p>
      <p>Danach plant das Widget die Erinnerungen bei jedem Neuladen selbst (immer für die nächsten 14 Tage). Änderungen an Uhrzeit oder Plan kommen also mit dem nächsten Neuladen an.</p>
    </div>
  `;

  setupScriptButton(page.querySelector('#copy-script'));
  await showCode(page.querySelector('#code-box'));
}


// ---------------------------------------------------------------------
// 2. Skript kopieren
// ---------------------------------------------------------------------

async function setupScriptButton(button) {
  try {
    if (!script) {
      const res = await fetch(SCRIPT_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      script = await res.text();
    }
    button.disabled = false;
    button.textContent = 'Skript kopieren';
  } catch {
    button.textContent = 'Skript nicht erreichbar – Internet?';
    return;
  }
  button.addEventListener('click', () => copy(script, 'Skript kopiert'));
}

function copy(text, done) {
  navigator.clipboard.writeText(text).then(
    () => toast(done),
    () => toast('Kopieren hat nicht geklappt.'),
  );
}


// ---------------------------------------------------------------------
// 3. Widget-Code
// ---------------------------------------------------------------------

async function showCode(box) {
  const { data: since, error } = await supabase.rpc('widget_token_created_at');
  if (error) {
    box.innerHTML = `
      <div class="group"><div class="row"><span class="row-label">Keine Verbindung</span></div></div>
      <p class="footnote left">Für den Widget-Code braucht die App Internet.</p>`;
    return;
  }

  const status = freshCode ? 'Neu erstellt'
    : since ? `Aktiv seit ${new Date(since).toLocaleDateString('de-DE')}` : 'Noch kein Code';

  box.innerHTML = `
    <div class="group">
      <div class="row">
        <span class="row-label">Status</span>
        <span class="row-value">${esc(status)}</span>
      </div>
      ${freshCode ? `
        <div class="row code-row"><code class="widget-code">${esc(freshCode)}</code></div>
        <button class="row row-button strong" id="copy-code" type="button">Code kopieren</button>` : ''}
      <button class="row row-button" id="create-code" type="button">${since ? 'Neuen Code erstellen' : 'Code erstellen'}</button>
      ${since ? '<button class="row row-button destructive" id="delete-code" type="button">Code löschen</button>' : ''}
    </div>
    <p class="footnote left">${freshCode
      ? 'Kopieren, dann das Skript „Gym“ in Scriptable einmal antippen und den Code einfügen. Der Code wird nur jetzt angezeigt.'
      : 'Der Code verbindet das Widget mit deinen Gym-Tagen. Das Widget sieht nur, an welchen Tagen du trainiert hast, und für die Erinnerung Namen und Wochentage deiner Plan-Tage – keine Gewichte, keine Übungen.'}</p>`;

  box.querySelector('#copy-code')?.addEventListener('click', () => copy(freshCode, 'Code kopiert'));

  box.querySelector('#create-code').addEventListener('click', async () => {
    if (since && !confirm('Neuen Code erstellen?\n\nDer alte Code funktioniert dann nicht mehr – das Widget braucht den neuen.')) return;
    const { data, error: err } = await supabase.rpc('create_widget_token');
    if (err) return toast('Das hat nicht geklappt. Bitte mit Internet erneut versuchen.');
    freshCode = data;
    showCode(box);
  });

  box.querySelector('#delete-code')?.addEventListener('click', async () => {
    if (!confirm('Code löschen?\n\nDas Widget zeigt danach keine Gym-Tage mehr, bis du einen neuen Code erstellst.')) return;
    const { error: err } = await supabase.rpc('delete_widget_token');
    if (err) return toast('Das hat nicht geklappt. Bitte mit Internet erneut versuchen.');
    freshCode = null;
    toast('Code gelöscht');
    showCode(box);
  });
}
