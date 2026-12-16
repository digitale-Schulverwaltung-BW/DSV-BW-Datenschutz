# ondisos: datenschutzrelevante Fakten

Erhoben am 16.12.2026 aus dem Code (Stand nach Commit f503400, Version 3.3 in Arbeit). Belege als `Datei:Zeile`
im ondisos-Repository.

## Architektur

- Backend (PHP 8.2, MySQL 8, optional ClamAV) in der Verwaltungs-DMZ; Betrieb durch Schulträger, Medienzentrum oder Schule (`docs/betreiber/betriebsmodell.md`).
- Frontend auf dem Webserver der Schule (Standalone-PHP oder WordPress-Plugin). Besucher sprechen nur mit dem Frontend; das Frontend ruft das Backend serverseitig auf, HMAC-SHA256 mit Zeitstempel und Nonce.
- Ports ab 3.3: 9080 Oberfläche + API, 9081 nur API. TLS über Reverse-Proxy (HTTPS laut Doku Pflicht).
- Keine Warteschlange im Frontend: Ist das Backend nicht erreichbar, schlägt das Absenden fehl. Frontend-Cache enthält nur Formularkonfiguration (max. 7 Tage), darin `notify_email`.
- Formulare mit `db:false` speichern nichts, sie gehen nur per E-Mail.

## Gespeicherte Daten

- `anmeldungen.data`: alle Formulardaten als JSON, auch Unterschrift als PNG. Spalten `name`, `email`, Status, Zeitstempel.
- Uploads: `uploads/tenant-<id>/`, nur über authentifizierten Download.
- **Keine Verschlüsselung at rest** außer TOTP-Secrets (libsodium). Platten-/Backupverschlüsselung ist Betreiberaufgabe.
- Signatur-Übergabe (Smartphone): max. 10 Minuten gespeichert.
- PDF/Excel werden bei Bedarf erzeugt, nicht gespeichert.
- IP und User-Agent der Anmeldung werden **nicht** gespeichert und seit dem Fix vom 16.12.2026 auch nicht mehr ans Backend gesendet. Für das Rate-Limit geht eine pseudonyme Kennung (HMAC der IP mit dem Schul-Secret) ans Backend.

## Erhobene Daten (Vorlagen `backend/resources/survey-templates/`)

Person, Anschrift, Kontakt, Erziehungsberechtigte, Vorbildung/abgebende Schule, Ausbildungsbetrieb, Uploads
(Zeugnisse, Ausbildungsvertrag, Gesellenbrief), Unterschrift, Freitext. Meister: berechnetes Ranking/Anmeldenote
und Warteliste (automatisierte Bewertung → Art. 22 prüfen).

**Konflikt mit VwV Nr. 1.4:** Baustein „Herkunft“ und Beispiel `gs` (Pflichtfeld) erheben Religion; Muttersprache/Verkehrssprache, Staatsangehörigkeit, Geburtsland ebenfalls schon bei der Anmeldung.

Formulare sind frei editierbar → Datenkategorien je Schule aus dem Survey-JSON ableiten.

## Empfänger und Übermittlungen

- E-Mail an `notify_email` der Schule mit allen Feldern im Klartext, per PHP `mail()` vom Frontend-Server (kein SMTP-Auth, keine TLS-Kontrolle). Reply-To = Bewerber.
- Keine Bestätigungsmail an Bewerber/Eltern; stattdessen PDF-Link im Browser (Token 30 min, max. 24 h, nicht widerrufbar).
- Excel-Export für ASV-BW-Import durch das Sekretariat.
- Optional Nominatim (OpenStreetMap Foundation, UK): Anschrift beim Excel-Export für „Teilort“; nur wenn `NOMINATIM_CONTACT` gesetzt (Standard aus). UK: Angemessenheitsbeschluss.
- Keine CDNs, kein Tracking, kein Captcha; SurveyJS und Schriften lokal.
- WordPress-Updateprüfung an gitlab.hhs.karlsruhe.de (ohne Website-Adresse), abschaltbar.

## Logs

- Audit-Log (`backend/logs/audit.log`): Ereignis, Benutzer, IP, Tenant, IDs; keine Inhalte; 90 Tage.
- Apache-Access-Log (combined): IPs, PDF-Tokens in URLs.
- PHP-Fehlerlog: seit dem Fix vom 16.12.2026 ohne E-Mail-Adressen, Dateinamen und Anschriften (nur PLZ bei Nominatim-Fehlern). Keine Rotation durch die Anwendung.

## Löschung

- Status: neu → exportiert → in Bearbeitung → akzeptiert/abgelehnt → archiviert.
- Auto-Expunge: archivierte Einträge `AUTO_EXPUNGE_DAYS` (Standard 90) nach letzter Änderung endgültig samt Uploads; ausgelöst durch Seitenaufrufe (max. alle 6 h), global für alle Schulen.
- **Lücken:** Papierkorb wird nie automatisch geleert; nicht archivierte Einträge werden nie automatisch gelöscht. Keine Anonymisierung.
- Backups laut Cron-Beispiel 30 Tage.

## Zugriffskontrolle

- Login Standard an; Rollen Platform-Admin und Schul-Admin; keine Sekretariatsrolle.
- bcrypt; keine Passwortregeln, Schul-Admins können Passwort nicht selbst ändern (Audit M4).
- TOTP-2FA (Pflicht für Platform-Admins im Mehrschulbetrieb), Recovery-Codes gehasht.
- Login-Drosselung, Netz-Allowlists je Plattform und Schule, Rate-Limits, CSRF, CSP mit Nonce, Mandantentrennung per `tenant_id`, IDOR-Versuche im Audit-Log.
- Schwachstellen: WordPress speichert das Schul-Secret im Klartext in `wp_options`; Frontend erzwingt HTTPS zum Backend nicht.

## Konsequenzen für die Dokumente

- AVV nötig, wenn Backend beim Schulträger/Medienzentrum oder Frontend bei externem Hoster liegt (Daten passieren den Frontend-Server, die Mail geht von dort).
- DSFA sehr wahrscheinlich nötig (VwV Nr. 1.9).
- Löschfrist für nicht Aufgenommene in VVT festlegen und in ondisos über Archivieren + Auto-Expunge umsetzen.
