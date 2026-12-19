// Einstellungen → Gemeinsame Übersicht (A10)
//
// Drei Zustände:
//   1. Noch nicht geteilt  → E-Mail + Name eintragen, "Teilen"
//   2. Du hast geteilt, die andere Person noch nicht → "Wartet auf …"
//   3. Beide haben geteilt → aktiv: in der Übersicht gibt es "Gemeinsam"
// In 2 und 3: Name ändern, beide Farben wählen, Teilen beenden.
//
// Teilen starten/beenden braucht Internet (die Freigabe liegt in der
// Datenbank, nicht nur auf dem iPhone). Name und Farben sind normale
// Einstellungen und gehen auch offline.

import { esc, toast, BOX_COLORS } from '../ui.js';
import { navbar } from './common.js';
import * as db from '../data.js';
import * as sharing from '../sharing.js';

export async function renderShare(page) {
  page.innerHTML = `
    ${navbar({ back: '#/einstellungen', backLabel: 'Einstellungen', title: 'Gemeinsam' })}
    <p class="footnote left intro">Eure Gym-Tage zusammen in einer Jahresansicht, in zwei Farben – Tage, an denen ihr beide da wart, in der Mischfarbe. Geteilt werden nur die Tage, an denen ihr trainiert habt: keine Gewichte, keine Übungen, kein Plan.</p>
    <div id="share-box"><div class="group"><div class="row"><span class="row-label">Lädt …</span></div></div></div>`;
  await show(page.querySelector('#share-box'));
}

async function show(box) {
  // Frischer Stand vom Server; ohne Empfang der zuletzt bekannte
  const { status } = await sharing.refreshStatus();
  const settings = await db.getSettings();
  if (status) shared(box, status, settings);
  else form(box, settings);
}


// ---------------------------------------------------------------------
// 1. Noch nicht geteilt
// ---------------------------------------------------------------------

function form(box, settings) {
  box.innerHTML = `
    <form id="share-form" novalidate>
      <div class="group">
        <label class="row">
          <span class="row-label">E-Mail</span>
          <input type="email" name="email" placeholder="name@beispiel.de" autocomplete="off"
                 autocapitalize="off" spellcheck="false" required>
        </label>
        <label class="row">
          <span class="row-label">Name</span>
          <input name="name" maxlength="30" placeholder="z. B. Vorname" value="${esc(settings.partner_name ?? '')}">
        </label>
      </div>
      <p class="error" id="share-error" role="alert" hidden></p>
      <div class="group">
        <button class="row row-button strong" type="submit">Teilen</button>
      </div>
    </form>
    <p class="footnote left">E-Mail-Adresse des Kontos der anderen Person. Der Name erscheint nur bei dir (Legende in der Übersicht). Die andere Person trägt in ihrer Gym-App deine E-Mail-Adresse ein – sobald ihr beide geteilt habt, erscheint in der Übersicht der Reiter „Gemeinsam“.</p>`;

  const formEl = box.querySelector('#share-form');
  const errorEl = box.querySelector('#share-error');
  const fail = (text) => { errorEl.textContent = text; errorEl.hidden = false; };

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;
    const email = formEl.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Bitte eine gültige E-Mail-Adresse eingeben.');
    const button = formEl.querySelector('button');
    button.disabled = true;
    try {
      const ok = await sharing.share(email);
      if (!ok) return fail('Zu dieser E-Mail gibt es kein anderes Konto.');
      await db.setPartnerName(formEl.name.value);
      toast('Geteilt');
      show(box);
    } catch {
      fail('Das hat nicht geklappt. Bitte mit Internet erneut versuchen.');
    } finally {
      button.disabled = false;
    }
  });
}


// ---------------------------------------------------------------------
// 2./3. Geteilt (wartet oder aktiv)
// ---------------------------------------------------------------------

function shared(box, status, settings) {
  const name = settings.partner_name || 'Partner';
  box.innerHTML = `
    <div class="group">
      <div class="row">
        <span class="row-label">Mit</span>
        <span class="row-value">${esc(status.partnerEmail)}</span>
      </div>
      <div class="row">
        <span class="row-label">Status</span>
        <span class="row-value">${status.mutual ? 'Aktiv' : `Wartet auf ${esc(name)}`}</span>
      </div>
    </div>
    <p class="footnote left">${status.mutual
      ? 'In der Übersicht gibt es jetzt den Reiter „Gemeinsam“.'
      : `${esc(name)} muss in der Gym-App unter Einstellungen → Gemeinsame Übersicht deine E-Mail-Adresse eintragen.`}</p>

    <p class="section-title">Name</p>
    <div class="group">
      <label class="row">
        <span class="row-label">Name</span>
        <input id="partner-name" maxlength="30" placeholder="Partner" value="${esc(settings.partner_name ?? '')}">
      </label>
    </div>
    <p class="footnote left">Nur für die Legende in der Übersicht – nur du siehst ihn.</p>

    <p class="section-title">Farben</p>
    <div class="group">
      <div class="row"><span class="row-title">Deine Farbe</span></div>
      ${swatches('own', 'Deine Farbe')}
      <div class="row"><span class="row-title" id="partner-color-label">Farbe von ${esc(name)}</span></div>
      ${swatches('partner', `Farbe von ${name}`)}
      <div class="row legend-row" aria-hidden="true">
        <span class="legend">
          <span class="legend-item"><span class="legend-dot mine"></span>Du</span>
          <span class="legend-item"><span class="legend-dot theirs"></span><span id="legend-name">${esc(name)}</span></span>
          <span class="legend-item"><span class="legend-dot both"></span>Beide</span>
        </span>
      </div>
    </div>
    <p class="footnote left">Deine Farbe gilt auch für Monat und Jahr. Wählst du die Farbe der anderen Seite, tauschen die beiden.</p>

    <div class="group">
      <button class="row row-button destructive" id="unshare" type="button">Teilen beenden</button>
    </div>`;

  // Name: beim Verlassen des Felds speichern
  const nameInput = box.querySelector('#partner-name');
  nameInput.addEventListener('change', async () => {
    try {
      await db.setPartnerName(nameInput.value);
    } catch {
      toast('Speichern hat nicht geklappt.');
    }
    const shown = nameInput.value.trim() || 'Partner';
    box.querySelector('#legend-name').textContent = shown;
    box.querySelector('#partner-color-label').textContent = `Farbe von ${shown}`;
  });

  // Farben: antippen → sofort übernehmen (bei gleicher Farbe tauschen)
  const mark = ({ box_color, partner_color }) => {
    document.documentElement.dataset.box = box_color;
    document.documentElement.dataset.partner = partner_color;
    for (const [id, value] of [['own', box_color], ['partner', partner_color]]) {
      for (const b of box.querySelector(`#swatches-${id}`).children) {
        b.setAttribute('aria-checked', String(b.dataset.color === value));
      }
    }
  };
  mark(settings);
  for (const [id, save] of [['own', db.setBoxColor], ['partner', db.setPartnerColor]]) {
    box.querySelector(`#swatches-${id}`).addEventListener('click', async (e) => {
      const color = e.target.closest('button')?.dataset.color;
      if (!color) return;
      try {
        await save(color);
      } catch {
        toast('Speichern hat nicht geklappt.');
      }
      mark(await db.getSettings());
    });
  }

  box.querySelector('#unshare').addEventListener('click', async () => {
    if (!confirm(`Teilen beenden?\n\nDie gemeinsame Übersicht verschwindet bei dir und bei ${name}.`)) return;
    try {
      await sharing.unshare();
      toast('Teilen beendet');
      show(box);
    } catch {
      toast('Das hat nicht geklappt. Bitte mit Internet erneut versuchen.');
    }
  });
}

// Farbkreise wie unter "Farbe der Kästchen"
function swatches(id, label) {
  return `
    <div class="swatches" id="swatches-${id}" role="radiogroup" aria-label="${esc(label)}">
      ${BOX_COLORS.map((c) => `
        <button type="button" class="swatch" role="radio" data-color="${c.id}"
                style="--swatch: var(--box-${c.id})" aria-label="${esc(c.name)}" aria-checked="false"></button>`).join('')}
    </div>`;
}
