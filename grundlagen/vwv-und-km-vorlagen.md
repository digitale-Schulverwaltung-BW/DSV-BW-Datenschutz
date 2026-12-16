# Rechtsrahmen und KM-Vorlagen (gilt für alle DSV-BW-Werkzeuge)

Stand der Recherche: 16.12.2026. Textauszüge der Quellen unter [../quellen/km-bw/](../quellen/km-bw/).

## Quellen

- VVT-Seite des KM: https://it.kultus-bw.de/,Lde/Startseite/IT-Sicherheit/Verzeichnis+der+Verarbeitungstaetigkeiten
  Nur Hinweise und Link auf vvbw-online (https://vvbw.kultus-bw.de). Mustervorlagen liegen dort hinter dem Login
  (Dienststellenschlüssel); genannt werden ASD-BW, SVP-BW, paedML, Moodle, Lernstand, VERA, Kompetenzanalyse,
  Stundenplan, Blanko. Keine Vorlage für Anmeldung oder ASV-BW genannt.
- Hauptfundus: https://it.kultus-bw.de/,Lde/Startseite/IT-Sicherheit/Datenschutz+an+Schulen
  - `dl-rechtsgrundlagen`: VwV, Anlage 2 „Aufnahmebogen Schüler“, Anlage 4 „Merkblatt Betroffenenrechte“
  - `dl-formulare`: „EU-DSGVO Formular Erstellung Verzeichnis Verarbeitungstätigkeiten“ (DOCX, 28.03.2019),
    „Vorlage ADV“ und „Vorlage ADV Anlage1“ (02/2021), Hinweise zur ADV, Vorlage Benennung DSB,
    Muster gemeinsame Verantwortung (Art. 26), Einwilligungsvorlagen
  - `dl-hinweise`: „Hinweise zu Angaben im Internetauftritt von Schulen“ (04/2026, mit Muster-Datenschutzerklärung,
    Muster-Impressum), Informationspflicht Art. 13/14, DSFA-Handreichung und -Hinweise, TOM, Risikoanalyse
  - `dl-auftragsverarbeitungsvertrag-schule-schultraeger` (30.07.2025): Muster-AVV mit Anlagen 1–3
    (identisch mit den DOCX in [../quellen/schulamt-avv-docx/](../quellen/schulamt-avv-docx/))
  - `dl-service`: FAQ Datenschutz an Schulen (05/2024)
  - `dl-datenloeschungarchiv`: Bewertungsmodell des Landesarchivs

## VwV „Datenschutz an öffentlichen Schulen“

Vom 4. Juli 2019, Az. 13-0557.0/106, in Kraft seit 1.8.2019 (PDF beim KM am 02.04.2026 neu eingestellt, Inhalt unverändert).
Offen: ob die Geltungsdauer verlängert wurde.

| Nr. | Inhalt | Bedeutung für die Werkzeuge |
|---|---|---|
| 1.1 / 1.1.1 | Rechtsgrundlage Art. 6 Abs. 1 lit. e DSGVO i. V. m. § 4 LDSG, wenn für den Auftrag nach § 1 SchG **erforderlich** (nicht nur nützlich); daneben § 115 SchG, Einwilligung | Standard-Rechtsgrundlage in VVT und Art.-13-Hinweis |
| 1.1.2 | Einwilligung muss wirklich freiwillig sein; Schule bewahrt sie auf, Betroffene erhalten Kopie | Einwilligungsfelder dokumentieren |
| 1.2 | Pflichtangaben Art. 13, bei Formularen „darauf abzudrucken“ | Datenschutzhinweis am Formular |
| 1.4 | Verkehrssprache und Religion = besondere Kategorien; laut SchulStatDVV erst nach tatsächlicher Aufnahme | Anmeldeformulare: nicht vor Aufnahme erheben |
| 1.5.1 / 1.5.3 | Löschen, sobald nicht mehr erforderlich; vorher dem Archiv anbieten (LArchG) | Löschkonzept |
| 1.8 | VVT durch die Schulleitung, ausdrücklich auch „web-basierte Verfahren“; vor der ersten Verarbeitung | jedes Werkzeug braucht einen Eintrag |
| 1.9 | DSFA insbesondere bei automatisierter Verarbeitung von Daten Minderjähriger; DSB beteiligen; Restrisiko → LfDI (Art. 36) | Schwellwertanalyse je Werkzeug |
| 1.10 | Datenpanne: LfDI möglichst binnen 72 h, Kopie an DSB und Schulaufsicht | Notfallhinweis |
| 1.11 | DSB je Schule (schriftlich benannt, Personalrat beteiligt); veröffentlicht werden Kontaktdaten, nicht der Name | Platzhalter „Kontakt DSB“ |
| 1.14 | Server außerhalb der Schule (Schulträger, Rechenzentrum, Cloud) = Auftragsverarbeitung; Verantwortung bleibt bei der Schule; KM-Mustervertrag empfohlen; Anbieter/Server außerhalb der DSGVO unzulässig. Laut FAQ auch Wartung mit möglichem Datenzugriff | AVV je Betriebsmodell |
| 2.1 | Ab 16 Jahren in der Regel einsichtsfähig | Wer willigt ein? |
| 2.2.1 | Elektronisches Aufnahmeformular (z. B. Schulhomepage): Transportverschlüsselung zwingend, Orientierung an Anlage 2 | HTTPS Pflicht |
| 2.5.2 | Einschränkung statt Löschung bei schutzwürdigem Interesse | |
| 2.5.3 | Löschfristen (siehe unten) | |

### Anlage 2 (Aufnahmebogen)

- Ausgefüllter Bogen erst nach tatsächlicher Aufnahme entgegennehmen.
- Bei der Anmeldung keine Pflicht, ihn vollständig auszufüllen; mit (*) markierte Felder sind freiwillig, Ausfüllen = Einwilligung.
- Enthält einen fertigen Block zur Informationspflicht und verweist für die Löschung auf die Fristen der VwV.

### Löschfristen (Nr. 2.5.3, gleichlautend FAQ 05/2024)

| Unterlage | Frist |
|---|---|
| Schülerkarteikarten, Schülerlisten (Papier), Abschluss- und Abgangszeugnisse | 60 Jahre nach Verlassen |
| Schülerakten, sonderpäd. Gutachten, Lern- und Förderpläne, Übergangsempfehlungen | 2 Jahre nach Verlassen |
| Klassen- und Kurstagebücher | nach Ablauf der folgenden 5 Schuljahre |
| Notenlisten, Entschuldigungen, Fehlzeiten | nach Ende des nächsten Schuljahres |
| Prüfungsunterlagen | 5 Jahre nach Feststellung des Ergebnisses |
| Foto-Einwilligungen | 5 Jahre nach Erscheinen bzw. Entfernen von der Homepage |

Nicht aufgenommene Bewerberinnen und Bewerber: **keine ausdrückliche Frist**. Vorschlag (eigene Bewertung, mit DSB
abzustimmen): nach Nr. 1.5.1 löschen, sobald die Ablehnung bestandskräftig ist (Widerspruchsfrist 1 Monat, ohne
Rechtsbehelfsbelehrung 1 Jahr). Bei Aufgenommenen gehen die Daten in Schülerakte/ASV-BW über und folgen deren Fristen.

## KM-Formular Verzeichnis der Verarbeitungstätigkeiten

Spalten: Nr. | Inhalt | Erläuterungen.

1. Verantwortlicher, ggf. gemeinsam Verantwortlicher, Datenschutzbeauftragter (Kontaktdaten)
2. Zweck der Verarbeitung
3. Kategorien betroffener Personen und Kategorien personenbezogener Daten
4. Kategorien von Empfängern (auch Lehrkräfte der eigenen Schule; Dienstleister/Rechenzentrum ist „immer“ Empfänger), auch in Drittländern
5. Übermittlungen in Drittländer, Garantien
6. Vorgesehene Löschfristen
7. Allgemeine Beschreibung der TOM nach Art. 32 Abs. 1 (konkret: Rollen/Rechte, Passwortregeln, Protokollierung, https, Backup; Stichworte allein „unzulänglich“)
8. Einhaltung der Grundsätze nach Art. 5: 8.1 Rechtmäßigkeit/Treu und Glauben/Transparenz, 8.2 Zweckbindung, 8.3 Datenminimierung, 8.4 Richtigkeit, 8.5 Speicherbegrenzung, 8.6 Integrität und Vertraulichkeit

Widerspruch: Das Formular nennt für Stammdaten Art. 6 Abs. 1 **lit. c**, VwV und Aufnahmebogen **lit. e**. Wir folgen der VwV.

## Auftragsverarbeitung: welche Vorlage wann

| Konstellation | Vorlage |
|---|---|
| Server/Betrieb beim Schulträger oder kommunalen Rechenzentrum/Medienzentrum | KM-Muster Schule ↔ Schulträger (2025) mit Anlagen 1–3; Dienst unter Nr. 1 ergänzen, Datenkategorien ankreuzen, Anlage 2 (TOM) werkzeugspezifisch |
| Externer Dienstleister (Webhoster, WordPress-Hoster, Fernwartung) | KM „Vorlage ADV“ + Anlage 1 (2021); Anlage 2 (TOM) mit dem Dienstleister erstellen; KM empfiehlt Einzelzustimmung zu Subunternehmern (Nr. 4.1) |
| Schule betreibt selbst | kein AVV für das Werkzeug; VVT-Eintrag genügt (ggf. Schulträger-AVV für Verwaltungsnetz deckt Wartung) |

Die Schulamts-DOCX (= KM-Muster 2025) sind auf allgemeine IT des Schulträgers zugeschnitten: Kopierer,
Homepage-Hosting, Netze, Aktenvernichtung. Für ein Werkzeug sind nur die Felder Dienst (Nr. 1), Zweck (Nr. 2),
Datenkategorien (Nr. 4) und Anlagen 2/3 zu füllen.

## Datenschutzerklärung der Homepage

- KM-Muster in „Hinweise zu Angaben im Internetauftritt von Schulen“ (04/2026), Abschnitte: 1 Verantwortlicher/DSB,
  2 Erhebung und Speicherdauer (Kontaktformular, Dienstleister), 3 Rechte und Beschwerderecht beim LfDI,
  4 Website-Besuch (Logdaten, Cookies), 5 Links.
- Externer Hoster ist als Empfänger zu nennen; Erklärung muss vor jeder Formulareingabe abrufbar sein;
  nicht notwendige Cookies nur mit aktiver Einwilligung.
- Für Anmeldeverfahren zusätzlich: Informationsblock aus VwV-Anlage 2 und Anlage 4 „Merkblatt Betroffenenrechte“.

Beispiel HHS (https://www.hhs.karlsruhe.de/anmeldung-online-datenschutz/): nennt § 115 SchG i. V. m. SchulStatDVV,
§§ 7, 11, 2 Abs. 2 LDSG (alte Zählung) und die VwV; es fehlen DSGVO-Artikel, Speicherdauer, Empfänger, Rechte,
DSB und Beschwerderecht.

## Datenschutz-Folgenabschätzung (DSFA)

Quellen (it.kultus-bw.de → Datenschutz an Schulen → Hinweise, Textauszüge in [../quellen/km-bw/](../quellen/km-bw/)):
„Handreichung für die Durchführung einer DSFA“ (07/2017), „Hinweise zur DSFA nach Art. 35 und 36“ (07/2017),
„Hinweise zur Risikoanalyse“ (04/2019). Alle vor dem LDSG 2018; keine Schwellwert-Checkliste, keine Beispiel-DSFA.

- Erforderlich nach VwV Nr. 1.9 insbesondere bei automatisierter Verarbeitung von Daten Minderjähriger; laut Hinweisen
  immer bei systematischer Bewertung persönlicher Aspekte (Beispiel dort: Leistungsbeurteilung), umfangreicher
  Verarbeitung besonderer Kategorien und Überwachung öffentlicher Bereiche.
- Verantwortlich ist die Schule, „nicht der bDSB“; die/der DSB berät (Art. 35 Abs. 2). Team interdisziplinär,
  ggf. mit Auftragsverarbeiter; Standpunkt der Betroffenen bzw. des Personalrats ggf. einholen (Art. 35 Abs. 9).
- Schriftlich; Bericht nach Art. 35 Abs. 7 plus Restrisiken und Entscheidung. Kein festes Überprüfungsintervall,
  sondern bei Änderungen („iterativer Prozess“).
- Hohes Restrisiko → Konsultation der Aufsichtsbehörde vor Beginn (Art. 36).

Methode (Hinweise zur Risikoanalyse): Schwere und Eintrittswahrscheinlichkeit je vier Stufen
(vernachlässigbar, begrenzt, wesentlich, maximal). Schwere vorbelegt nach Datenart: Name/Klasse vernachlässigbar;
Geburtsdaten, Kontaktdaten begrenzt; Noten, Leistungs- und Verhaltensdaten wesentlich; Gesundheit, Religion,
Herkunftsland, Verkehrssprache maximal. Matrix (Zeile Schwere, Spalte Wahrscheinlichkeit 1–4):

| Schwere | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| 4 maximal | Risiko | Risiko | hoch | hoch |
| 3 wesentlich | Risiko | Risiko | Risiko | hoch |
| 2 begrenzt | gering | Risiko | Risiko | Risiko |
| 1 vernachlässigbar | gering | gering | Risiko | Risiko |
