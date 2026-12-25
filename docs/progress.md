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
- [x] Menü-Panel am Handy (12a–12d; in Obsidian getestet)
- [x] Im Community-Katalog veröffentlicht (0.2.1, 2026-12-22)

## Nächste Schritte

1. Farbakzent auf dem Tablet prüfen
2. Im echten Vault prüfen: Strukturdatei per Git teilen, nach Pull auf zweitem Gerät keine Änderung an der Datei
3. Brotkrumen: Pfad der aktiven Notiz unter dem Suchfeld, Glieder anklickbar

## Offene Punkte und Ideen

- [ ] Strukturdatei im echten Vault prüfen: `structure.md` nur mit Ordnern (erwartet ca. 10 KB), danach im Notiz-Skill wieder „klein genug zum ganz Lesen“ eintragen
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
- „Put here“ im Kontextmenü färbt das Symbol über das interne `MenuItem.dom` (Rückfall: nur der Titel farbig); Tooltips der Menüeinträge brauchen `MenuItem.dom` und `Menu.dom` (Rückfall: ohne Tooltip)
- Datei-Aktionen: Obsidians Dateimenü-Einträge werden an Symbol und Abschnitt erkannt (`src/file_item_kind.ts`, Stand 1.16.2 am Desktop-Code geprüft: ausgeblendet, weil selbst angeboten, `lucide-file`/`lucide-file-plus` im Abschnitt `open`, `lucide-edit-3` in `action` Rename, `lucide-trash-2` in `danger` Delete, Abschnitt `title` Dateiname am Handy; `lucide-folder-tree` Move, `lucide-bookmark`, `lucide-picture-in-picture-2` neues Fenster, `lucide-arrow-up-right` im Abschnitt `system` erst Standard-App, dann Dateimanager, `lucide-folder-open` im Abschnitt `view`, vor 1.16 `system`, „Reveal file in navigation“, Abschnitt `info.copy`); ändert sich das, landen Einträge an anderer Stelle (harmlos). Jeder Eintrag wird dazu einmal probeweise aufgebaut. Interne APIs mit Rückfall: `Menu.setSectionSubmenu` (sonst flach), zum Wiederöffnen des „Move“-Untermenüs `Menu.items`, `MenuItem.submenu`/`titleEl` und `MenuItem.openSubmenu` bzw. `Menu.openSubmenu`, am Handy `MenuItem.handleEvent` (sonst nur das Hauptmenü); Untermenüs erben `setUseNativeMenu(false)` nicht, daher `dom_submenus` nach dem Anzeigen; Seitenleiste als eigene Web-View erkannt an der Body-Klasse `is-sidebar-web-view` (1.16.2; fehlt sie, klappt ein DOM-Menü die Seitenleiste zu), Core-Plugin `file-explorer` `revealInFolder` (Rückfall für „Reveal file in navigation“, falls Obsidian den Eintrag nicht liefert)
- Menü-Panel am Handy: Der Abstand unten nutzt Obsidians interne Klasse `has-native-bottom-bar` (Seitenleiste mit „Native interface“, 72 px plus Systemrand, Stand 1.16.2) und `--navbar-*`; ändert sich das, überlappt die Leiste das Panel
- Zurück-Geste fürs Menü-Panel: fängt das interne `workspace.collapseOpenDrawer` ab (`src/back_gesture.ts`, Stand 1.16.2; fehlt es, schließt die Geste die Seitenleiste). Wirkt nur ohne „Native interface“; mit schließt „Zurück“ direkt die Seitenleiste, der Auslöser ist unbekannt (Ereignis `native-chrome`/`closeSidebar` abzufangen half nicht), als unwichtig zurückgestellt
- Ältere Testnotizen mit Strich oder Buchstaben-Suffix im Dateinamen bleiben gültig; der Dateiname ist für die Struktur egal

## Notizen zur letzten Sitzung

- 2026-12-25 (7): Release 0.2.3 vorbereitet (Draft auf GitHub: Menü-Panel, sofort sichtbares Verschieben, Suche nach Tipppause, Tooltips); veröffentlicht der Nutzer. Danach korrigiert: Am PC bleibt das Hauptmenü hinter der Farbauswahl offen (`keep_menus_below`, `ColorPicker`); in Obsidian getestet.

- 2026-12-25 (6): 12d umgesetzt: Farbauswahl als weitere Ebene im Panel (`MenuPanel.open_group`), bleibt nach einer Wahl offen (auch am PC), Erklärungen zu Menüeinträgen (`src/menu_tooltips.ts`, Texte `tip.*`), auch in Obsidians Menü am PC und Tablet. In Obsidian getestet.

- 2026-12-25 (5): Suche im Baum startet erst nach 0,5 s Tipppause, mit Enter sofort (`src/search_bar.ts`; Konzept 9). Am PC und Handy getestet.

- 2026-12-25 (4): Verschieben sofort sichtbar (Vorschau im Index statt Warten auf Metadaten und Entprellung, `src/move_preview.ts` mit Tests, `StructureStore.move`; Konzept 12, „Sofort sichtbar“). Build, Lint, 287 Tests ok; am PC und Handy getestet. Danach: Einträge in den Gruppen des Menü-Panels als Kacheln in zwei Spalten; am Handy getestet.

- 2026-12-25 (3): 12c umgesetzt: Zurück-Geste (Gruppe → oberste Ebene → Panel zu, `src/back_gesture.ts`), Zeile bleibt nach „Move up“/„Move down“ sichtbar, auch unter dem fixierten Kopf (`src/row_scroll.ts`), beides mit Tests. Am Handy getestet: Zurück-Taste geht ohne „Native interface“, mit nicht (zurückgestellt, siehe „Bekannte Probleme“); „Zeile im Bild halten“ in Ordnung. Build, Lint, 283 Tests ok.

- 2026-12-25 (2): Menü-Panel am Handy im Konzept abgestimmt (Punkt 12) und 12a umgesetzt: `src/menu_model.ts` nimmt Menüeinträge über einen Stellvertreter als Daten auf (`record_menu_item`) und ordnet sie nach Gruppen (`MenuRecorder`), mit Tests. 12b: Panel unter dem Baum (`src/menu_panel.ts`), nur `Platform.isPhone`; `show_entry_menu` nimmt jetzt ein Kontext-Objekt, `fill_entry_menu` füllt Obsidians Menü und Panel (`record_menu` in `src/menu_submenus.ts`). Farbauswahl öffnet noch Obsidians Menü (12d). Build, Lint, Tests ok; am Handy mit „Native interface“ gehen Öffnen, Schließen und Scrollen; Abstand zur Leiste der Seitenleiste ergänzt (auch unter dem Baum), alle Testschritte dort und am PC in Ordnung. Ohne „Native interface“ war der Abstand zu groß (Obsidian setzt `has-native-bottom-bar` auch dann): nur noch zusammen mit `is-sidebar-web-view` und `has-native-chrome`, am Handy getestet. Danach kompakter: Gruppen als Kachelreihe, Zurück im Kopf, niedrigere Zeilen; am Handy Suchfeld und Knöpfe in einer Zeile ; am Handy getestet. Danach: Knöpfe neben der Suche zeigen beim Gedrückthalten ihre Bezeichnung (`src/long_press_labels.ts` aus dem Preset, zusätzlich mit wählbarer Seite), Schalter der Textsuche als erster Knopf; am Handy getestet.

- 2026-12-25: „Native interface“ (Obsidian 1.16): Baum-Menü, Farbauswahl und „Put here“ bei den Waisen mit `dom_menu()` (`src/menu_submenus.ts`), Untermenüs per `dom_submenus`; „Move“-Untermenü öffnet am Handy über `handleEvent` wieder. Datei-Menüs: Obsidian ergänzt seit 1.16 bei `file-menu` selbst Open, Rename, Move, Delete; doppelte Einträge ausgeblendet (`src/file_item_kind.ts` mit Tests). Build, Lint, 264 Tests ok; am PC und Handy getestet (Native interface an und aus). Danach Fehler behoben: Am Handy mit Native interface ist die Seitenleiste eine eigene Web-View; ein DOM-Menü klappt sie zu und erscheint über der letzten Notiz. `dom_menu()` lässt das Menü dort jetzt nativ (`in_sidebar_web_view`), nach „Move up/down“ kommen die „Move“-Einträge als flaches Menü; Farbpunkte und Akzentfarbe fehlen dort. Am Handy getestet. Release 0.2.2 mit allen diesen Änderungen (kurz nach dem Veröffentlichen einmal ersetzt, da noch ohne Downloads).
