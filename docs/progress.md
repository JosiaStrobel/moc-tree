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

## Nächste Schritte

1. Im echten Vault prüfen: Strukturdatei per Git teilen, nach Pull auf zweitem Gerät keine Änderung an der Datei
2. Brotkrumen: Pfad der aktiven Notiz unter dem Suchfeld, Glieder anklickbar
3. README mit Nutzeranleitung, danach Version 0.2.0

## Offene Punkte und Ideen

- [ ] Strukturdatei im echten Vault prüfen: `structure.md` nur mit Ordnern (erwartet ca. 10 KB), danach im Skill `josias-notes` wieder „klein genug zum ganz Lesen“ eintragen
- [ ] `structure_view.ts` aufteilen (jetzt 353 Zeilen, Grenze ca. 300)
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
- Ältere Testnotizen mit Strich oder Buchstaben-Suffix im Dateinamen bleiben gültig; der Dateiname ist für die Struktur egal

## Notizen zur letzten Sitzung

- 2026-12-02: Drag & Drop zwischen Zeilen: Lücke über jeder Zeile gehört zur Zeile (unsichtbares `::before`, kein toter Spalt mehr), Randzonen der Ordner 30 % statt 25 % (`src/drop_zone.ts` mit Tests), Einfügelinie mittig in der Lücke (`::after`), unter einem offenen Ordner-Kopf heißt „danach“ jetzt „vor das erste Kind“. In Obsidian getestet. Bereiche Folders, Orphans, Trash mit deutlicher Trennlinie davor (2 px).

- 2026-12-02: Handy: Suchfeld war unsichtbar, weil Obsidian Drawer-Toolbars am Phone `position: absolute` unten anheftet; im sticky Header lag die Leiste über dem Suchfeld → `position: static` für unsere Toolbar. Dialoge „Neue Notiz“ und „Titel ändern“ auf Mobilgeräten oben (Klasse `moc-tree-top-modal`). Test am Handy offen.

- 2026-11-26: Spalte „Folders“ in `notes.md` wird jetzt sortiert. Vorher folgte sie der Reihenfolge von `getMarkdownFiles()`, die sich zwischen Android und Desktop unterscheidet. Deshalb haben Handy und Tablet die Zeile von `hand_school` abwechselnd umgeschrieben. In Obsidian geprüft.

- 2026-11-23: Strukturdatei verschlankt: Tabelle nach `notes.md` ausgelagert, Notizen im Ablageordner nur mit Dateinamen, Pfad-Spalte nur bei abweichendem Ort, Aliasse ohne Titel-Wiederholung, `[folder]`-Markierung im Baum weg (fett reicht), Such-Hinweis im Kopf. Spalte „Folders“ bewusst behalten (grep). Danach war `structure.md` im echten Vault noch 42 KB, deshalb zeigt der Baum jetzt nur Ordner mit Notizzahl (ca. 10 KB). In Obsidian noch zu testen.
- 2026-11-19: „Hier ablegen“ ganz oben und farbig im Kontextmenü; Ordnerzeilen mit eigenem Text in der Ordner-Notiz zweigeteilt (links aufklappen, rechtes Drittel abgedunkelt mit „>“-Spitze öffnet die Notiz). Committet als `cb4c820`, Test in Obsidian und auf dem Tablet offen.
