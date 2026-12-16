# DSV-BW-Datenschutz

Datenschutzunterlagen für die Werkzeuge der Digitalen Schulverwaltung BW (https://dsv-bw.hhs.karlsruhe.de):
Eintrag ins Verzeichnis der Verarbeitungstätigkeiten, Auftragsverarbeitungsverträge, Datenschutzhinweise.

## Generator

`generator/index.html` im Browser öffnen (Doppelklick genügt, kein Server, keine Installation). Ein kurzes Interview
fragt Schule, Datenschutzbeauftragte/n, Betriebsmodell und Einstellungen ab; daraus entstehen Word-Dokumente:

| Dokument | Zweck |
|---|---|
| Verzeichnis von Verarbeitungstätigkeiten | Eintrag nach Art. 30 DSGVO in der Gliederung des KM-Formulars (Nr. 1–8), übernehmbar in vvbw-online |
| Datenschutzhinweise zur Online-Anmeldung | Informationen nach Art. 13 DSGVO; auf der Homepage veröffentlichen und im Einwilligungsfeld des Formulars verlinken |
| Baustein Homepage-Datenschutzerklärung | Abschnitt für die allgemeine Datenschutzerklärung (KM-Muster) |
| Technische und organisatorische Maßnahmen | Anlage zum Verzeichnis (Nr. 7) und Anlage 2 zu Auftragsverarbeitungsverträgen |
| Auftragsverarbeitung | Welche Verträge nötig sind, mit welcher KM-Vorlage, und was in Nr. 1, 2, 4 und die Anlagen gehört |
| Folgenabschätzung | DSFA nach Art. 35 DSGVO und VwV Nr. 1.9: Schwellwert, Team, Beschreibung, Verhältnismäßigkeit, Risiken mit Matrix der KM-Hinweise zur Risikoanalyse, Maßnahmen, Restrisiko und Entscheidung |
| Prüfliste | Offene Punkte: Folgenabschätzung, Löschroutine, Hinweise zu den Formularfeldern |

- Gelb markierte Stellen fehlen noch; orange Absätze sind Hinweise an die Schule und vor Gebrauch zu löschen.
- Für ondisos können die Anmeldeformulare (JSON-Text aus dem Formular-Editor) eingelesen werden. Der Generator
  leitet daraus die Datenkategorien ab und warnt z. B. vor Religion oder Verkehrssprache in der Anmeldung (VwV Nr. 1.4).
- Antworten bleiben im Browser (localStorage) und lassen sich als JSON-Datei speichern und weitergeben.
  Formulare werden nur in diese Datei übernommen, nicht in den Browser-Speicher.
- Nichts wird übertragen: Die Seite lädt nur ihre eigenen Dateien und verbietet per Content-Security-Policy Verbindungen zu anderen Servern.

Tests (Node 22+, keine Pakete):

```bash
node --test "generator/tests/*.test.mjs"
```

### Aufbau

- `js/core.js` – Dokumentmodell (Blöcke), HTML- und Textausgabe, Werkzeug-Registry
- `js/docx.js` – DOCX-Schreiber ohne Abhängigkeiten (unkomprimiertes ZIP + WordprocessingML)
- `js/survey-analyse.js` – SurveyJS-Formulare lesen, Felder Kategorien zuordnen, Warnungen
- `js/gemeinsam.js` – Fragen und Textbausteine für alle Werkzeuge (Schule, DSB, Schulträger, Rechtsgrundlagen, Betroffenenrechte, LfDI)
- `js/werkzeuge/<werkzeug>.js` – Fragen und Dokumente je Werkzeug; meldet sich mit `DSV.registriere({...})` an

Ein weiteres Werkzeug: Faktenblatt unter `tools/<werkzeug>/fakten.md` anlegen, `js/werkzeuge/<werkzeug>.js` nach dem
Muster von ondisos schreiben, in `index.html` und im Test einbinden.

## Unterlagen

- [grundlagen/vwv-und-km-vorlagen.md](grundlagen/vwv-und-km-vorlagen.md): VwV „Datenschutz an öffentlichen Schulen“, KM-Vorlagen, Löschfristen, welche AVV-Vorlage wann (gilt für alle Werkzeuge)
- [tools/ondisos/fakten.md](tools/ondisos/fakten.md): datenschutzrelevante Fakten zu ondisos (Grundlage der Textbausteine)
- [quellen/](quellen/): Textauszüge der KM-Dokumente und die Muster-AVV-DOCX des Staatlichen Schulamts

Werkzeuge der Suite (Stand 16.12.2026): ondisos (im Generator), VertretungsFlow, WalletStudentID (mit Student-ID-portal
und Student-ID-Kortpress), E-komo-mai, OpenBrowserSignage, SelfServices, ASV-Zeugnis-Archiv, asv-exporter.

## Vor einer Veröffentlichung prüfen

- Geltung der VwV vom 4.7.2019.
- E-Mail-Adresse des LfDI (`js/gemeinsam.js`, `DSV.LFDI`); die Anschrift Heilbronner Straße 35 gilt seit 22.12.2025.
- Die Texte sind Entwürfe ohne Rechtsberatung; die Schule verantwortet sie mit ihrer/ihrem Datenschutzbeauftragten.

Entschieden: Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. e DSGVO (VwV Nr. 1.1.1 und Anlage 2), nicht Buchst. c,
wie es das KM-Formular zum Verzeichnis für Stammdaten nennt.
