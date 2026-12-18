# DSV-BW-Datenschutz

Datenschutzunterlagen für die Werkzeuge der Digitalen Schulverwaltung BW: statischer Generator (`generator/`), der
aus einem Interview Verzeichniseintrag, Datenschutzhinweise, TOM, DSFA, Auftragsverarbeitung und Prüfliste als
Word-Dokumente erzeugt. Überblick und Werkzeugliste: [README.md](README.md).

## Befehle

```bash
node --test "generator/tests/*.test.mjs"                         # alle Tests (Node 22+, keine Pakete)
python3 -m http.server 8765 --bind 127.0.0.1 --directory generator  # Browserprüfung unter http://127.0.0.1:8765
git push all main                                                # nur nach Rückfrage; Remote „all“ = GitLab, GitHub, Codeberg
```

Nach dem Push prüfen: `for u in $(git remote get-url --all --push all); do git ls-remote $u main; done`.

## Generator

- Reines JavaScript ohne Abhängigkeiten und ohne Build, Namensraum `globalThis.DSV`; läuft auch über `file://`.
  Die CSP in `index.html` (`connect-src 'none'`) bleibt so: nichts nachladen, nichts senden.
- Ladereihenfolge in `index.html`: `core`, `docx` (eigener DOCX-Schreiber), `survey-analyse`, `gemeinsam`,
  `bausteine`, `werkzeuge/*`, `app`. Tests laden dieselben Dateien per `require`.
- Dokumente sind Blocklisten (`h1/h2/h3/p/small/note/ul/table/pagebreak`); im Text `**fett**` und `[[Lücke]]`
  (`DSV.LUECKE`), die `DSV.alsText` als `[Lücke]` ausgibt – Tests prüfen gegen diese Form.
- Gemeinsames: `gemeinsam.js` (Verantwortlicher, Kopf, Rechte, Rechtsgrundlagen, LfDI), `bausteine.js`
  (`avSammler`, `standardAuftragsverarbeiter`, `avvDokument`, `risikenBewerten`, `dsfaRisikoBloecke`).
- Antworten: Schule/DSB/Schulträger gemeinsam, der Rest je Werkzeug (`localStorage`, Schlüssel
  `dsv-bw-datenschutz.antworten.v1`, Format `version: 2`).

## Neues Werkzeug aufnehmen

1. Code des Werkzeugs lesen und `tools/<werkzeug>/fakten.md` mit Belegen `Repository:Datei:Zeile` schreiben.
2. `generator/js/werkzeuge/<werkzeug>.js` mit `DSV.registriere({ id, name, formulare, fragen, auftragsverarbeiter,
   risiken, dokumente })`; Vorbild `walletstudentid.js` bzw. `vertretungsflow.js`.
3. Skript in `index.html` eintragen, Tests unter `generator/tests/<werkzeug>.test.mjs`, README (Werkzeugliste,
   Faktenblatt) ergänzen, im Browser prüfen.

## Konventionen

- Rechtsrahmen: VwV „Datenschutz an öffentlichen Schulen“ und KM-Vorlagen, siehe
  [grundlagen/vwv-und-km-vorlagen.md](grundlagen/vwv-und-km-vorlagen.md). Schuldaten: Art. 6 Abs. 1 Buchst. e
  DSGVO (entschieden, siehe README). DSFA nach der KM-Risikomatrix (`DSV.risikenBewerten`).
- Unterscheidet sich der Datenschutz zwischen Versionen eines Werkzeugs, fragt der Generator die Version ab
  (`vf_version`, `portal_version`, `wallet_version`) und schreibt die Texte je Stand.
- Code-Befunde kommen als Hinweise in die Prüfliste; behoben werden sie im Repository des Werkzeugs (eigener
  Commit dort), danach Versionsfrage und Faktenblatt anpassen.
- Dokumente siezen; im Chat duzen. Commits auf `main`, nur explizit stagen (`git add <Datei>`).

## Offene Punkte (Stand 17.12.2026)

- Noch nicht im Generator: OpenBrowserSignage, SelfServices, ASV-Zeugnis-Archiv, asv-exporter
  (Repositories liegen neben diesem Ordner).
- VertretungsFlow: Der Generator fragt „v1.2.0 oder neuer“; die Änderungen (`0ab0d88`) liegen noch auf dem Branch
  `fix/datenschutz-audit`, Release v1.2.0 steht aus.
- Student-ID-portal 1.1.0 (`9c244a1`): Versionsnummer im Plugin, Release-Tag fehlt. Das mitgelieferte
  Fat-Free-Framework läuft nicht unter PHP 8.6 („Invalid opcode“ in `lib/base.php`); geprüft wurde mit PHP 8.3.
- WalletStudentID: Abgelaufene Ausweise behalten ihre Daten bei Google (nur beim Sperren überschrieben).
- E-komo-mai: Audit-Befunde in `35fb9a4` umgesetzt; der Generator fragt „Dezember 2026 oder neuer“ (`ekomo_version`).
  Kein Release-Tag; `35fb9a4` liegt bisher nur auf GitLab, GitHub und Codeberg stehen noch auf `e256efd`.
- Mit der/dem DSB klären: Rolle von Google (Auftragsverarbeiter oder eigener Verantwortlicher), Grundlage der
  Übermittlung in die USA; bei VertretungsFlow Personalrat (LPVG).
