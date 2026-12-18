# E-komo-mai: datenschutzrelevante Fakten

Erhoben am 17.12.2026 aus dem Code, Stand Commit e256efd (15.09.2026; kein Release-Tag, Backend meldet sich als
1.0.0, `backend/app/main.py:111-116`). Belege als `Datei:Zeile` im E-komo-mai-Repository.

Die Abschnitte unten beschreiben e256efd. Was sich danach geändert hat, steht im nächsten Abschnitt; der Generator
fragt den Stand ab (`ekomo_version`: „Dezember 2026 oder neuer“ / „älter“).

## Änderungen bis 35fb9a4 (Datenschutz-Audit; geprüft am 17.12.2026)

Weiterhin kein Release-Tag. Erkennbar ist der neue Stand an `BACKEND_BIND` in `backend/.env.example` und
`DATENSCHUTZ_URL` in `frontend/.env.example`.

- Port: Standard wieder `127.0.0.1`; für getrennte Server `BACKEND_BIND` (`backend/docker-compose.yml:33`, 216631d).
- Rate-Limit zusätzlich je Nachname (30 je Stunde) und insgesamt (300 je Minute), einstellbar
  (`backend/app/config.py`, `backend/app/rate_limiter.py:90-108`, c9a27da). Das Durchprobieren von Geburtsdaten zu
  einem Namen ist damit stark gebremst.
- Datenschutzlink: `DATENSCHUTZ_URL` in `frontend/.env`, nur http(s) oder Pfad; Link mit `rel="noopener noreferrer"`,
  damit die Nonce nicht als Referer abfließt (`frontend/index.php:68`, `:449-452`, 06a0c5a). Ohne Eintrag kein Link.
- Speicher: Je Schüler nur Suchschlüssel (normalisiert) und Klasse, die übrigen Spalten werden verworfen
  (`backend/app/csv_loader.py:163`, e45b8bb). Die CSV-Datei auf dem Server enthält weiterhin, was exportiert wurde.
- Getrennte Server: Abschnitt zu TLS-Reverse-Proxy oder VPN in `docs/setup.md:116-119` (216631d); die Software spricht
  weiter HTTP.
- QR-Code: Anleitung nur noch mit `qrencode`, Warnung vor Online-Generatoren (`docs/setup.md:237-244`, 06a0c5a).
- Container als Benutzer UID 10001 (`backend/Dockerfile:21`), read-only Dateisystem, keine Capabilities,
  `no-new-privileges` (`backend/docker-compose.yml:16-22`, abdca2c). Die CSV-Dateien müssen für Gruppe 10001 lesbar sein.

## Zweck und Ablauf

- Neue Schülerinnen und Schüler finden am Einführungstag ihr Klassenzimmer: QR-Code im Eingangsbereich scannen,
  Vorname, Nachname und Geburtsdatum eingeben, Klasse und Raum werden angezeigt (`README.md`, „Wie es funktioniert“).
- Kein Treffer: Hinweis auf eine konfigurierbare Anlaufstelle (`frontend/strings_default.php:40`, `.env`
  `ANLAUFSTELLE_RAUM`/`ANLAUFSTELLE_BESCHREIBUNG`).
- Zwei Teile: PHP-Frontend auf dem Schulwebserver als Proxy, FastAPI-Backend in Docker auf einem (laut README
  separaten) Server (`README.md`, „Architektur“).

## Daten

- **Schüler-CSV** aus der Schulverwaltung (ASV-BW): Familienname, Vornamen, Geburtsdatum, Klasse; Spaltennamen
  einstellbar (`backend/app/config.py:17-21`). Weitere Spalten (Beispiel: `ID`, `Klassengruppe`, `Bildungsgang`)
  werden mitgelesen: Das Backend hält **die ganze CSV-Zeile** im Arbeitsspeicher (`backend/app/csv_loader.py:140-157`).
- **Raum-CSV**: Klasse → Raum, keine Personendaten (`backend/app/csv_loader.py:182-187`).
- Keine Datenbank; die CSV-Dateien liegen im Verzeichnis `backend/data` des Servers und werden read-only in den
  Container eingebunden (`backend/docker-compose.yml:13-14`), Neuladen alle 60 s (`backend/app/poll.py:31-35`).
- Eingaben im Formular: Vorname, Nachname, Geburtsdatum (Tag/Monat/Jahr) mit `autocomplete`-Hinweisen
  (`frontend/index.php:372-409`). Kein Cookie, keine Session, kein localStorage; der Browser spricht nur mit
  `lookup.php` (`frontend/index.php:558`). Keine externen Schriften, Skripte oder Bilder.
- Antwort des Backends nur `{Klasse, Raum}` (`backend/app/main.py:213-218`); Name und Geburtsdatum gehen nicht zurück.
- Abgleich: exakt auf (Nachname, Vornamen, Geburtsdatum), normalisiert (`backend/app/state.py:7-14`). Bei Fehlschlag
  eine **begrenzte Ersatzsuche**: Vor- und Nachname vertauscht oder nur ein Teil der Vornamen, Geburtsdatum immer
  exakt, Treffer nur wenn eindeutig (`backend/app/state.py:57-92`, Commit 6f1e5ae).

## Zugriff und Sicherheit

- Formular nur mit Nonce aus dem QR-Code (`?n=…`, `frontend/index.php:15-28`); die Nonce ist ein fester Wert je
  Einsatz. Wer den QR-Code (oder ein Foto davon) hat, kann abfragen.
- Frontend → Backend mit Shared Secret im Header `X-Internal-Secret`, zeitkonstanter Vergleich
  (`backend/app/main.py:166-177`, `frontend/lookup.php:134-156`). Backend-URL ist dem Browser unbekannt.
- Verbindung Frontend → Backend per **HTTP** (`BACKEND_URL` Standard `http://127.0.0.1:8002`, `docs/setup.md:86`);
  laufen beide auf verschiedenen Servern, gehen Name und Geburtsdatum unverschlüsselt durchs Netz, sofern nicht
  zusätzlich TLS/VPN eingerichtet ist.
- **Port des Backends auf allen Schnittstellen:** `ports: "${BACKEND_PORT:-8002}:8000"` (`backend/docker-compose.yml:19-20`)
  ohne `127.0.0.1:`; das README behauptet eine Bindung an 127.0.0.1 (`README.md:51`). Schutz dann nur durch
  Shared Secret und Firewall.
- Rate-Limit je Identität (Hash aus Name + Geburtsdatum, 5 Anfragen in 300 s, `backend/app/rate_limiter.py`), bewusst
  nicht je IP (Schul-NAT). **Folge:** Das Durchprobieren von Geburtsdaten zu einem bekannten Namen wird nicht gebremst,
  jede Kombination ist eine neue Identität. Ergebnis wäre Klasse und Raum (und die Bestätigung des Geburtsdatums).
- Gleich lange Antwortzeiten für 403/404/429 (`backend/app/main.py:140-143`).
- `.htaccess` sperrt `.env`, `config.php`, `strings.php` und GET auf `lookup.php` (`frontend/.htaccess`).
- Der Container läuft als root (kein `USER` in `backend/Dockerfile`); Image `python:3.12-slim-bookworm`. Der Kommentar
  `backend/Dockerfile:10` kündigt die Bindung `127.0.0.1:PORT:8000` an, die in `docker-compose.yml` fehlt.

## Protokolle

- Backend und Frontend protokollieren nur Ereignisse, keine Namen oder Geburtsdaten (`backend/app/main.py:160-161`,
  `frontend/lookup.php:14`, `backend/app/csv_loader.py:170`). PHP-Fehlerlog `/tmp/php_ekomomai_errors.log`
  (`frontend/.user.ini:10`).
- Das Zugriffsprotokoll des Webservers enthält IP-Adresse, Zeit und die URL mit Nonce; Formulardaten gehen per POST
  und stehen nicht darin. Aufbewahrung je Webserver.
- Docker-Log ohne Rotation (keine Logtreiber-Einstellung in `backend/docker-compose.yml`).

## Transparenz

- **Kein Hinweis und kein Link auf Datenschutzhinweise** im Formular (`frontend/index.php`,
  `frontend/strings_default.php`). Die Information nach Art. 13 DSGVO muss anders erfolgen (Aushang am QR-Code,
  Link auf der Homepage, Unterlagen zur Aufnahme).

## Löschung

- Keine Löschfunktion: Die Daten verschwinden aus dem Speicher, wenn die CSV-Datei ersetzt oder der Container
  gestoppt wird. Das Löschen der CSV-Dateien nach dem Einführungstag ist Sache des Betreibers; die Betriebsanleitung
  (`docs/setup.md`, `docs/pre-event-checklist.md`) sagt dazu nichts.

## Weiteres

- `docs/setup.md:163` empfiehlt u. a. einen Online-QR-Code-Generator; damit ginge die URL mit Nonce an einen
  Dritten. `qrencode` lokal ist die Alternative (gleiche Stelle).

## Konsequenzen für die Dokumente

- Rechtsgrundlage: Art. 6 Abs. 1 Buchst. e DSGVO (Organisation des Unterrichts, Aufnahme neuer Schüler).
- Daten geringer Schwere (Name, Geburtsdatum, Klasse), kurzer Einsatz, keine besonderen Kategorien. Trotzdem DSFA:
  VwV Nr. 1.9.1 nennt die automatisierte Verarbeitung von Daten Minderjähriger ausdrücklich. Sie fällt kurz aus,
  ohne hohes Risiko.
- Auftragsverarbeitung nur, wenn Schulträger oder Dienstleister Webserver bzw. Backend-Server betreiben.
- Code-Befunde (Port, Rate-Limit, fehlender Datenschutzlink, ganze CSV-Zeile im Speicher, HTTP zwischen den Servern,
  Online-QR-Generator, root) als Hinweise in die Prüfliste; behoben in 35fb9a4. Für den neuen Stand bleibt an die
  Schule: `DATENSCHUTZ_URL` eintragen, bei getrennten Servern `BACKEND_BIND`, Firewall und TLS/VPN, CSV-Rechte für
  Gruppe 10001, Export auf die nötigen Spalten beschränken.
