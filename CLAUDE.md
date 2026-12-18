# Gym-App – Arbeitsanweisungen für Claude

Diese Datei wird bei jeder Sitzung automatisch geladen. Sie ist der Einstieg; der eigentliche Kontext steht in `docs/`.

## 1. Zuerst lesen (jede Sitzung, vor jeder Arbeit)

Lies in dieser Reihenfolge:

1. `docs/03-PLAN.md` – Phasen, aktueller Stand, nächster Schritt
2. `docs/05-OFFENE-FRAGEN.md` – was noch geklärt werden muss
3. `docs/04-ENTSCHEIDUNGEN.md` – was schon entschieden ist (nicht neu diskutieren)
4. `docs/01-PROJEKT.md` – Anforderungen des Nutzers (seine Worte)
5. `docs/02-ARCHITEKTUR.md` – Technik, Datenbank, Sicherheit
6. `docs/06-SQL-UEBUNGEN.md` – SQL-Lernaufgaben des Nutzers (Lösungen nicht vorsagen, nur Hinweise geben und prüfen)
7. `supabase/migrations/*.sql` – die Datenbank als Code (Quelle der Wahrheit)

Supabase-Projekt: „Gym App“, Ref `cbskkulpekuflylprfkt` (eu-central-1). Neue DB-Änderungen immer als neue Migration in `supabase/migrations/` **und** per Supabase-Connector `apply_migration` einspielen; danach `get_advisors` prüfen. Neue Tabellen: RLS an, `revoke all from anon, authenticated`, dann gezielt `grant`.

Nach jeder Arbeitseinheit: `03-PLAN.md` (Häkchen + Abschnitt „Aktueller Stand“) aktualisieren, neue Entscheidungen in `04-…`, neue Fragen in `05-…` eintragen.

## 2. Wer ist der Nutzer

- Lernt programmieren (Grundlagen vorhanden) – deshalb alles verständlich erklären.
- Arbeitet unter **Windows**, hat **keinen Mac**, iPhone als Zielgerät.
- Alles muss **komplett kostenlos** sein (kein Apple-Developer-Account, keine Abos).
- Sprache: **Deutsch**, verständlich erklären, Fachbegriffe kurz erklären.

## 3. Arbeitsregeln (vom Nutzer festgelegt)

1. **Nichts ausdenken – fragen.** Bei Unsicherheit über Anforderungen, Verhalten oder Design: fragen statt annehmen. Annahmen nie stillschweigend einbauen; offene Punkte in `05-OFFENE-FRAGEN.md` eintragen.
2. **Arbeitsmodus „Ich baue, du erklärst“.** Claude schreibt den Code und erklärt jeden Teil so, dass der Nutzer ihn versteht.
   - **Ausnahme SQL:** Der Nutzer will SQL lernen. Tabellen entwirft und erklärt Claude; ausgewählte Abfragen schreibt der Nutzer selbst mit Hinweisen (siehe Lernaufgaben in `03-PLAN.md`).
3. **Plugins und Tools aktiv nutzen**, wann immer sie das Ergebnis verbessern (siehe Abschnitt 4).
4. **Neue Plugins vorschlagen**, wenn ein anderes/zusätzliches Plugin ein besseres Ergebnis bringen würde – vorher fragen, nicht selbst installieren.
5. **Aufwandsstufe empfehlen:** Zu Beginn jeder Phase (bzw. jeder größeren Aufgabe) sagen, welche Stufe sinnvoll ist (siehe Abschnitt 5) – realistisch, nicht automatisch die höchste.

## 4. Verfügbare Plugins & Tools – wann einsetzen

| Werkzeug | Einsetzen für |
|---|---|
| **supabase**-Plugin (Skills: supabase, supabase-postgres-best-practices) | Jede Datenbank-Arbeit: Schema, RLS-Policies, Auth, Indexe |
| **Supabase-Connector** (MCP) | Projekt anlegen, Migrationen ausführen, Advisors (Sicherheits-/Performance-Checks) prüfen |
| **frontend-design**-Plugin | Jede Oberfläche der Web-App (Layout, Farben, iPhone-Gefühl) |
| **Context7** | Aktuelle Doku vor Code mit Bibliotheken: supabase-js, Scriptable, PWA/Service Worker |
| **Eingebauter Browser** | App in iPhone-Größe (375×812) testen, bevor der Nutzer sie aufs Handy holt |
| **dataviz**-Skill | Jahres-Heatmap und evtl. Diagramme |
| `/security-review`, `/code-review` | Vor Veröffentlichung und nach sicherheitsrelevanten Phasen |

## 5. Aufwandsstufen (Empfehlungs-Leitfaden)

Stufen in Claude Code: **niedrig (low) · mittel (medium) · hoch (high) · sehr hoch (xhigh) · max**.
„Ultra“ ist **keine** Aufwandsstufe, sondern `/code-review ultra`: ein kostenpflichtiges Multi-Agenten-Review in der Cloud – für diese private App normalerweise nicht nötig.

- **mittel**: Dokumentation, einfache UI-Seiten, Fragen klären
- **hoch**: Datenbank-Schema + Sicherheit (RLS), Steigerungs-Logik, Widget-Zugang, Fehlersuche
- **sehr hoch / max**: nur bei hartnäckigen Fehlern oder sicherheitskritischen Reviews

## 6. Projektstruktur (geplant)

```
Gym App/
├─ CLAUDE.md            ← diese Datei
├─ docs/                ← gesamter Kontext (immer lesen)
├─ supabase/migrations/ ← SQL-Dateien (Datenbank als Code)
├─ app/                 ← die Web-App (HTML, CSS, JS)
└─ widget/              ← Scriptable-Skript fürs iPhone-Widget
```

## 7. Harte Regeln

- Bei **jeder** Änderung an Dateien in `app/`: `VERSION` in `app/sw.js` erhöhen und neue Dateien in `APP_SHELL` eintragen – sonst sehen iPhones die alte Version.

- Das Repo ist **öffentlich** (GitHub Pages). Keine persönlichen Daten (E-Mail, Alter, Schule, echte Trainingsdaten) in Dateien schreiben. Commits laufen mit der GitHub-noreply-Adresse (lokal in `.git/config` gesetzt).
- **Niemals** Passwörter, den Supabase-`service_role`-Key oder andere Geheimnisse in Dateien schreiben oder committen. Nur der öffentliche `anon`/publishable Key darf in die App (der ist dafür gedacht; Schutz kommt über RLS).
- Jede Tabelle bekommt **Row Level Security**.
- Keine Funktionen bauen, die nicht in `01-PROJEKT.md` stehen oder vom Nutzer bestätigt wurden.
