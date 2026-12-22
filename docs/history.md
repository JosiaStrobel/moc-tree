# Verlauf

_Archiv: abgeschlossene Schritte und ältere Sitzungsnotizen, chronologisch. Wird nur ergänzt und nicht zu Beginn jeder Sitzung gelesen, sondern bei Bedarf durchsucht. Aktueller Stand: `docs/progress.md`._

## Abgeschlossene Schritte

- [x] Plugin aus Preset angelegt (2026-11-10): TypeScript, esbuild, ESLint (obsidianmd), Vitest, i18n (en/de), Einstellungen mit `schemaVersion`, Beispielbefehl `hello`
- [x] Konzeptentwurf in `docs/concept.md` erstellt; offene Fragen stehen dort
- [x] Konzept auf fehlplatzierte Inhalte geprüft; offene Fragen bereinigt
- [x] Offene Konzeptfragen geklärt (2026-11-10): kein Plugin-Tag, stattdessen freigegebene Ordner; mehrere Wurzeln; Mehrfach-Symbol; Eigenschaft einstellbar
- [x] `processFrontMatter` geprüft (2026-11-10, Dev-Befehl `dev-frontmatter-probe`): schreibt das ganze Frontmatter neu, auch ohne Änderung. Entfernt Kommentare, `007` → `7`, Flow-Listen → Block, `>` → `|`, vereinheitlicht Anführungszeichen und Einrückung. Text unter dem Frontmatter bleibt unberührt. → Nicht verwendbar, Schreiben per `vault.process`
- [x] Entschieden: auch `title`/`aliases` zeilenweise per `vault.process` (im Konzept eingetragen)
- [x] Dev-Befehl und Testordner `moc-tree-probe/` entfernt
- [x] Modul für zeilenweises Frontmatter-Schreiben (2026-11-10): `frontmatter_lines.ts` (Listeneintrag einfügen/entfernen/ersetzen, Einzelwert setzen) und `yaml_scalar.ts`; übernimmt Einrückung, Anführungszeichen, Flow/Block-Stil und Zeilenenden; gibt bei unsicheren Formen `null` zurück. Tests u. a. mit der Testnotiz aus der `processFrontMatter`-Prüfung
- [x] Einstellungen umgesetzt (2026-11-10): Ablageordner, verwaltete Ordner (Liste mit Ordnerauswahl), Dateinamen-Schema, Struktur-Eigenschaft; deklarative Settings-API, `schemaVersion` 2 (Migration von 1). Reine Logik in `scope.ts` / `settings.ts` mit Tests
- [x] Einstellungen in Obsidian getestet (2026-11-10), Liste aktualisiert sich direkt
- [x] Einstellungen auf dem Tablet prüfen (Hinzufügen per Tippen)
- [x] Befehle „Neue Notiz“ (`new-note`) und „Neue Ordner-Notiz“ (`new-folder`) (2026-11-10): Dialog für Titel und ggf. Dateinamen, legt Ablageordner bei Bedarf an, Konflikte → „Name 2“, öffnet die Notiz; ersetzt Beispielbefehl `hello`. Einordnen als Unterordner folgt mit der Seitenleiste
- [x] Befehle in Obsidian getestet (2026-11-10)
- [x] Struktur-Index als reine Logik (2026-11-10): `structure_index.ts` mit Tests. Wurzeln (verwaltete MOCs ohne Eltern, nach Titel sortiert), Waisen (verwaltete normale Notizen, die von keiner Wurzel erreichbar sind), Eltern je Notiz für das Mehrfach-Symbol, doppelte Einträge zusammengefasst, tote Links und Zyklen als eigene Zeilenart. MOCs, die nur in einem Zyklus hängen, erscheinen ersatzweise oben
- [x] Anbindung an den `metadataCache` (2026-11-10): `structure_frontmatter.ts` (Titel, Struktur-Eigenschaft, Links in Listenreihenfolge; mit Tests) und `structure_store.ts` (sammelt verwaltete Notizen plus Ziele außerhalb, baut den Index bei Bedarf, Neuaufbau nach Änderungen um 300 ms verzögert, auch nach Einstellungsänderungen). Vorübergehender Befehl `dev-structure-dump` gibt den Baum in die Konsole aus
- [x] Dev-Befehl in Obsidian geprüft (2026-11-10): Baum, Waisen, tote Links, Zyklus, Mehrfach-Einordnung und fehlender Titel stimmen; Schlüsselformat `children.N` bestätigt
- [x] Markierung „außerhalb“ in Obsidian geprüft (2026-11-10)
- [x] Seitenleiste „Struktur“ (2026-11-10): `structure_view.ts` (ItemView, Baum mit Obsidians `tree-item`-Klassen, Ordner anfangs zugeklappt, Aufklapp-Zustand pro Position solange die Leiste offen ist, Bereich „Waisen“ einklappbar, Klick öffnet die Notiz, Strg-Klick neuer Tab), `tree_markers.ts` (Symbole für mehrfach mit Anzahl, außerhalb, kein Titel, tot, Zyklus; Tooltip und Hinweis per Tippen), `structure_view_open.ts`. Befehl `open-structure` und Ribbon-Symbol. Dev-Befehl `dev-structure-dump` entfernt
- [x] Seitenleiste am Desktop geprüft (2026-11-10)
- [x] Seitenleiste auf dem Tablet prüfen (Auf-/Zuklappen per Tippen, Markierung antippen → Hinweis)
- [x] Kontextmenü in der Seitenleiste (2026-11-10): `tree_menu.ts`, `structure_actions.ts` (Schreiben per `vault.process` nur bei echter Änderung, Hinweis bei unsicherem Frontmatter), `convert_note_modal.ts`; neue reine Funktionen `add_empty_list` und `remove_key` in `frontmatter_lines.ts` mit Tests. „Neue Notiz/Ordner-Notiz hier“ hängt am Ende der Liste an
- [x] Kontextmenü am Desktop geprüft (2026-11-10)
- [x] Kontextmenü auf dem Tablet prüfen (langes Tippen)
- [x] Titel-Sync (2026-11-10): `title_aliases.ts` (reine Logik mit Tests), `title_sync.ts` (nur aktive verwaltete Notiz, merkt Titel beim Öffnen, schreibt nach 2 s Pause oder beim Notizwechsel). Neue Listeneinträge nur noch bei Bedarf in Anführungszeichen (Links weiterhin immer)
- [x] Titel dynamisch anzeigen (2026-11-10): `plain_link.ts` (mit Tests), `title_links.ts` (Lesemodus per Post-Processor), `title_links_editor.ts` (Live Preview per CodeMirror-ViewPlugin; Linkpositionen aus dem `metadataCache`, roher Link sichtbar, solange der Cursor darauf steht; Klick öffnet, Strg-Klick neuer Tab)
- [x] Titel-Sync und Titelanzeige in Obsidian geprüft (2026-11-10)
- [x] Link-Vorschläge mit `@@` (2026-11-10): `note_search.ts` (Titel/Alias, Präfix vor Enthalten, akzent-tolerant; mit Tests), `link_suggest.ts`. Index enthält jetzt `aliases`
- [x] „Titel ändern“ (2026-11-10): `change_title.ts`, `change_title_modal.ts`; im Kontextmenü der Seitenleiste und im Dateimenü verwalteter Notizen
- [x] `@@`-Vorschläge und „Titel ändern“ in Obsidian geprüft (2026-11-10)
- [x] `@codemirror/state` 6.7.6 und `@codemirror/view` 6.43.13 als `devDependencies` eingetragen (gleiche Versionen wie über `obsidian`; behebt Lint-Warnung)
- [x] „Front Matter Title“ im Test-Vault eingerichtet und geprüft (2026-11-11): alles an außer „Alias“ und „Note Link“; verträgt sich mit Seitenleiste, Live-Preview-Titeln und `@@`
- [x] Drag & Drop und Einordnen per Menü (2026-11-11): `list_placement.ts` (Einfügen/Verschieben an Position, mit Tests), `wiki_link_path` und `read_list_items` (mit Tests), `is_within` gegen Zyklen (mit Test), `structure_moves.ts`, `tree_drag.ts` (nur Desktop), `tree_menu_move.ts`, `folder_pick_modal.ts`. Bereich „Waisen“ wird jetzt immer angezeigt (auch als Ablageziel)
- [x] Drag & Drop und Menü am Desktop geprüft (2026-11-11). Strg-Erkennung für „zusätzlich einordnen“ unter Wayland: Strg wird beim Drücken der Maustaste gemerkt (Drag-Events haben dort keine Tastenzustände); gestrichelter Rahmen zeigt das Kopieren an
- [x] Einordnen per Menü auf dem Tablet prüfen
- [x] Aufklapp-Zustand speichern (2026-11-11): `expand_state.ts` (mit `schemaVersion`, Umbenennen nachführen, gelöschte Pfade entfernen; mit Tests), gespeichert per `app.saveLocalStorage` pro Gerät und Vault
- [x] Aufklapp-Zustand in Obsidian geprüft (2026-11-11)
- [x] Befehl „Struktur prüfen“ (`check-structure`, 2026-11-11): `structure_check.ts` (Duplikate, tote Links, Zyklus-Mitglieder; mit Tests), `remove_list_indices` (mit Tests), `check_structure.ts`, `structure_check_modal.ts`; Symbol in der Seitenleiste
- [x] „Struktur prüfen“ in Obsidian geprüft (2026-11-11)
- [x] Seitenleiste überarbeitet (2026-11-11): Symbole statt Dreiecke, Anzahl der Einträge, Einrückungslinien, „Waisen“ als Abschnittsüberschrift; Klick klappt Ordner, Doppelklick öffnet (`double_click.ts` mit Tests, übersteht das Neuzeichnen); „Öffnen“ und „In neuem Tab öffnen“ im Kontextmenü
- [x] Neue Seitenleiste am Desktop geprüft (2026-11-11)
- [x] Doppeltippen auf dem Tablet prüfen
- [x] Einstellung „Größe der Seitenleiste“ (`treeSize`, `schemaVersion` 3, Migration von 2; mit Test) und Umschalt-Klick für ganzen Unterbaum (`tree_keys.ts` mit Tests, Obergrenze 2000 Positionen); Touch: „Alle Unterordner auf-/zuklappen“ im Menü (2026-11-11)
- [x] Größe und Umschalt-Klick am Desktop geprüft (2026-11-11)
- [x] „Im Baum anzeigen“ und Suche (2026-11-11): `tree_find.ts` (alle Stellen einer Notiz, Ordner über Treffern; mit Tests), Befehl `reveal-active-note`, Symbol in der Seitenleiste, Dateimenü (`file_menu.ts`), Markierung der aktiven Notiz, Suchfeld; Aufklapp-Zustand nach `expand_store.ts` ausgelagert
- [x] Symbolleiste im Explorer-Stil über dem Suchfeld (2026-11-11): Im Baum anzeigen, Alle zuklappen, Struktur prüfen (`addAction` ist in Seitenleisten unsichtbar)
- [x] „Im Baum anzeigen“, Suche und Symbolleiste in Obsidian geprüft (2026-11-11)
- [x] Kontextmenü neu geordnet (2026-11-11): seltene Punkte am PC hinter „Mehr …“, auf dem Tablet unten
- [x] Kontextmenü: „Mehr …“ öffnet das Menü erweitert neu; Reihenfolge nach Wunsch angepasst (2026-11-11)
- [x] Neues Kontextmenü in Obsidian geprüft (2026-11-11)
- [x] Ruhigere Optik (2026-11-11): Weg zur aktiven Notiz hervorgehoben, Wurzeln als Abschnitte, Notizen ohne Symbol, Anzahl nur bei zugeklappten Ordnern; `structure_view.ts` aufgeteilt (`tree_active.ts`, `tree_toolbar.ts`, Suchfilter in `tree_find.ts`), jetzt 290 Zeilen
- [x] Flächen statt Linien (2026-11-11): offene Ordner als neutral graue Blöcke nach Ebene (`data-level`), Einrückung per `data-depth` (bis 12), Notizen ohne Symbol bündig, Notizen gedämpft, aktive Notiz mit Akzentbalken; farbige Linien auf dem Weg entfernt
- [x] Optik am Desktop geprüft (2026-11-11)
- [x] Synonyme beim Anlegen (2026-11-11): optionales Feld im Dialog „Neue Notiz“, durch Komma getrennt, landen nach dem Titel in `aliases` (`parse_synonyms` mit Tests)
- [x] Synonym-Feld in Obsidian geprüft (2026-11-11)
- [x] Papierkorb (2026-11-11): Tag in `tags` (Einstellung, Standard `papierkorb`, Settings-Schema 4), Links bleiben stehen; im Baum, in Suche und `@@` ausgeblendet; Bereich „Papierkorb“ (Aufklapp-Zustand Schema 2), Wiederherstellen, Endgültig löschen (mit Rückfrage, bei Ordnern Einträge verschieben), Papierkorb leeren (Kontextmenü des Bereichs), Befehl „Aktive Notiz in den Papierkorb“. Neue Module `trash_tag.ts` (mit Tests), `trash_actions.ts`, `choice_modal.ts`; aus `structure_view.ts` ausgelagert: `tree_row.ts`, `tree_sections.ts`
- [x] Papierkorb in Obsidian geprüft (2026-11-11)
- [x] Tablet-Tests (2026-11-11): Einstellungen, Seitenleiste, Kontextmenü, Einordnen per Menü, Doppeltippen, Optik funktionieren; Einordnen per Ordnersuche umständlich
- [x] Verschieben per Auswählen und „Hier ablegen“ (2026-11-11): `tree_clipboard.ts` (Auswahl, Ziel-Prüfung, Verfallen; mit Tests), `tree_pending_bar.ts` (Leiste mit ✕); ersetzt die Ordnersuche (`folder_pick_modal.ts` entfernt). Bereiche „Waisen“/„Papierkorb“ nach `tree_sections.ts` ausgelagert
- [x] „Hier ablegen“ in Obsidian geprüft (Desktop und Tablet, 2026-11-11)
- [x] Strukturdatei für KI-Werkzeuge (2026-11-11): `structure_export.ts` (reine Darstellung, mit Tests), `structure_export_writer.ts` (5 s verzögert, nur bei geändertem Inhalt, über `vault.adapter`), Einstellung `structureFile` (Settings-Schema 5, Standard aus), Befehl `write-structure-file`; README-Baustein für die `CLAUDE.md` des Vaults
- [x] Strukturdatei in Obsidian geprüft (2026-11-11)
- [x] „Fehlende Titel ergänzen“ (`add-missing-titles`, 2026-11-11): `title_proposal.ts` (Vorschlag aus erster H1 oder Dateiname; mit Tests), `missing_titles.ts`, `missing_titles_modal.ts`; „Titel ändern“ füllt den Vorschlag vor; `edit_file`/`write_title` ohne Einzelhinweis für Sammelaktionen
- [x] „Fehlende Titel ergänzen“ in Obsidian geprüft (2026-11-11)
- [x] Angezeigte Ordner (2026-11-16): Einstellung `shownFolders` (Settings-Schema 6), Bereich „Ordner“ vor „Waisen“ mit echter Ordnerstruktur, nur lesend; `folder_tree.ts` (reine Logik, mit Tests), `tree_folders.ts`; Aufklapp-Zustand Schema 3 (`foldersCollapsed`, Ordnerpfade als Schlüssel); Suche, „Alle zuklappen“ und „Im Baum anzeigen“ (auch im Dateimenü) berücksichtigen den Bereich
- [x] Angezeigte Ordner in Obsidian geprüft (2026-11-16)
- [x] Einordnen aus „Ordner“ (2026-11-16): Ziehen (`TreeDrag.attach_source`) und „Zusätzlich einordnen in“ → „Hier ablegen“; Auswahl merkt sich für Notizen außerhalb der Struktur den Namen (`PendingPut.name`, mit Test)
- [x] Einordnen aus „Ordner“ in Obsidian geprüft (2026-11-16)
- [x] Bereich „Ordner“ zeigt alle Dateien (2026-11-16): Medienordner erschienen nicht, weil nur Notizen gelesen wurden. Jetzt `vault.getFiles()`, andere Dateien mit Endung, Einordnen nur für Notizen (`FolderFile.is_note`, mit Test); Neuzeichnen bei `create`/`delete` in angezeigten Ordnern; „Im Baum anzeigen“ im Dateimenü auch für Medien dort
- [x] Medienordner in Obsidian geprüft (2026-11-16)
- [x] Schnittstelle für andere Plugins (2026-11-16): `src/api.ts` (`MocTreeApi` Version 1, `create_note`), Feld `api` in `main.ts`; `create_note.ts` aufgeteilt in `create_note_file` (ohne Öffnen) und `ask_new_note` (Dialog als Promise, Abbrechen → `null`); Dialog mit vorausgefülltem Titel; `default_file_name` (mit Tests). Nebenbei behoben: Dialog hängte bei jedem Absenden ein weiteres Synonym-Feld an
- [x] Schnittstelle per Konsole geprüft (2026-11-16): Anlegen ohne Dialog, mit Dialog und Öffnen
- [x] Abbrechen des Dialogs geprüft (Esc → `null`, keine Notiz)
- [x] Ordner für KI-Dateien einstellbar (2026-11-17): Einstellung `aiFolder` (Standard `.ai-context`, Settings-Schema 7), eigene Gruppe „KI-Werkzeuge“; `ai_folder_issue` (leer, sichtbarer Ordner in verwaltetem Ordner) und `is_hidden_path` mit Tests. Alter Pfad `.moc-tree/structure.md` wird nicht mehr geschrieben, bleibt aber liegen
- [x] Ordner für KI-Dateien in Obsidian geprüft (2026-11-17)
- [x] Unterordner pro Plugin (2026-11-17): Strukturdatei liegt jetzt in `.ai-context/moc-tree/structure.md`, damit andere eigene Plugins denselben Ordner nutzen können
- [x] Unterordner in Obsidian geprüft (2026-11-17)
- [x] Strukturdatei Git-tauglich (2026-11-17): Vergleich mit der Datei auf dem Gerät statt Merker im Speicher (repariert nach Pull), feste Sortiersprache (`collate.ts`, mit Test) im Index und in der Tabelle; README-Abschnitt zu Git und `merge=union`

## Sitzungsnotizen

- 2026-11-10: Konzeptfragen geklärt (freigegebene Ordner statt Tag), `processFrontMatter` verworfen, Einstellungen, Frontmatter-Zeilenmodul und Befehle „Neue Notiz“/„Neue Ordner-Notiz“ umgesetzt und getestet. Zufallssuffix auf zwei Ziffern umgestellt, danach Trennstrich entfernt (`2026111009123048`); ältere Testnotizen mit Strich oder Buchstaben-Suffix bleiben gültig, der Dateiname ist für die Struktur egal. Zyklus-Ersatzwurzel und genauere Waisen-Definition ins Konzept übernommen.
- 2026-11-11: Erster Commit `f698474` (lokal, kein Remote).
- 2026-11-11: Papierkorb, „Hier ablegen“ und Strukturdatei für KI-Werkzeuge umgesetzt, getestet und committet.

- 2026-11-11: Zusammenspiel mit `bible-annotating` geklärt. Kopplung nur über Frontmatter-Konventionen, moc-tree bleibt unverändert. bible-annotating schreibt eigene Notizen jetzt zeilenweise (kein `processFrontMatter` mehr außer bei Kapitel-/Buch-Notizen), bevorzugt `title` in der Anzeige und legt Themen-Notizen mit `title`/`aliases` an. Empfehlung: `Bibel/` nicht freigeben, `Bibelstudium/Themen` kann freigegeben werden.

- 2026-11-26: Spalte „Folders“ in `notes.md` wird jetzt sortiert. Vorher folgte sie der Reihenfolge von `getMarkdownFiles()`, die sich zwischen Android und Desktop unterscheidet. Deshalb haben Handy und Tablet die Zeile von `hand_school` abwechselnd umgeschrieben. In Obsidian geprüft.

- 2026-11-23: Strukturdatei verschlankt: Tabelle nach `notes.md` ausgelagert, Notizen im Ablageordner nur mit Dateinamen, Pfad-Spalte nur bei abweichendem Ort, Aliasse ohne Titel-Wiederholung, `[folder]`-Markierung im Baum weg (fett reicht), Such-Hinweis im Kopf. Spalte „Folders“ bewusst behalten (grep). Danach war `structure.md` im echten Vault noch 42 KB, deshalb zeigt der Baum jetzt nur Ordner mit Notizzahl (ca. 10 KB). In Obsidian noch zu testen.
- 2026-11-19: „Hier ablegen“ ganz oben und farbig im Kontextmenü; Ordnerzeilen mit eigenem Text in der Ordner-Notiz zweigeteilt (links aufklappen, rechtes Drittel abgedunkelt mit „>“-Spitze öffnet die Notiz). Committet als `cb4c820`, Test in Obsidian und auf dem Tablet offen.

- 2026-12-02: Handy: Suchfeld war unsichtbar, weil Obsidian Drawer-Toolbars am Phone `position: absolute` unten anheftet; im sticky Header lag die Leiste über dem Suchfeld → `position: static` für unsere Toolbar. Dialoge „Neue Notiz“ und „Titel ändern“ auf Mobilgeräten oben (Klasse `moc-tree-top-modal`). Test am Handy offen.

- 2026-12-02: Drag & Drop zwischen Zeilen: Lücke über jeder Zeile gehört zur Zeile (unsichtbares `::before`, kein toter Spalt mehr), Randzonen der Ordner 30 % statt 25 % (`src/drop_zone.ts` mit Tests), Einfügelinie mittig in der Lücke (`::after`), unter einem offenen Ordner-Kopf heißt „danach“ jetzt „vor das erste Kind“. In Obsidian getestet. Bereiche Folders, Orphans, Trash mit deutlicher Trennlinie davor (2 px).

- 2026-12-02: Farbakzent für Zweige (7a–7c): `moc-color` an Ordnern der obersten Ebene (`src/branch_color.ts` mit Tests, `index.colors`), Klasse `moc-tree-branch moc-tree-color-<name>` am obersten Ordner, Rest per CSS-Vererbung: getönte Flächen (a), farbige Ordner-Symbole auch auf dem Weg zur aktiven Notiz (b). Kontextmenü „Farbe“ öffnet ein zweites Menü mit Farbpunkten und „Keine“ (`src/branch_color_menu.ts`, zeilenweise per `set_scalar`/`remove_key`). Zeile zu `moc-color` in der Erklärung von `structure.md`. In Obsidian getestet; Tönung danach von 1,5 auf 2 verstärkt (`--moc-tree-branch-strength`). Abstand über obersten Ordnern 4 px statt 12 px, Lücke gehört als Ablagefläche zur Zeile; Tönung auch zugeklappt ausprobiert und verworfen.

- 2026-12-08 (4): Eingebettete Ordner im Konzept abgestimmt (Punkt 10) und 10a–10c umgesetzt: `src/note_folder.ts` (`moc-folder` lesen, `can_embed`; Tests), Art `embed` im Index, `src/tree_embeds.ts` (Ordnerbäume, Suchtreffer, „Reveal“, Anlegen), Zeilen des Bereichs „Ordner“ in `tree_folders.ts` wiederverwendbar (`FolderRows` mit Schlüssel-Präfix), `with_embed_hits` in `tree_find.ts` (Test), `build_note_content` nimmt beliebige Eigenschaften. Testdaten: Ordner „Einbettungen-Test“ (`Zettel/2026120821000000.md`). 10a–10c in Obsidian getestet. 10d: `src/embed_rename.ts` (Ordner-Umbenennung zieht `moc-folder` zeilenweise nach, `renamed_folder` mit Tests), Zeile zu `moc-folder` in `structure.md`; in Obsidian getestet.

- 2026-12-08 (3): Mobil bleibt das Kontextmenü nach „Move up“/„Move down“ offen (neu geöffnet mit lokal berechneter Reihenfolge, Verschiebungen laufen nacheinander). Auf dem Tablet getestet. Neu: „Darunter ablegen“ an jedem Eintrag in einem Ordner (`put_request` mit `below`, Tests; Konzept 6a). In Obsidian getestet.

- 2026-12-08 (2): Bereich „Ordner“: „+“ im Kopf fügt einen angezeigten Ordner hinzu, Kontextmenü eines obersten Ordners „Aus angezeigten Ordnern entfernen“ (Konzept 6f). In Obsidian getestet.

- 2026-12-08: Suche erweitern im Konzept abgestimmt (Punkt 9). `structure_view.ts` aufgeteilt: Zeilen (Rendern, Klicks, Öffnen) in `src/tree_entries.ts` (`TreeEntries`), View jetzt 236 Zeilen. 9a umgesetzt: `src/search_query.ts` (`fold`, `query_terms` aus journal-prayer, `term_rank`/`text_rank`, Tests), `note_search.ts` mit Wörtern in beliebiger Reihenfolge, Wortgruppen in Anführungszeichen, auch verteilt auf Titel und Aliasse; gilt für Baum, Bereich „Ordner“ und `@@`. In Obsidian getestet. 9b umgesetzt: `src/similar_search.ts` (aus journal-prayer, auf Titel und Aliasse angepasst, Tests), `SearchFilter.similar`, Zeilen mit gestricheltem lila Rahmen und Funkel-Markierung; nur im Baum und bei „Waisen“. Nach erstem Test ergänzt: ein bzw. zwei abweichende Buchstaben (`within_edits`), Füllwörter zählen halb, Suche im Baum auch für Notizen außerhalb der verwalteten Ordner (fehlte schon vor 9a). 9b in Obsidian getestet. 9c umgesetzt (noch ohne Oberfläche, daher erst mit 9d testbar): `src/text_search.ts` (Frontmatter weg, Text einzeilig und gefaltet, Suche, Fundstelle mit `fold_indexed`; Tests), `src/text_index.ts` (`TextIndex` als Component: Start auf Anfrage, `cachedRead` in Stücken zu 50, Cache nach `mtime`, Updates entprellt 1 s, `stop()` gibt Speicher frei). Speicher gemessen: 960 Notizen, 1,4 MB Text → ca. 5,5 MB. 9d umgesetzt: `src/search_bar.ts` (Suchfeld + Schalter, Zustand per `src/search_options.ts` mit `schemaVersion`, Tests), `SearchFilter.text`/`terms` in `tree_find.ts` (Tests), Text-Markierung `file-text` und Fundstelle `src/tree_snippet.ts` (Hovern mit Maus, Tippen auf die Markierung, schließt beim Tippen daneben und beim Neuzeichnen), Hinweis „Notiztext wird eingelesen …“. 9c+9d in Obsidian getestet. Danach: Satzzeichen zählen in der Textsuche als Wortgrenze (`word_fold`/`word_term` in `text_search.ts`, Tests), Fundstelle bleibt offen, wenn die Maus von der Zeile darauf fährt – in Obsidian getestet.

- 2026-12-07 (2): Verknüpfungen umgesetzt (8a–8d): `src/note_command.ts` (lesen, Titelvorschlag, Tests), `src/command_shortcut.ts` (interne API mit Rückfall, Symbol per `getIcon()`-Kandidaten, Ausführen mit Rückfall auf Öffnen), `src/new_shortcut.ts` (Befehlsauswahl → Dialog „Neue Notiz“). Klick führt aus, Strg-Klick und „Notiz öffnen“ (oben im Kontextmenü) öffnen die Notiz; im Papierkorb öffnet Klick die Notiz. Fehlender Befehl: Zeile gedämpft, Tooltip. Befehl `new-shortcut`, „Neue Verknüpfung hier“ an Ordnern, Zeile zu `moc-command` in `structure.md`. In Obsidian getestet (Testdaten: Ordner „Verknüpfungen-Test“, `Zettel/2026120713200000.md`). `structure_view.ts` jetzt 348 Zeilen.

- 2026-12-07: Verknüpfungen zu Ansichten im Konzept abgestimmt (Punkt 8, `moc-command`, Befehl „Neue Verknüpfung“): ersetzt Ribbon-Icons themenbezogener Plugins durch Einträge an passender Stelle im Baum. Offen: Regel „ein Ribbon-Icon pro Plugin“ für die globale Vorlage und bible-annotating (4 Icons).

- 2026-12-04: Regel „Feld- und Wertnamen auf Englisch“ geprüft: Felder (`children`, `title`, `aliases`, `tags`, `moc-color`) passten schon; Standard des Papierkorb-Tags von `papierkorb` auf `trash` geändert (gespeicherte Einstellung bleibt). Test-Vault umgestellt und in Obsidian getestet; echter Vault nutzte schon `trash`, keine Umstellung nötig.

- 2026-12-08 (5): „Also file in“ und Ziehen für alle Dateien im Bereich „Ordner“ und in eingebetteten Ordnern (auch PDF, Bild, Audio). Im Index `attachment` (Dateiname mit Endung, keine Markierungen „kein Titel“/„außerhalb“, nicht in der Textsuche), Symbol nach Dateityp (`src/attachment_icon.ts`), Kontextmenü ohne Titel, Umwandeln, Papierkorb. In Obsidian getestet.

- 2026-12-08 (6): Datei-Aktionen im Kontextmenü von Dateien (Bereich „Ordner“, Einbettungen, andere Dateien im Baum): Umbenennen (`src/rename_file_modal.ts`), Löschen (nutzt `delete_note`, entfernt auch aus Ordnerlisten), dazu Obsidians Dateimenü per `file-menu`-Event (Standard-App, Dateimanager, Pfad kopieren, „Transcribe“ von voice-notes …) ohne „Move file to“ und „Bookmark“ (erkannt am Symbol, `src/file_actions.ts`); eigener Dateimenü-Handler ignoriert Quelle `moc-tree`. In Obsidian getestet. Danach: Untermenüs „Open“ (Open, new window, new tab, default app) und „Show“ (Reveal in navigation, system explorer, Copy path), Einträge aus dem Event werden gesammelt und einsortiert. Untermenüs in Obsidian getestet; „Reveal file in navigation“ kommt jetzt von Obsidian (eigener nur als Rückfall), in Obsidian getestet.

- 2026-12-08 (7): Kontextmenü im Baum mit Untermenüs „New“, „Change“, „Move“, „Open“ (bei Dateien zusätzlich „Show“), „More …“ entfällt (Konzept 6b). „Put …“ und „Open note“ bleiben oben. Nach „Move up“/„Move down“ öffnen sich Menü und „Move“-Untermenü wieder, jetzt auch am Desktop (`src/menu_submenus.ts`, `open_submenu` sucht die interne Methode zur Laufzeit, Rückfall: nur Hauptmenü). „Trash“ statt „Move to trash“ (nur im Baum). Bei Dateien im Baum Rename/Delete unter „Change“; Reihenfolge im „Open“-Untermenü jetzt Open, new tab, new window (auch im Bereich „Ordner“). Build, Lint, Tests ok; in Obsidian und auf dem Tablet getestet („Move“-Untermenü bleibt offen). Danach: Zeile mit offenem Kontextmenü durchgezogen in Akzentfarbe umrandet, bleibt beim Verschieben markiert (`TreeEntries.mark_menu_row`); in Obsidian und auf dem Tablet getestet.
