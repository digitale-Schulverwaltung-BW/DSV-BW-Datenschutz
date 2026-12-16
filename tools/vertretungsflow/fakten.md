# VertretungsFlow: datenschutzrelevante Fakten

Erhoben am 16.12.2026 aus dem Code, Release v1.1.0 (Commit 31328dc). Belege als `Datei:Zeile` im
VertretungsFlow-Repository.

## Zweck und Ablauf

- Lehrkräfte melden geplante Abwesenheiten; VertretungsFlow holt die betroffenen Stunden aus WebUntis, die Lehrkraft
  ergänzt Vertretungshinweise; Genehmigung durch Abteilungsleitung/Planung/Admin, danach „eingetragen“ durch die
  Vertretungsplanung (`backend/app/services/absence_service.py`).
- Rollen: teacher, dept_head, planner, admin (`backend/app/models/models.py:22-28`).
- Sichtbarkeit: Lehrkräfte nur eigene; **dept_head, planner und admin sehen alle Abwesenheiten der Schule**
  (`backend/app/services/permission_service.py:28-33`), keine Begrenzung auf die eigene Abteilung.
- Gründe (feste Liste `ALLOWED_REASONS`, `backend/app/schemas/schemas.py`): Fortbildung, Prüfung, Exkursion, Privat,
  Dienstlich, Sonstiges.
- **„Krank“ entfernt nach v1.1.0:** VertretungsFlow ist für geplante Abwesenheiten da; Krankmeldungen kommen meist
  telefonisch und laufen über den Dienstweg. Ältere Datensätze mit `sick` bleiben lesbar (`LEGACY_REASONS`), erscheinen
  in Oberfläche und Mails neutral als „Abwesenheit“ und verschwinden mit der automatischen Löschung. In v1.1.0 war
  „Krank“ wählbar (Gesundheitsdatum, Art. 9 DSGVO) und stand als „Krankheit“ in den Mails.
- Freitexte: Begründung (Pflicht bei Privat/Sonstiges, bis 2000 Zeichen), Klassen bei Exkursion, Bemerkungen an
  Schulleitung/Planung, Hinweise je Stunde, Nachrichtenverlauf (Rückfragen/Antworten).
- Anhänge bei jedem Grund (PDF/JPG/PNG, bis 5 Dateien à 10 MB) → Atteste möglich.
- Vorausgefüllte PDF-Formulare (Dienstreiseantrag LBV 1201, außerunterrichtliche Veranstaltung 1211) mit Name, Daten,
  Begründung, Klassen (`backend/config/pdf_form_mappings.json`).

## Gespeicherte Daten (PostgreSQL)

- `users`: Benutzername, E-Mail, Name, Rolle, WebUntis-Kürzel.
- `absences`: Grund, Zeitraum, Status, wer/wann genehmigt/erledigt, Begründung, Bemerkungen, Klassen.
- `affected_lessons`: Datum, Stunde, Fach, Klasse, Raum, Hinweis. **Keine Schülerdaten**, nur Klassenbezeichnungen.
- `absence_attachments`: Originaldateiname, Datei im Dateisystem (UUID-Name, `backend/uploads`).
- `absence_messages`: Nachrichten mit Autor.
- `notifications`: im Code nie beschrieben (ungenutzt).
- WordPress-Usermeta: Rolle und WebUntis-Kürzel.
- Keine Verschlüsselung at rest (DB-Volume, Uploads).

## Externe Systeme

- **WebUntis** (Untis GmbH, Cloud, Standard `neilo.webuntis.com`): nur lesend per JSON-RPC mit technischem
  Lehrer-Account; zu WebUntis gehen nur Zugangsdaten, Lehrer-ID, Zeitraum. Zurück: Stundenplan (Fach, Klasse, Raum,
  Zeiten). Kürzel anderer Lehrkräfte werden gelesen, nicht gespeichert.
- **WordPress** (Standardbetrieb): Login über WordPress, React-Oberfläche per Shortcode, REST-Proxy zum Backend mit
  Shared Secret und Nutzerdaten in Headern.
- **Keine Drittanbieter-Ressourcen** nach v1.1.0: React/ReactDOM stecken im Vite-Bundle des Plugins (Commit d012574).
  In v1.1.0 lud das Plugin sie zusätzlich bei jedem Aufruf von unpkg.com, ohne SRI → IP-Adresse der Lehrkraft an Dritte.
- **E-Mail (SMTP)**: Benachrichtigungen an Abteilungsleitungen (optional), Planung, Admins bei Einreichung mit
  **Name und Grund im Klartext** (z. B. „Privat“), Zeitraum, Link; Rückfragen mit Volltext; keine Anhänge,
  keine Begründung. TLS je nach Port (465/587; Port 25 ohne TLS möglich).
- **LDAP** nur im Standalone-Modus (nicht Standard); ohne Zertifikatsprüfung.

## Zugriff und Sicherheit

- WordPress-Modus: Backend vertraut Shared Secret und Headern des Proxys; 2FA nur, wenn WordPress es bietet.
- Rate-Limits je Endpunkt; Security-Header inkl. HSTS; Prüfung auf Standard-Secrets beim Start.
- Keine Mandantentrennung (eine Instanz je Schule).
- Backend spricht nur HTTP, im Produktions-Compose auf allen Interfaces (`docker-compose.prod.yml:75-85`); TLS über
  Reverse-Proxy vorausgesetzt. SSL-Prüfung im WP-Proxy abschaltbar.
- Mögliche CSRF-Schwäche: `allow_cookie_auth` für Proxy-Routen (`class-api-proxy.php:26-52`), ungeprüft.

## Protokolle

- Audit-Zeilen im Anwendungslog (stdout): Nutzer angelegt/geändert (mit E-Mail), Genehmigung/Ablehnung/Erledigung,
  Upload/Löschung mit Original-Dateinamen. Keine Audit-Tabelle; IP aus ungeprüften Headern.
- Weitere Logs: E-Mail-Empfänger und Betreff (Name), Lehrernamen aus WebUntis.
- Aufbewahrung nicht konfiguriert (Docker-Logtreiber, Standard ohne Rotation).

## Löschung

- Täglich 02:00: Abwesenheiten, deren Ende mehr als `ABSENCE_RETENTION_DAYS` (Standard 90) zurückliegt, werden samt
  Stunden, Nachrichten und Dateien gelöscht, unabhängig vom Status (`backend/app/core/config.py:82-88`).
- Anhänge werden beim Status „eingetragen“ sofort gelöscht.
- **Nie gelöscht:** Benutzerdatensätze, Logs, Datensicherungen. Keine Auskunfts-/Exportfunktion.

## Konsequenzen für die Dokumente

- Beschäftigtendaten: Rechtsgrundlage Art. 6 Abs. 1 Buchst. c/e, Art. 88 DSGVO i. V. m. § 15 LDSG. Gesundheitsdaten
  nur noch, wenn Lehrkräfte sie entgegen dem Hinweis in Freitexte oder Anhänge schreiben (dann Art. 9 Abs. 2 Buchst. b);
  der Generator fragt die Version ab (v1.1.0 noch mit „Krank“).
- Personalrat: Leistungs- und Verhaltenskontrolle technisch möglich → Mitbestimmung (LPVG), Dienstvereinbarung.
- DSFA: mögliche Verhaltenskontrolle + schulweite Einsicht + Mailversand → Folgenabschätzung empfehlenswert.
- Code-Befunde v1.1.0 (Rollen ohne Abteilungsbezug, Grund in Mails, Logs, CSRF) gehören als Hinweise in die
  Prüfliste; Behebung im VertretungsFlow-Repository.
