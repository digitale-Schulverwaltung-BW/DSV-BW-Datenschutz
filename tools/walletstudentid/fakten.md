# WalletStudentID mit Student-ID-portal: datenschutzrelevante Fakten

Erhoben am 16.12.2026 aus dem Code. Stand: WalletStudentID `v2.0-164-g629b975` (10.12.2026), Student-ID-portal
`1.0.0-31-g792abe2` (29.07.2026), Student-ID-Kortpress (27.03.2026, abgelöst). `WalletStudentID-ui` ist ein
aufgegebener Vorläufer und wird nicht betrachtet. Belege als `Repository:Datei:Zeile`.

Die Abschnitte unten beschreiben diese alten Stände; die Änderungen der neuen Versionen stehen im nächsten
Abschnitt. Der Generator fragt die Version ab (`portal_version`, `wallet_version`).

## Änderungen in Student-ID-portal 1.1.0 (`9c244a1`) und WalletStudentID `a9b234f` (17.12.2026)

Student-ID-portal 1.1.0 (geprüft mit PHP 8.3 im Container gegen eine Test-CSV):

- Prüfseite ohne Geburtsdatum; internal liefert nur Initialen (und das Geburtsdatum für die Registrierung).
- Geburtsdatum-Abfrage: nach 5 Fehlversuchen je ID und Stunde gesperrt (Zähler in einer Datei im Temp-Ordner bzw.
  als WordPress-Transient); im WordPress-Plugin für neue Installationen voreingestellt.
- Austrittsdatum geprüft: Ausgetretene sind bei Prüfung und Registrierung ungültig, werden nicht verlängert.
  Admin-Aktion „Ausweise Ausgetretener sperren“; Löschen auch für IDs, die nicht mehr in der CSV stehen.
- `validLong()` ohne festes Datum.
- `PORTAL_KEY`: gemeinsamer Schlüssel (Header `X-Portal-Key`), sonst 403 auf allen Routen außer `/admin` –
  betrifft auch `/lookup` und `/ID/{email}`.
- `ADMIN_CIDR` leer = nur 127.0.0.1; Admin-Aktionen nur per POST mit CSRF-Token.
- Logs ohne Antwortinhalte; `.htaccess` sperrt `*.log`; WordPress protokolliert nur bei `WP_DEBUG`.
- Datenschutz-Link konfigurierbar (`PRIVACY_URL` bzw. Plugin-Einstellung); `head.html`/`foot.html` des
  eigenständigen Frontends verweisen weiter auf hhs.karlsruhe.de (Vorlage, von der Schule anzupassen).

WalletStudentID nach v2.0:

- Sperren überschreibt bei Google Header („Ungültig“), Subheader, Textfelder und Barcode
  (`voidedGoogleObjectPatch()`); abgelaufene Ausweise behalten ihre Daten bei Google (nur `EXPIRED`).
- `GET /v1/passes`: ID, external_id, Status (für Verlängern und Sperren im Portal).
- Request-Log ohne `token`; Container als Benutzer `node`; Postgres ohne veröffentlichten Port, Passwort aus
  `POSTGRES_PASSWORD`; App auf 127.0.0.1:3000; Verwaltungsoberfläche ohne Google Fonts.
- Unverändert: Verwaltungsanmeldung per API-Schlüssel, `/docs` ohne Anmeldung, RLS wirkungslos, keine Log-Rotation.

## Bausteine und Datenfluss

- **Student-ID-portal** (Schule):
  - *external*: Seiten `/ID/r/{UUID}` (Registrierung) und `/ID/v/{UUID}` (Prüfung) auf der Schulhomepage, als
    WordPress-Plugin oder eigenständig. Hält keine Schülerdaten.
  - *internal*: Server im Schulnetz mit der Schülerliste als CSV-Datei (Export aus ASV-BW), ohne Datenbank.
  - external ruft internal auf (Richtung DMZ → Schulnetz); internal ruft den Wallet-Server auf.
- **WalletStudentID** (Wallet-Server, mandantenfähig, eine Schule = ein Mandant): erzeugt Apple- und Google-Pässe.
  Standard-Ziel im Portal ist `verwaltung-wallet.hhs.karlsruhe.de` (`Student-ID-portal:internal/config-sample.php:7`),
  d. h. andere Schulen nutzen ggf. die Instanz der HHS → Auftragsverarbeitung.
- **Ablauf:** Die Schule verteilt per Serienbrief einen QR-Code mit `https://<schule>/ID/r/{UUID}` (UUID = ASV-
  Schüler-ID). Die Schülerin/der Schüler gibt das Geburtsdatum ein (`require_birthday`, Standard an), wählt Apple
  oder Google und lädt den Ausweis. Erst dann legt internal den Pass im Wallet-Server an.

## Daten

- **CSV auf internal** (genutzt): ID, Login, Nachname, Vorname, Klasse, Geburtsdatum, Austrittsdatum, E-Mail
  (`portal:internal/config-sample.php:24-33`). Die mitgelieferte ASV-Exportvorlage
  (`portal:docs/Export_Schuelerausweise.exf`) exportiert zusätzlich **Geburtsort, Anschrift, private E-Mail,
  Bildungsgang, Anrede** – nicht genutzt.
- **internal → external** bei Prüfung: ID, voller Name, Geburtsdatum (`portal:internal/classes/internal-controller.php:16-19`).
- **internal → Wallet-Server:** externe ID (UUID), Vor- und Nachname, Kurz-ID (letzte 4 Zeichen der UUID),
  Geburtsdatum, Gültigkeit, Schulname, Schul-URL, Prüf-URL (`portal:internal/classes/pass.php:63-85`). Keine Klasse,
  **kein Foto**.
- **Wallet-Server, Tabelle `passes`:** obige Daten als Klartext-JSONB `student_data`, Status, Zeitpunkte
  (Installation Google, Download Apple, Entfernen Google) (`WalletStudentID:src/db/schema.ts:170-204`).
- **Geräte (Apple):** Geräte-ID, Push-Token je Pass (`device_registrations`); Diagnose-Logs von Geräten mit IP und
  User-Agent (`device_logs`, 30 Tage).
- **Lehrkräfte (LID):** Vorname, Nachname, ID, E-Mail, Geburtsdatum in eigener CSV; an den Wallet-Server wie bei
  Schülern, Gültigkeit 3 Jahre, höchstens bis zum Ruhestand (`portal:internal/classes/utility.php:41-49`).
- **Kontaktperson der Schule** beim Wallet-Server: Name, E-Mail (`tenants`).

## Apple und Google

- **Apple:** Der Pass wird auf dem Wallet-Server signiert und direkt ans Gerät ausgeliefert; an Apple-Server gehen
  keine Schülerdaten. Für Aktualisierungen eine leere Push-Nachricht über APNs an das Gerät
  (`WalletStudentID:src/services/apns.service.ts:54-58`). Ob der Pass in iCloud gesichert wird, entscheidet das Gerät.
- **Google:** Der Wallet-Server legt über die Google Wallet API ein `genericObject` bei Google an
  (`walletobjects.googleapis.com`) mit den im Theme konfigurierten Feldern (Name, Geburtsdatum, Kurz-ID,
  Gültigkeit), Barcode mit Prüf-URL (`google.signer.ts:321-351`). **Speicherung bei Google, Standort unbekannt
  (Google LLC, USA möglich).** Ausstellerkonto (Issuer-ID) ist **eines für die ganze Instanz** (`src/config.ts:40`),
  das Dienstkonto je Schule.
- Bilder (Logo, Hero) holt Google von URLs; nur Theme-Bilder, keine Schülerfotos.

## Zugriff und Sicherheit

- **Prüfseite (öffentlich):** zeigt gültig/ungültig, Kurz-ID, **vollständiges Geburtsdatum**, Initialen, Schule
  (`portal:external/templates/verify.html:23-24`). Das Geburtsdatum ist zugleich das einzige Merkmal für die
  Registrierung → wer einen Ausweis scannt, kann sich eine Kopie ausstellen.
- **Prüfung bei Austritt:** `hasExited()` wird nie aufgerufen; gültig ist, wer in der CSV steht
  (`portal:internal/classes/student.php:144`). Die Verlängerung zum Schuljahr (`renew`) prüft den Austritt nicht.
- **external ↔ internal:** keine Authentisierung, TLS nicht erzwungen; Endpunkte `/lookup/{login}` und
  `/ID/{email}` liefern UUIDs ohne Anmeldung. Admin-Seite von internal ohne Login, nur IP-Liste (Standard leer = offen).
- **Wallet-Server:** Zugriff der Schule über API-Schlüssel (Argon2-gehasht); die Verwaltungsoberfläche meldet sich
  mit **demselben API-Schlüssel** an (keine Personenkonten, keine 2FA, Sitzung 8 h). Plattform-Admin mit einem
  gemeinsamen Schlüssel. Mandantentrennung per `tenant_id`; Row-Level-Security wirkungslos, weil die App als
  Datenbank-Superuser verbindet.
- **docker-compose:** Postgres-Port 5432 mit `user`/`password` und App-Port 3000 auf allen Schnittstellen
  veröffentlicht; App läuft als root; HTTP, TLS am Reverse-Proxy vorausgesetzt.
- Verschlüsselt gespeichert nur Apple-/Google-Zertifikate; Schülerdaten im Klartext; keine Sicherungsskripte.
- Download-Links Apple: 15 Minuten gültig, mehrfach nutzbar; Google-Speicherlink ohne Ablauf im JWT.
- **Drittanbieter:** Verwaltungsoberfläche lädt Google Fonts; `/docs` ohne Anmeldung, lädt Schriften von
  fonts.scalar.com; eigenständiges Portal lädt Stylesheet und Logo von www.hhs.karlsruhe.de (anzupassen).
  WordPress-Plugin: keine externen Ressourcen.
- **Cookies:** eigenständiges Portal setzt ein PHP-Sitzungscookie für den CSRF-Schutz; WordPress-Plugin nutzt
  WP-Nonces, kein eigenes Cookie.

## Einwilligung

- Keine Checkbox, kein Nachweis: nur ein Hinweis über den Wallet-Buttons („mit dem Klicken … zustimmen“) mit
  fest eingetragenen Links auf Seiten der HHS (`portal:external/templates/register.html:39-49`).
- Keine Altersprüfung. VwV Nr. 2.1.2: Einsichtsfähigkeit in der Regel ab 16; darunter willigen die
  Erziehungsberechtigten ein. VwV Nr. 1.1.2: Die Schule bewahrt die Einwilligungserklärung auf.

## Löschung

- **Portal:** keine automatische Löschung; Löschen einzeln über die Admin-Seite, nur solange die ID noch in der CSV
  steht.
- **Wallet-Server:** Löschen = sperren (`voided`), Google-Objekt auf `INACTIVE`, Apple-Gerät erhält gesperrten Pass.
  Täglich 1 Uhr: abgelaufene Pässe → `expired`. Täglich 2 Uhr: gesperrte/abgelaufene Pässe nach `PASS_PURGE_DAYS`
  (Standard 90) endgültig gelöscht (`src/plugins/pass-purge.ts`). **Bei Google wird nichts gelöscht**, das Objekt
  bleibt inaktiv/abgelaufen gespeichert.
- Geräte-Logs 30 Tage, Sammelaufträge ca. 48 h, Warteschlange (pg-boss) 7–14 Tage mit vollständigen Schülerdaten.
- **Fehler:** `validLong()` liefert vor Schuljahresbeginn fest `2026-04-30` (`portal:internal/classes/utility.php:26`)
  → zwischen Januar und Juli 2027 ausgestellte Ausweise wären sofort abgelaufen.

## Protokolle

- Wallet-Server: Request-Log (stdout) mit IP und URL inkl. Download-Token; keine Rotation konfiguriert.
- Portal internal: `deploy.log`, `api-error.log`, `admin.log` (UUIDs, Fehlerantworten), ohne Rotation.
- Portal external: `extdeploy.log` nur bei `logging=true` – liegt dann im Webroot und ist **öffentlich abrufbar**.
  WordPress-Plugin protokolliert immer ins PHP-Fehlerlog.

## Student-ID-Kortpress (abgelöst)

- Gleiche Portal-Logik, Pässe über die Kortpress-Cloud (`cloud.kortpress.io`); Anbieter und Sitz im Repository
  nicht angegeben. An Kortpress: Login, UUID, Name, Geburtsdatum, Gültigkeit, Schule; optional PDF-Ausweise.
- Admin-Anmeldung auskommentiert, Bootstrap von cdn.jsdelivr.net, Fehlerlog mit Name und Geburtsdatum.
- Hat Prüf-/Bereinigungsroutinen für Ausgetretene, die dem Portal fehlen.

## Konsequenzen für die Dokumente

- Rechtsgrundlage: Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO), freiwillig neben dem Papierausweis; ab 16 die
  Schülerin/der Schüler, darunter die Erziehungsberechtigten (VwV Nr. 2.1.2); Nachweis aufbewahren.
- Auftragsverarbeitung: Betreiber des Wallet-Servers (sofern nicht die Schule selbst); Rolle von Google
  (Auftragsverarbeiter oder eigener Verantwortlicher) und Drittlandübermittlung mit der/dem DSB klären.
- DSFA: Kopie des Ausweises über die Prüfseite, fehlende Sperre bei Austritt, Daten bei Google, offener interner
  Server – mit den neuen Versionen deutlich geringer; offen bleiben Daten abgelaufener Ausweise bei Google und die
  Admin-Seite ohne Login.
- Code-Befunde gehören als Hinweise in die Prüfliste; Behebung in den Repositories.
