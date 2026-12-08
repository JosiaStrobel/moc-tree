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
- [x] Suche erweitert (9a–9d: Wörter und Wortgruppen, ähnliche Treffer, Suche im Notiztext mit Fundstelle; in Obsidian getestet)
- [x] Eingebettete Ordner (10a–10d, `moc-folder`; in Obsidian getestet)

## Nächste Schritte

1. Farbakzent auf dem Tablet prüfen
2. Im echten Vault prüfen: Strukturdatei per Git teilen, nach Pull auf zweitem Gerät keine Änderung an der Datei
3. Brotkrumen: Pfad der aktiven Notiz unter dem Suchfeld, Glieder anklickbar
4. README mit Nutzeranleitung, danach Version 0.2.0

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
- Datei-Aktionen: Obsidians Dateimenü-Einträge werden an Symbol und Abschnitt erkannt (Stand 1.15.1: `lucide-folder-tree` Move, `lucide-bookmark`, `lucide-picture-in-picture-2` neues Fenster, `lucide-arrow-up-right` im Abschnitt `system` erst Standard-App, dann Dateimanager, `lucide-folder-open` im Abschnitt `system` „Reveal file in navigation“, Abschnitt `info.copy`); ändert sich das, landen Einträge an anderer Stelle (harmlos). Jeder Eintrag wird dazu einmal probeweise aufgebaut. Interne APIs mit Rückfall: `Menu.setSectionSubmenu` (sonst flach), Core-Plugin `file-explorer` `revealInFolder` (Rückfall für „Reveal file in navigation“, falls Obsidian den Eintrag nicht liefert)
- Ältere Testnotizen mit Strich oder Buchstaben-Suffix im Dateinamen bleiben gültig; der Dateiname ist für die Struktur egal

## Notizen zur letzten Sitzung

- 2026-12-08 (6): Datei-Aktionen im Kontextmenü von Dateien (Bereich „Ordner“, Einbettungen, andere Dateien im Baum): Umbenennen (`src/rename_file_modal.ts`), Löschen (nutzt `delete_note`, entfernt auch aus Ordnerlisten), dazu Obsidians Dateimenü per `file-menu`-Event (Standard-App, Dateimanager, Pfad kopieren, „Transcribe“ von voice-notes …) ohne „Move file to“ und „Bookmark“ (erkannt am Symbol, `src/file_actions.ts`); eigener Dateimenü-Handler ignoriert Quelle `moc-tree`. In Obsidian getestet. Danach: Untermenüs „Open“ (Open, new window, new tab, default app) und „Show“ (Reveal in navigation, system explorer, Copy path), Einträge aus dem Event werden gesammelt und einsortiert. Untermenüs in Obsidian getestet; „Reveal file in navigation“ kommt jetzt von Obsidian (eigener nur als Rückfall), in Obsidian getestet.

- 2026-12-08 (5): „Also file in“ und Ziehen für alle Dateien im Bereich „Ordner“ und in eingebetteten Ordnern (auch PDF, Bild, Audio). Im Index `attachment` (Dateiname mit Endung, keine Markierungen „kein Titel“/„außerhalb“, nicht in der Textsuche), Symbol nach Dateityp (`src/attachment_icon.ts`), Kontextmenü ohne Titel, Umwandeln, Papierkorb. In Obsidian getestet.

- 2026-12-08 (4): Eingebettete Ordner im Konzept abgestimmt (Punkt 10) und 10a–10c umgesetzt: `src/note_folder.ts` (`moc-folder` lesen, `can_embed`; Tests), Art `embed` im Index, `src/tree_embeds.ts` (Ordnerbäume, Suchtreffer, „Reveal“, Anlegen), Zeilen des Bereichs „Ordner“ in `tree_folders.ts` wiederverwendbar (`FolderRows` mit Schlüssel-Präfix), `with_embed_hits` in `tree_find.ts` (Test), `build_note_content` nimmt beliebige Eigenschaften. Testdaten: Ordner „Einbettungen-Test“ (`Zettel/2026120821000000.md`). 10a–10c in Obsidian getestet. 10d: `src/embed_rename.ts` (Ordner-Umbenennung zieht `moc-folder` zeilenweise nach, `renamed_folder` mit Tests), Zeile zu `moc-folder` in `structure.md`; in Obsidian getestet.

- 2026-12-08 (3): Mobil bleibt das Kontextmenü nach „Move up“/„Move down“ offen (neu geöffnet mit lokal berechneter Reihenfolge, Verschiebungen laufen nacheinander). Auf dem Tablet getestet. Neu: „Darunter ablegen“ an jedem Eintrag in einem Ordner (`put_request` mit `below`, Tests; Konzept 6a). In Obsidian getestet.

- 2026-12-08 (2): Bereich „Ordner“: „+“ im Kopf fügt einen angezeigten Ordner hinzu, Kontextmenü eines obersten Ordners „Aus angezeigten Ordnern entfernen“ (Konzept 6f). In Obsidian getestet.

- 2026-12-08: Suche erweitern im Konzept abgestimmt (Punkt 9). `structure_view.ts` aufgeteilt: Zeilen (Rendern, Klicks, Öffnen) in `src/tree_entries.ts` (`TreeEntries`), View jetzt 236 Zeilen. 9a umgesetzt: `src/search_query.ts` (`fold`, `query_terms` aus journal-prayer, `term_rank`/`text_rank`, Tests), `note_search.ts` mit Wörtern in beliebiger Reihenfolge, Wortgruppen in Anführungszeichen, auch verteilt auf Titel und Aliasse; gilt für Baum, Bereich „Ordner“ und `@@`. In Obsidian getestet. 9b umgesetzt: `src/similar_search.ts` (aus journal-prayer, auf Titel und Aliasse angepasst, Tests), `SearchFilter.similar`, Zeilen mit gestricheltem lila Rahmen und Funkel-Markierung; nur im Baum und bei „Waisen“. Nach erstem Test ergänzt: ein bzw. zwei abweichende Buchstaben (`within_edits`), Füllwörter zählen halb, Suche im Baum auch für Notizen außerhalb der verwalteten Ordner (fehlte schon vor 9a). 9b in Obsidian getestet. 9c umgesetzt (noch ohne Oberfläche, daher erst mit 9d testbar): `src/text_search.ts` (Frontmatter weg, Text einzeilig und gefaltet, Suche, Fundstelle mit `fold_indexed`; Tests), `src/text_index.ts` (`TextIndex` als Component: Start auf Anfrage, `cachedRead` in Stücken zu 50, Cache nach `mtime`, Updates entprellt 1 s, `stop()` gibt Speicher frei). Speicher gemessen: 960 Notizen, 1,4 MB Text → ca. 5,5 MB. 9d umgesetzt: `src/search_bar.ts` (Suchfeld + Schalter, Zustand per `src/search_options.ts` mit `schemaVersion`, Tests), `SearchFilter.text`/`terms` in `tree_find.ts` (Tests), Text-Markierung `file-text` und Fundstelle `src/tree_snippet.ts` (Hovern mit Maus, Tippen auf die Markierung, schließt beim Tippen daneben und beim Neuzeichnen), Hinweis „Notiztext wird eingelesen …“. 9c+9d in Obsidian getestet. Danach: Satzzeichen zählen in der Textsuche als Wortgrenze (`word_fold`/`word_term` in `text_search.ts`, Tests), Fundstelle bleibt offen, wenn die Maus von der Zeile darauf fährt – in Obsidian getestet.

- 2026-12-07 (2): Verknüpfungen umgesetzt (8a–8d): `src/note_command.ts` (lesen, Titelvorschlag, Tests), `src/command_shortcut.ts` (interne API mit Rückfall, Symbol per `getIcon()`-Kandidaten, Ausführen mit Rückfall auf Öffnen), `src/new_shortcut.ts` (Befehlsauswahl → Dialog „Neue Notiz“). Klick führt aus, Strg-Klick und „Notiz öffnen“ (oben im Kontextmenü) öffnen die Notiz; im Papierkorb öffnet Klick die Notiz. Fehlender Befehl: Zeile gedämpft, Tooltip. Befehl `new-shortcut`, „Neue Verknüpfung hier“ an Ordnern, Zeile zu `moc-command` in `structure.md`. In Obsidian getestet (Testdaten: Ordner „Verknüpfungen-Test“, `Zettel/2026120713200000.md`). `structure_view.ts` jetzt 348 Zeilen.

- 2026-12-07: Verknüpfungen zu Ansichten im Konzept abgestimmt (Punkt 8, `moc-command`, Befehl „Neue Verknüpfung“): ersetzt Ribbon-Icons themenbezogener Plugins durch Einträge an passender Stelle im Baum. Offen: Regel „ein Ribbon-Icon pro Plugin“ für die globale Vorlage und bible-annotating (4 Icons).

- 2026-12-04: Regel „Feld- und Wertnamen auf Englisch“ geprüft: Felder (`children`, `title`, `aliases`, `tags`, `moc-color`) passten schon; Standard des Papierkorb-Tags von `papierkorb` auf `trash` geändert (gespeicherte Einstellung bleibt). Test-Vault umgestellt und in Obsidian getestet; echter Vault nutzte schon `trash`, keine Umstellung nötig.
