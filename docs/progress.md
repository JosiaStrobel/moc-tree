# Fortschritt

_Aktueller Stand, wird nach jeder Arbeitssitzung aktualisiert. Details erledigter Schritte und ältere Sitzungsnotizen: `docs/history.md`._

## Überblick

- [x] Grundgerüst aus Preset (TypeScript, esbuild, ESLint, Vitest, i18n en/de, Einstellungen mit `schemaVersion`)
- [x] Konzept und offene Konzeptfragen geklärt (`docs/concept.md`)
- [x] Zeilenweises Frontmatter-Schreiben per `vault.process` (`processFrontMatter` verworfen)
- [x] Einstellungen (Ablageordner, verwaltete Ordner, Dateinamen-Schema, Struktur-Eigenschaft, Größe, Papierkorb-Tag, KI-Ordner, angezeigte Ordner; Settings-Schema 7)
- [x] Befehle „Neue Notiz“ / „Neue Ordner-Notiz“, mit Synonymen
- [x] Struktur-Index und Anbindung an den `metadataCache`
- [x] Seitenleiste „Struktur“ mit Markierungen, Symbolleiste, Suche, „Im Baum anzeigen“, ruhiger Optik
- [x] Kontextmenü (mit „Mehr …“), Aufklapp-Zustand pro Gerät gespeichert
- [x] Titel-Sync, dynamische Titelanzeige, `@@`-Vorschläge, „Titel ändern“, „Fehlende Titel ergänzen“
- [x] Einordnen: Drag & Drop (Desktop), Menü, „Hier ablegen“ (auch auf dem Tablet)
- [x] „Struktur prüfen“ (Duplikate, tote Links, Zyklen)
- [x] Papierkorb
- [x] Strukturdatei für KI-Werkzeuge (`.ai-context/moc-tree/structure.md` + `notes.md`, Git-tauglich, verschlankt)
- [x] Bereich „Ordner“ (echte Ordner nur lesend, alle Dateitypen, Einordnen daraus)
- [x] Schnittstelle für andere Plugins (`MocTreeApi` Version 1, `create_note`)
- [x] Tablet-Tests (Stand 2026-11-11)
- [x] Repo auf GitHub (`origin`)
- [x] „Hier ablegen“ oben und farbig, geteilte Ordnerzeile (rechtes Drittel öffnet die Notiz)
- [x] Start-MOC für eine feste Reihenfolge der obersten Ebene (6h, Settings-Schema 8, auch „Start-Ordner-Notiz anlegen“; in Obsidian getestet)
- [x] Farbakzent für Zweige (7a–7c, `moc-color`; in Obsidian getestet)
- [x] Verknüpfungen zu Ansichten (8a–8d, `moc-command`; in Obsidian getestet)
- [x] Suche erweitert (9a–9e: Wörter und Wortgruppen, ähnliche Treffer, Suche im Notiztext mit Fundstelle, Nähe-Regel, Sprung zur Fundstelle; in Obsidian getestet)
- [x] Eingebettete Ordner (10a–10d, `moc-folder`; in Obsidian getestet)
- [x] In Ordner suchen (11a–11b; in Obsidian getestet)

## Nächste Schritte

1. Farbakzent auf dem Tablet prüfen
2. Im echten Vault prüfen: Strukturdatei per Git teilen, nach Pull auf zweitem Gerät keine Änderung an der Datei
3. Brotkrumen: Pfad der aktiven Notiz unter dem Suchfeld, Glieder anklickbar
4. Veröffentlichen: Release 0.2.0 auf GitHub veröffentlicht, per BRAT getestet (ok). Offen: Einreichen über https://community.obsidian.md (neues Verfahren, kein PR an `obsidianmd/obsidian-releases` mehr; automatische Prüfung, Korrekturen nur per neuem Release mit höherer Version); danach Abschnitt Installation im README

## Offene Punkte und Ideen

- [ ] Strukturdatei im echten Vault prüfen: `structure.md` nur mit Ordnern (erwartet ca. 10 KB), danach im Skill `josias-notes` wieder „klein genug zum ganz Lesen“ eintragen
- [ ] Neuere Funktionen (Bereich „Ordner“, KI-Ordner, „Hier ablegen“ oben, geteilte Ordnerzeile) in Obsidian und auf dem Tablet prüfen
- [ ] Alten Pfad `.moc-tree/structure.md` im echten Vault von Hand löschen (wird nicht mehr geschrieben, bleibt aber liegen)
- Geplante Funktionen für später: `docs/concept.md`, Abschnitt „Später“

## Bekannte Probleme

- Wayland: Strg muss vor dem Ziehen gedrückt sein; während des Ziehens gedrückt wird es nicht erkannt (Chromium liefert dort keine Tastenzustände)
- Lesemodus aktualisiert Titel erst beim nächsten Rendern der Notiz; kein Hover-Vorschau-Popup für Titel-Links in der Live Preview
- Hinweis: `npm run dev` kann Zwischenstände bauen, während mehrere Dateien geändert werden; `t()` fällt deshalb auf Englisch bzw. den Schlüssel zurück, statt abzustürzen
- Drag & Drop nur am Desktop; auf Mobilgeräten Einordnen per Menü und „Hier ablegen“
- Umschalt-Klick (ganzer Unterbaum auf-/zuklappen) hat eine Obergrenze von 2000 Positionen
- `@codemirror/state` und `@codemirror/view` stehen in `devDependencies`; Versionen beim Update an die von `obsidian` angleichen (sonst Lint-Warnung)
- Verknüpfungen nutzen die interne API `app.commands` (`findCommand`, `executeCommandById`, `listCommands`), nach Obsidian-Updates prüfen. Rückfall: ohne API verhalten sich Verknüpfungen wie normale Notizen (Notice beim Klick), „Neue Verknüpfung“ ist ausgeblendet
- Datei-Aktionen: Obsidians Dateimenü-Einträge werden an Symbol und Abschnitt erkannt (Stand 1.15.1: `lucide-folder-tree` Move, `lucide-bookmark`, `lucide-picture-in-picture-2` neues Fenster, `lucide-arrow-up-right` im Abschnitt `system` erst Standard-App, dann Dateimanager, `lucide-folder-open` im Abschnitt `system` „Reveal file in navigation“, Abschnitt `info.copy`); ändert sich das, landen Einträge an anderer Stelle (harmlos). Jeder Eintrag wird dazu einmal probeweise aufgebaut. Interne APIs mit Rückfall: `Menu.setSectionSubmenu` (sonst flach), zum Wiederöffnen des „Move“-Untermenüs `Menu.items`, `MenuItem.submenu`/`titleEl` und `MenuItem.openSubmenu` bzw. `Menu.openSubmenu` (sonst nur das Hauptmenü), Core-Plugin `file-explorer` `revealInFolder` (Rückfall für „Reveal file in navigation“, falls Obsidian den Eintrag nicht liefert)
- Ältere Testnotizen mit Strich oder Buchstaben-Suffix im Dateinamen bleiben gültig; der Dateiname ist für die Struktur egal

## Notizen zur letzten Sitzung

- 2026-12-22 (5): Release 0.2.0 veröffentlicht und per BRAT getestet; Einreichen jetzt über community.obsidian.md (Eintrag angelegt, automatische Prüfung läuft). Seitenleiste „Struktur“ öffnet sich beim Einschalten des Plugins (`onUserEnable` in `src/main.ts`, Konzept 5); am PC getestet, kommt mit 0.2.1.

- 2026-12-22 (4): Release 0.2.0 vorbereitet: `LICENSE` auf den eigenen Namen (0-BSD bleibt), `version-bump.mjs` schreibt mit abschließendem Zeilenumbruch, Release-Workflow auf `actions/checkout@v7` / `setup-node@v7`. Version per `npm version 0.2.0`, Tag gepusht.

- 2026-12-22 (3): Screenshots ins README (`docs/images/tree.png`, `search.png`), dazu Punkt „Search in folder“ im Abschnitt Search. Standard-Ablageordner bleibt `Zettel` (auch im Englischen bekannt, nur ein Vorschlag; siehe Konzept).

- 2026-12-22 (3): Sprung zur Fundstelle (Konzept 9, 9e): Klick auf einen Text-Treffer oder ins Feld mit der Fundstelle öffnet die Notiz dort, im Editor ist der Bereich ausgewählt (`src/text_hit.ts`: Rückrechnung auf die Rohdatei, `text_hit_span` in `text_search.ts`; `src/open_text_hit.ts`). Build, Lint, Tests ok; in Obsidian und am Handy getestet.

- 2026-12-22 (2): README für die Veröffentlichung auf Englisch neu geschrieben (Nutzeranleitung, Properties, Strukturdatei für KI-Werkzeuge, API); die deutschen Abschnitte (Entwicklung, KI-Baustein) sind ersetzt, der Hinweis für KI steht im Skill `josias-notes`. Globale Regel: README von Obsidian-Plugins englisch, `docs/` deutsch. Offen vor einer Veröffentlichung: Screenshots, evtl. englischer Standard-Ablageordner statt `Zettel`, Abschnitt Installation erst nach Aufnahme in den Katalog (bis dahin BRAT). Danach: Lücke über dem fixierten Kopf der Seitenleiste behoben (Obsidians `padding-top` der `.view-content` schlug unsere Regel, Baumzeilen schienen darüber durch); Abstand trägt jetzt der Kopf. Am PC getestet.

- 2026-12-22: Textsuche liefert weniger Treffer (Konzept 9, „Weniger Treffer“): kurze Wörter (≤ 3 Buchstaben) nur als ganzes Wort, Suchwörter im Text höchstens 12 Wörter auseinander (`NEAR_WORDS`), Rückfall auf verteilte Treffer, wenn keine nahen; Fundstelle an der nahen Stelle (`src/text_search.ts`: `term_positions`, `near_start`). Im echten Vault ergab „Gott sei du mein Gott“ vorher 388 Notizen, mit der Regel nach Abschätzung etwa 5. Build, Lint, Tests ok; in Obsidian getestet. Danach: Schalter der Textsuche in die Symbolleiste (neben dem Suchfeld war er am Handy halb verdeckt), Knopf „Struktur prüfen“ entfernt (nur noch Befehl); am Handy getestet. Testnotizen in PluginDev unter „Textsuche-Test“ (`Zettel/20261222143000*.md`), mit „Auch im Text suchen“ erwartet (andere Notizen, z. B. Journal, können zusätzlich passen): `Gott sei du mein Gott` und `gott sei du` → „Nah: Psalm“, nicht „Kurze Wörter“; `Gott durch` → „Kurze Wörter“; `Lindenblüte Mühlrad` → „Weit: verteilt“ (Rückfall); `treu Herz` → „Nah: Psalm“, nicht „Weit: verteilt“; `Morgengebet früh` → „Morgengebet“ (Titel plus Text). Danach: Konzept 11 „In Ordner suchen“ abgestimmt, 11a umgesetzt (`src/search_scope.ts`: `branch_paths`, `scope_area`, `scoped_ancestors`; `build_search_filter` mit optionalem `scope`, `SearchFilter.scope`); noch ohne Oberfläche, daher nicht in Obsidian testbar. 11b: „Search in folder“ im Kontextmenü von Ordner-Notizen, eingebetteten Ordnern (sucht im echten Ordner) und echten Ordnern (`src/search_in_item.ts`), Zeile „In: … ✕“ unter dem Suchfeld und Platzhalter (`SearchBar.set_scope`, folgt Umbenennen), Bereich „Ordner“ und eingebettete Ordner über `ScopeArea` (`embed`, `file`, `section`). Build, Lint, Tests ok; in Obsidian getestet. `structure_view.ts` hat 300 Zeilen: beim nächsten größeren Umbau aufteilen.
