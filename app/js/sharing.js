// Gemeinsame Übersicht (A10): Gym-Tage mit einer anderen Person teilen.
//
// Die Regeln stehen in der Datenbank (Migration 3):
//   • share_gym_days(email)  "Ich zeige dieser Person meine Gym-Tage."
//   • my_day_shares()        An wen habe ICH freigegeben – und hat diese
//                            Person MIR auch freigegeben (mutual)?
//   • shared_gym_days(von, bis)  Gym-Tage der anderen Person – NUR wenn
//                            beide freigegeben haben, und NUR Datumswerte.
//   • Freigabe beenden = eigene Zeile in day_shares löschen (RLS erlaubt
//     nur die eigene).
//
// Anders als Plan und Trainings gehören diese Daten nicht dir allein –
// deshalb liegen sie nicht in der Warteschlange (offline ändern geht
// nicht). Damit die Übersicht trotzdem offline funktioniert, merkt sich
// die App den letzten Stand im lokalen Speicher (store.js → meta).

import { supabase } from './supabase.js';
import * as store from './store.js';

const STATUS_KEY = 'share';            // { partnerEmail, mutual } oder null
const DAYS_KEY = 'partnerDays';        // ["2026-11-02", …]

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);


// ---------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------

// Letzter bekannter Stand (sofort, auch offline)
export async function cachedStatus() {
  return (await store.getMeta(STATUS_KEY)) ?? null;
}

// Frischen Stand vom Server holen und merken.
// Gibt { status, changed } zurück; ohne Empfang den alten Stand.
export async function refreshStatus() {
  const old = await cachedStatus();
  const { data, error } = await supabase.rpc('my_day_shares');
  if (error) return { status: old, changed: false };
  // Im geschlossenen Kreis gibt es höchstens eine andere Person
  const row = data[0];
  const status = row ? { partnerEmail: row.partner_email, mutual: row.mutual } : null;
  await store.setMeta(STATUS_KEY, status);
  if (!status?.mutual) await store.setMeta(DAYS_KEY, []);
  return { status, changed: !same(old, status) };
}


// ---------------------------------------------------------------------
// Gym-Tage der anderen Person
// ---------------------------------------------------------------------

export async function cachedPartnerDays() {
  return new Set((await store.getMeta(DAYS_KEY)) ?? []);
}

// Alle Gym-Tage der anderen Person bis heute. Supabase liefert höchstens
// 1000 Zeilen pro Anfrage → seitenweise (range), wie beim Abgleich.
// Gibt { days: Set, changed } zurück; ohne Empfang den alten Stand.
export async function refreshPartnerDays() {
  const old = (await store.getMeta(DAYS_KEY)) ?? [];
  const today = new Date().toLocaleDateString('sv-SE');   // "2026-12-19" (Ortszeit)
  const PAGE = 1000;
  const days = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .rpc('shared_gym_days', { p_from: '2000-01-01', p_to: today })
      .range(from, from + PAGE - 1);
    if (error) return { days: new Set(old), changed: false };
    days.push(...data.map((r) => r.day));
    if (data.length < PAGE) break;
  }
  await store.setMeta(DAYS_KEY, days);
  return { days: new Set(days), changed: !same(old, days) };
}


// ---------------------------------------------------------------------
// Teilen starten / beenden (nur mit Internet)
// ---------------------------------------------------------------------

// true = freigegeben; false = kein Konto mit dieser E-Mail (oder die eigene)
export async function share(email) {
  const { data, error } = await supabase.rpc('share_gym_days', { partner_email: email });
  if (error) throw error;
  if (data) await refreshStatus();
  return data;
}

// Eigene Freigabe zurücknehmen. Danach ist die gemeinsame Ansicht bei
// BEIDEN weg (sie braucht ja beide Richtungen).
export async function unshare() {
  const userId = await store.getMeta('userId');
  const { error } = await supabase.from('day_shares').delete().eq('owner_id', userId);
  if (error) throw error;
  await store.setMeta(STATUS_KEY, null);
  await store.setMeta(DAYS_KEY, []);
}
