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

## Nächste Schritte

1. Farbakzent auf dem Tablet prüfen
2. Im echten Vault prüfen: Strukturdatei per Git teilen, nach Pull auf zweitem Gerät keine Änderung an der Datei
3. Brotkrumen: Pfad der aktiven Notiz unter dem Suchfeld, Glieder anklickbar
4. README mit Nutzeranleitung, danach Version 0.2.0

## Offene Punkte und Ideen

- [ ] Strukturdatei im echten Vault prüfen: `structure.md` nur mit Ordnern (erwartet ca. 10 KB), danach im Skill `josias-notes` wieder „klein genug zum ganz Lesen“ eintragen
- [ ] `structure_view.ts` aufteilen (jetzt 344 Zeilen, Grenze ca. 300)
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

- 2026-12-04: Regel „Feld- und Wertnamen auf Englisch“ geprüft: Felder (`children`, `title`, `aliases`, `tags`, `moc-color`) passten schon; Standard des Papierkorb-Tags von `papierkorb` auf `trash` geändert (gespeicherte Einstellung bleibt). Test-Vault umgestellt und in Obsidian getestet; echter Vault nutzte schon `trash`, keine Umstellung nötig.

- 2026-12-02: Farbakzent für Zweige (7a–7c): `moc-color` an Ordnern der obersten Ebene (`src/branch_color.ts` mit Tests, `index.colors`), Klasse `moc-tree-branch moc-tree-color-<name>` am obersten Ordner, Rest per CSS-Vererbung: getönte Flächen (a), farbige Ordner-Symbole auch auf dem Weg zur aktiven Notiz (b). Kontextmenü „Farbe“ öffnet ein zweites Menü mit Farbpunkten und „Keine“ (`src/branch_color_menu.ts`, zeilenweise per `set_scalar`/`remove_key`). Zeile zu `moc-color` in der Erklärung von `structure.md`. In Obsidian getestet; Tönung danach von 1,5 auf 2 verstärkt (`--moc-tree-branch-strength`). Abstand über obersten Ordnern 4 px statt 12 px, Lücke gehört als Ablagefläche zur Zeile; Tönung auch zugeklappt ausprobiert und verworfen.

- 2026-12-02: Drag & Drop zwischen Zeilen: Lücke über jeder Zeile gehört zur Zeile (unsichtbares `::before`, kein toter Spalt mehr), Randzonen der Ordner 30 % statt 25 % (`src/drop_zone.ts` mit Tests), Einfügelinie mittig in der Lücke (`::after`), unter einem offenen Ordner-Kopf heißt „danach“ jetzt „vor das erste Kind“. In Obsidian getestet. Bereiche Folders, Orphans, Trash mit deutlicher Trennlinie davor (2 px).
