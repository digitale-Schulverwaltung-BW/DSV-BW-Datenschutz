// E-komo-mai: Neue Schülerinnen und Schüler finden am Einführungstag per QR-Code ihre Klasse und ihren Raum.
// Fakten: ../../tools/e-komo-mai/fakten.md (Stand e256efd, Datenschutz-Audit umgesetzt in 35fb9a4; keine Release-Tags)
(function (root) {
    'use strict';

    const DSV = root.DSV;
    const W = DSV.wert;
    const L = DSV.LUECKE;
    const tage = DSV.tage;

    const JA = [{ wert: 'ja', text: 'Ja' }, { wert: 'nein', text: 'Nein' }];
    const JA_UNBEKANNT = [...JA, { wert: 'unbekannt', text: 'Weiß nicht' }];

    const fragen = [
        {
            gruppe: 'Betrieb von E-komo-mai',
            fragen: [
                { id: 'website_betreiber', frage: 'Wer betreibt den Webserver mit dem Formular (PHP-Frontend)?', typ: 'auswahl', pflicht: true,
                    hilfe: 'In der Regel der Webserver der Schulhomepage.',
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein Webhoster oder Dienstleister' },
                    ] },
                { id: 'hoster_name', frage: 'Name des Webhosters', typ: 'text', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_anschrift', frage: 'Anschrift des Webhosters', typ: 'textarea', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_eu', frage: 'Stehen die Server des Webhosters in der EU/im EWR?', typ: 'auswahl', optionen: JA_UNBEKANNT,
                    wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'backend_betreiber', frage: 'Wer betreibt den Server mit der Schülerliste (Backend)?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger (z. B. städtische IT)' },
                        { wert: 'medienzentrum', text: 'Ein Kreismedienzentrum oder kommunales Rechenzentrum' },
                        { wert: 'dienstleister', text: 'Ein privater IT-Dienstleister' },
                    ] },
                { id: 'backend_name', frage: 'Name des Betreibers', typ: 'text',
                    wenn: (a) => a.backend_betreiber === 'medienzentrum' || a.backend_betreiber === 'dienstleister' },
                { id: 'backend_anschrift', frage: 'Anschrift des Betreibers', typ: 'textarea',
                    wenn: (a) => a.backend_betreiber === 'medienzentrum' || a.backend_betreiber === 'dienstleister' },
                { id: 'gleicher_server', frage: 'Laufen Formular und Backend auf demselben Server?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Dann bleibt die Verbindung auf dem Rechner (BACKEND_URL http://127.0.0.1:…).' },
                { id: 'verbindung_tls', frage: 'Ist die Verbindung vom Webserver zum Backend verschlüsselt (HTTPS oder VPN)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    wenn: (a) => a.gleicher_server !== 'ja',
                    hilfe: 'E-komo-mai selbst spricht hier nur HTTP; Name und Geburtsdatum gingen sonst unverschlüsselt durchs Netz.' },
                { id: 'netzsegment', frage: 'Ist der Port des Backends nur vom Webserver aus erreichbar (Firewall oder Bindung an 127.0.0.1)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Bis e256efd öffnet die docker-compose.yml den Port (Standard 8002) auf allen Netzwerkschnittstellen; ab 35fb9a4 nur auf 127.0.0.1, bei getrennten Servern auf der mit BACKEND_BIND gesetzten Adresse.' },
                { id: 'server_standort', frage: 'Wo steht der Backend-Server, und wie ist der Raum gesichert?', typ: 'textarea',
                    hilfe: 'Für die TOM (Zutrittskontrolle).' },
                { id: 'fernwartung', frage: 'Hat ein externer Dienstleister Fernwartungszugang zum Backend-Server?', typ: 'auswahl', optionen: JA, standard: 'nein' },
                { id: 'fernwartung_name', frage: 'Name und Anschrift des Wartungsdienstleisters', typ: 'textarea', wenn: (a) => a.fernwartung === 'ja' },
                { id: 'subunternehmer', frage: 'Bekannte Subunternehmer der Auftragsverarbeiter', typ: 'textarea' },
            ],
        },
        {
            gruppe: 'Einsatz am Einführungstag',
            fragen: [
                { id: 'ekomo_version', frage: 'Welcher Stand von E-komo-mai ist installiert?', typ: 'auswahl', standard: 'aktuell',
                    optionen: [
                        { wert: 'aktuell', text: 'Dezember 2026 oder neuer (Commit 35fb9a4)' },
                        { wert: 'alt', text: 'Älter (bis Commit e256efd)' },
                    ],
                    hilfe: 'Der neue Stand enthält BACKEND_BIND in backend/.env.example und DATENSCHUTZ_URL in frontend/.env.example. Er bindet den Backend-Port standardmäßig an 127.0.0.1, begrenzt Abfragen auch je Nachname und insgesamt, verlinkt Datenschutzhinweise, hält nur Suchschlüssel und Klasse im Speicher und lässt den Container ohne root-Rechte laufen.' },
                { id: 'datenschutz_url', frage: 'Ist im Frontend DATENSCHUTZ_URL eingetragen (Link auf die Datenschutzhinweise)?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    wenn: (a) => a.ekomo_version !== 'alt',
                    hilfe: 'Einstellung in frontend/.env; ohne Eintrag zeigt das Formular keinen Link.' },
                { id: 'personenkreis', frage: 'Wer steht in der Schülerliste (CSV)?', typ: 'auswahl', standard: 'neu',
                    optionen: [
                        { wert: 'neu', text: 'Nur die neu aufgenommenen Schülerinnen und Schüler' },
                        { wert: 'alle', text: 'Alle Schülerinnen und Schüler der Schule' },
                    ],
                    hilfe: 'Für den Einführungstag genügen die Neuen.' },
                { id: 'csv_minimal', frage: 'Enthält die Schülerliste nur Familienname, Vornamen, Geburtsdatum und Klasse?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Die Datei liegt so auf dem Server, wie sie exportiert wurde. Bis e256efd hält das Backend zudem jede Spalte im Speicher.' },
                { id: 'zeitraum', frage: 'Wann ist E-komo-mai erreichbar?', typ: 'text', standard: 'am Einführungstag zu Beginn des Schuljahres' },
                { id: 'loeschung_tage', frage: 'Wie viele Tage nach dem Einführungstag werden der Dienst gestoppt und die Schülerliste gelöscht?', typ: 'zahl', standard: '7',
                    hilfe: 'E-komo-mai löscht nichts selbst: CSV-Datei im Verzeichnis backend/data löschen und den Container stoppen.' },
                { id: 'hinweis_ort', frage: 'Wo finden die Schülerinnen und Schüler die Datenschutzhinweise?', typ: 'textarea',
                    standard: 'Aushang neben dem QR-Code und auf der Homepage der Schule',
                    hilfe: 'Bis e256efd enthält das Formular keinen Hinweis; ab 35fb9a4 einen Link, wenn DATENSCHUTZ_URL eingetragen ist.' },
            ],
        },
        {
            gruppe: 'Sicherheit und Aufbewahrung',
            fragen: [
                { id: 'log_tage', frage: 'Wie viele Tage bewahrt der Webserver seine Zugriffsprotokolle auf?', typ: 'zahl',
                    hilfe: 'Sie enthalten IP-Adresse, Zeitpunkt und die aufgerufene Adresse (mit dem Code aus dem QR-Code), nicht die Eingaben.' },
                { id: 'backup_csv', frage: 'Werden die CSV-Dateien von einer Datensicherung erfasst?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_tage', frage: 'Wie viele Tage werden Datensicherungen aufbewahrt?', typ: 'zahl', standard: '30', wenn: (a) => a.backup_csv === 'ja' },
                { id: 'qr_lokal', frage: 'Wird der QR-Code lokal erzeugt (z. B. mit qrencode) statt mit einem Online-Dienst?', typ: 'auswahl', optionen: JA, standard: 'ja',
                    hilfe: 'Ein Online-Generator erhält die Adresse mit dem Zugangscode.' },
            ],
        },
    ];

    // ---------- Ableitungen ----------

    const ja = (a, id) => a[id] === 'ja';
    const unbekannt = (a, id) => !a[id] || a[id] === 'unbekannt';
    /** Verbindung Webserver → Backend geschützt: gleicher Rechner oder TLS/VPN. */
    const verbindungSicher = (a) => ja(a, 'gleicher_server') || ja(a, 'verbindung_tls');
    const loeschTage = (a) => tage(a, 'loeschung_tage', 7);
    const alle = (a) => a.personenkreis === 'alle';
    /** Bis e256efd: Port offen, Rate-Limit nur je Identität, kein Datenschutzlink, ganze CSV-Zeile, root. */
    const alt = (a) => a.ekomo_version === 'alt';
    const version = (a) => alt(a) ? 'e256efd' : '35fb9a4';
    /** Formular verlinkt die Datenschutzhinweise (nur ab 35fb9a4 möglich). */
    const link = (a) => !alt(a) && ja(a, 'datenschutz_url');

    function auftragsverarbeiter(a) {
        return DSV.standardAuftragsverarbeiter(a, {
            backend: 'Betrieb des E-komo-mai-Backends (Server mit der Schülerliste)',
            backendUmfang: 'speichert die Schülerliste (Name, Geburtsdatum, Klasse) bis zur Löschung nach dem Einführungstag',
            web: 'Betrieb des Webservers mit dem E-komo-mai-Formular',
            webUmfang: 'nimmt Name und Geburtsdatum entgegen und leitet sie an das Backend weiter, ohne sie zu speichern; Zugriffsprotokolle mit IP-Adressen',
            wartung: 'Fernwartung des E-komo-mai-Backends',
        });
    }

    const betroffene = (a) => alle(a)
        ? 'Schülerinnen und Schüler der Schule'
        : 'Neu aufgenommene Schülerinnen und Schüler (häufig minderjährig), die am Einführungstag ihren Raum suchen';

    function datenkategorien(a) {
        return [
            ['Schülerliste', 'Familienname, Vornamen, Geburtsdatum, Klasse' + (ja(a, 'csv_minimal') ? '' : ' ' + L('weitere Spalten des Exports prüfen und entfernen'))
                + (alt(a) ? '' : '; im Arbeitsspeicher nur Suchschlüssel und Klasse'), 2],
            ['Raumzuordnung', 'Klasse und Raum (keine Personendaten)', 1],
            ['Eingaben im Formular', 'Vorname, Nachname, Geburtsdatum; nur für den Abgleich, nicht gespeichert und nicht protokolliert', 2],
            ['Technische Daten', 'Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt, aufgerufene Adresse); Ereignisprotokolle ohne Namen und Geburtsdaten', 1],
        ];
    }

    function loeschfristen(a) {
        return [
            ['Schülerliste (CSV-Datei)', `${loeschTage(a)} Tage nach dem Einführungstag löschen und den Dienst stoppen; damit verschwinden die Daten auch aus dem Arbeitsspeicher. ${L('verantwortliche Person')}`],
            ['Eingaben im Formular', 'Werden nicht gespeichert.'],
            ['Zugriffsprotokolle des Webservers', a.log_tage ? `${a.log_tage} Tage.` : L('Aufbewahrungsdauer beim Betreiber des Webservers erfragen')],
            ['Datensicherungen', a.backup_csv === 'nein' ? 'Die Schülerliste wird nicht gesichert.'
                : (ja(a, 'backup_csv') ? `${tage(a, 'backup_tage', 30)} Tage.` : L('klären, ob die CSV-Dateien gesichert werden, und Frist eintragen'))],
        ];
    }

    function empfaenger(a) {
        const z = [['Innerhalb der Schule', 'Niemand sieht die Abfragen; die Schülerliste stellt die Schulverwaltung aus ASV-BW bereit.']];
        for (const av of auftragsverarbeiter(a)) z.push([`Auftragsverarbeiter: ${av.name}`, DSV.aufzaehlung(av.aufgaben) + '.']);
        z.push(['Weitere Empfänger', 'Keine. Das Formular lädt keine Inhalte von anderen Servern.']);
        return z;
    }

    // ---------- Dokumente ----------

    function vvt(a) {
        const avs = auftragsverarbeiter(a);
        const zeilen = [
            ['1', 'Verantwortlicher, Datenschutzbeauftragte/r',
                `${DSV.verantwortlicher(a)}\nvertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}\n\n**Datenschutzbeauftragte/r:** ${a.dsb_name ? a.dsb_name + ', ' : ''}${W(a, 'dsb_kontakt', 'Kontakt DSB')}`],
            ['', 'Bezeichnung der Verarbeitung', 'Raumfinder für neue Schülerinnen und Schüler am Einführungstag (E-komo-mai)'],
            ['2', 'Zweck der Verarbeitung', `Neue Schülerinnen und Schüler scannen ${a.zeitraum || 'am Einführungstag'} einen QR-Code, geben Vorname, Nachname und Geburtsdatum ein und erfahren ihre Klasse und ihren Raum. Ohne Treffer nennt die Seite eine Anlaufstelle.\n\n`
                + `**Rechtsgrundlage:** ${DSV.RECHTSGRUNDLAGE_SCHULE}.`],
            ['3', 'Kategorien betroffener Personen und personenbezogener Daten',
                `**Betroffene:** ${betroffene(a)}.\n\n` + datenkategorien(a).map(([k, d]) => `**${k}:** ${d}`).join('\n\n')],
            ['4', 'Kategorien von Empfängern', empfaenger(a).map(([w, t]) => `**${w}:** ${t}`).join('\n\n')],
            ['5', 'Übermittlung in Drittländer', 'Keine.' + (a.website_betreiber === 'dienstleister' && a.hoster_eu !== 'ja' ? ' ' + L('Serverstandort des Webhosters prüfen') : '')],
            ['6', 'Löschfristen', loeschfristen(a).map(([w, f]) => `**${w}:** ${f}`).join('\n\n')],
            ['7', 'Technische und organisatorische Maßnahmen (Art. 32 DSGVO)', 'Ausführlich in der Anlage „Technische und organisatorische Maßnahmen“. Kurzfassung: Formular nur mit Zugangscode aus dem QR-Code, Antwort nur Klasse und Raum, Backend nur mit geheimem Schlüssel des Webservers erreichbar, Begrenzung der Anfragen, keine Speicherung der Eingaben, Löschung nach dem Einführungstag.'],
            ['8.1', 'Rechtmäßigkeit, Treu und Glauben, Transparenz', `Rechtsgrundlage siehe Nr. 2. Information der Schülerinnen und Schüler: ${a.hinweis_ort || L('Ort der Datenschutzhinweise')}.`],
            ['8.2', 'Zweckbindung', 'Die Daten dienen ausschließlich der Orientierung am Einführungstag.'],
            ['8.3', 'Datenminimierung', (alle(a) ? 'Die Liste enthält alle Schülerinnen und Schüler; für den Einführungstag genügen die neu aufgenommenen. ' : 'Die Liste enthält nur die neu aufgenommenen Schülerinnen und Schüler. ')
                + (ja(a, 'csv_minimal') ? 'Sie enthält nur Name, Geburtsdatum und Klasse.' : L('Export auf Familienname, Vornamen, Geburtsdatum und Klasse beschränken'))
                + ' Die Seite gibt nur Klasse und Raum zurück.'],
            ['8.4', 'Richtigkeit', 'Die Liste stammt aus ASV-BW; bei Fehlern hilft die Anlaufstelle.'],
            ['8.5', 'Speicherbegrenzung', 'Löschfristen siehe Nr. 6.'],
            ['8.6', 'Integrität und Vertraulichkeit', 'Siehe Nr. 7 und Anlage.' + (avs.length ? ` Auftragsverarbeitung: ${DSV.aufzaehlung(avs.map((x) => x.name))}.` : '')],
        ];
        return [
            ...DSV.kopf('Verzeichnis von Verarbeitungstätigkeiten', 'Eintrag nach Art. 30 Abs. 1 DSGVO, gegliedert nach dem Formular des Kultusministeriums', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Der Eintrag kann in vvbw-online übernommen werden (VwV Nr. 1.8).' },
            { t: 'table', head: ['Nr.', 'Angabe', 'Inhalt'], rows: zeilen, widths: [0.6, 2.2, 7] },
            { t: 'p', text: `Datenschutz-Folgenabschätzung: Dokument „Datenschutz-Folgenabschätzung“, Stand ${L('Datum der Entscheidung der Schulleitung')}` },
            { t: 'p', text: `Datum der Erstellung/Änderung: ${a._stand || DSV.datum(new Date())}` },
        ];
    }

    function hinweise(a) {
        const avs = auftragsverarbeiter(a);
        return [
            ...DSV.kopf('Datenschutzhinweise zum Raumfinder am Einführungstag', 'Informationen nach Art. 13 DSGVO für neue Schülerinnen und Schüler', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ` Neben dem QR-Code aushängen und auf der Homepage veröffentlichen (vorgesehen: ${a.hinweis_ort || 'Aushang und Homepage'}). ${link(a) ? 'Das Formular verlinkt diese Seite (DATENSCHUTZ_URL).' : (alt(a) ? 'Das Formular selbst verlinkt keine Datenschutzhinweise.' : 'Die Adresse als DATENSCHUTZ_URL im Frontend eintragen, dann verlinkt das Formular sie.')}` },
            { t: 'h2', text: '1. Verantwortlich' },
            { t: 'p', text: DSV.verantwortlicher(a) },
            { t: 'p', text: 'Die Schule wird durch die Schulleitung vertreten.' },
            { t: 'h2', text: '2. Datenschutzbeauftragte/r der Schule' },
            { t: 'p', text: W(a, 'dsb_kontakt', 'Kontakt DSB') },
            { t: 'h2', text: '3. Zweck und Rechtsgrundlage' },
            { t: 'p', text: 'Über den QR-Code finden Sie am Einführungstag Ihre Klasse und Ihren Raum. Dazu geben Sie Vorname, Nachname und Geburtsdatum ein; die Seite vergleicht die Angaben mit der Liste der neuen Schülerinnen und Schüler und zeigt Klasse und Raum an.' },
            { t: 'p', text: `Rechtsgrundlage ist ${DSV.RECHTSGRUNDLAGE_SCHULE}.` },
            { t: 'p', text: 'Die Nutzung ist freiwillig. Sie können sich auch an die Anlaufstelle wenden, die auf der Seite und im Eingangsbereich genannt ist.' },
            { t: 'h2', text: '4. Welche Daten verarbeitet werden' },
            { t: 'ul', items: [
                'Ihre Eingaben (Vorname, Nachname, Geburtsdatum): nur für den Abgleich, sie werden weder gespeichert noch protokolliert.',
                'Die Liste der Schule mit Name, Geburtsdatum und Klasse' + (alle(a) ? ' aller Schülerinnen und Schüler.' : ' der neu aufgenommenen Schülerinnen und Schüler.'),
                'Beim Aufruf der Seite speichert der Webserver Ihre IP-Adresse und den Zeitpunkt' + (a.log_tage ? ` für ${a.log_tage} Tage.` : '.'),
            ] },
            { t: 'p', text: 'Die Seite setzt keine Cookies und lädt keine Inhalte von anderen Anbietern.' },
            { t: 'h2', text: '5. Wer die Daten erhält' },
            { t: 'ul', items: [
                'Niemand an der Schule sieht, wer wann gesucht hat.',
                ...avs.map((x) => `${x.name} (Auftragsverarbeiter): ${DSV.aufzaehlung(x.aufgaben)}.`),
                'Eine Übermittlung in Länder außerhalb der EU findet nicht statt.',
            ] },
            { t: 'h2', text: '6. Speicherdauer' },
            { t: 'p', text: `Die Liste wird spätestens ${loeschTage(a)} Tage nach dem Einführungstag gelöscht.` + (ja(a, 'backup_csv') ? ` Aus Datensicherungen verschwindet sie nach höchstens ${tage(a, 'backup_tage', 30)} Tagen.` : '') },
            { t: 'h2', text: '7. Ihre Rechte' },
            ...DSV.rechteBloecke(a, false),
        ];
    }

    function tomDokument(a) {
        const abschnitt = (titel, punkte) => [{ t: 'h3', text: titel }, { t: 'ul', items: punkte.filter(Boolean) }];
        const avs = auftragsverarbeiter(a);
        return [
            ...DSV.kopf('Technische und organisatorische Maßnahmen', 'E-komo-mai – Anlage zum Verzeichnis von Verarbeitungstätigkeiten (Nr. 7) und Anlage 2 zu Auftragsverarbeitungsverträgen', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Maßnahmen der Software sind aus dem Code von E-komo-mai (Stand ${version(a)}) belegt; Maßnahmen des Betreibers bitte mit ihm abgleichen.' },
            { t: 'h2', text: 'Vertraulichkeit (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Zutrittskontrolle', [a.server_standort || L('Standort des Backend-Servers und Sicherung des Raums')]),
            ...abschnitt('Zugangskontrolle', [
                'Das Formular erscheint nur mit dem Zugangscode aus dem QR-Code; der QR-Code hängt nur im Schulgebäude aus und wird für jeden Einführungstag neu erzeugt.',
                'Das Backend beantwortet nur Anfragen des Webservers, der sich mit einem geheimen Schlüssel ausweist; seine Adresse kennt der Browser nicht.',
                ja(a, 'netzsegment') ? 'Der Port des Backends ist nur vom Webserver aus erreichbar' + (alt(a) ? '.' : ' (Standard: Bindung an 127.0.0.1).') : L('Port des Backends per Firewall oder Bindung an 127.0.0.1 auf den Webserver beschränken'),
                alt(a) ? 'Begrenzung der Abfragen je Person (5 in 5 Minuten); gleich lange Antwortzeiten bei Treffer und Fehlschlag.'
                    : 'Begrenzung der Abfragen je Person (5 in 5 Minuten), je Nachname (30 je Stunde) und insgesamt (300 je Minute); gleich lange Antwortzeiten bei Treffer und Fehlschlag.',
            ]),
            ...abschnitt('Zugriffskontrolle', [
                'Die Seite gibt nur Klasse und Raum zurück, nie Name oder Geburtsdatum. Treffer nur bei passendem Geburtsdatum.',
                'Kein Benutzerkonto, keine Verwaltungsoberfläche; die Schülerliste ist nur für den Betreiber des Backend-Servers zugänglich.',
                'Die Konfigurationsdatei mit dem geheimen Schlüssel ist per .htaccess vor Abruf geschützt.',
            ]),
            { t: 'h2', text: 'Integrität (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Weitergabekontrolle', [
                'Verbindung zwischen Smartphone und Webserver verschlüsselt (HTTPS).',
                ja(a, 'gleicher_server') ? 'Webserver und Backend laufen auf demselben Server; die Daten verlassen den Rechner nicht.'
                    : (ja(a, 'verbindung_tls') ? 'Verbindung zwischen Webserver und Backend verschlüsselt (HTTPS oder VPN).' : L('Verbindung zwischen Webserver und Backend verschlüsseln (HTTPS oder VPN)')),
                'Die Schülerliste wird aus ASV-BW exportiert und direkt auf den Backend-Server kopiert, nicht per E-Mail verschickt.',
            ]),
            ...abschnitt('Eingabekontrolle', [
                'Protokolle nur mit Ereignissen (Abfrage, Fehlschlag, Begrenzung), ohne Namen und Geburtsdaten.',
            ]),
            { t: 'h2', text: 'Verfügbarkeit und Belastbarkeit (Art. 32 Abs. 1 Buchst. b und c DSGVO)' },
            ...abschnitt('Verfügbarkeitskontrolle', [
                'Die Schülerliste ist eine Kopie aus ASV-BW; bei einem Ausfall hilft die Anlaufstelle im Eingangsbereich.',
                'Die Liste wird nur gelesen; ein fehlerhafter Austausch lässt die zuletzt geladenen Daten bestehen.',
                alt(a) ? '' : 'Der Container läuft ohne root-Rechte, mit schreibgeschütztem Dateisystem und ohne Zusatzrechte (Capabilities).',
            ]),
            { t: 'h2', text: 'Überprüfung, Voreinstellungen, Auftragskontrolle, Verschlüsselung' },
            ...abschnitt('Datenschutz-Management', [
                'Verantwortlich ist die Schulleitung; vor jedem Einführungstag Prüfung dieser Maßnahmen und der Liste.',
            ]),
            ...abschnitt('Umgang mit Sicherheitsvorfällen', [
                'Datenpannen meldet die Schule möglichst innerhalb von 72 Stunden dem Landesbeauftragten für den Datenschutz, mit Kopie an die/den DSB und die Schulaufsicht (VwV Nr. 1.10).',
                'Bei Verdacht auf Missbrauch werden Zugangscode und geheimer Schlüssel erneuert oder der Dienst gestoppt.',
            ]),
            ...abschnitt('Datenschutzfreundliche Voreinstellungen (Art. 25 Abs. 2 DSGVO)', [
                'Keine Cookies, keine Sitzung, keine Inhalte von anderen Servern.',
                'Eingaben werden nicht gespeichert.',
                alt(a) ? '' : 'Im Arbeitsspeicher nur Suchschlüssel und Klasse; weitere Spalten der Liste werden verworfen.',
                link(a) ? 'Das Formular verlinkt die Datenschutzhinweise, ohne die Adresse mit dem Zugangscode weiterzugeben.' : '',
                `Löschung der Liste ${loeschTage(a)} Tage nach dem Einführungstag.`,
                ja(a, 'qr_lokal') ? 'Der QR-Code wird lokal erzeugt; kein Online-Dienst erhält den Zugangscode.' : '',
            ]),
            ...abschnitt('Auftragskontrolle', [
                avs.length ? `Auftragsverarbeitungsverträge nach Art. 28 DSGVO mit: ${DSV.aufzaehlung(avs.map((x) => x.name))}.` : 'Keine Auftragsverarbeitung: Die Schule betreibt alle Komponenten selbst.',
            ]),
            ...abschnitt('Verschlüsselung (Art. 32 Abs. 1 Buchst. a DSGVO)', [
                'Transportverschlüsselung zwischen Smartphone und Webserver (HTTPS).',
                'Die CSV-Dateien liegen unverschlüsselt auf dem Backend-Server; Schutz durch Zutritts- und Zugangskontrolle und kurze Speicherdauer.',
            ]),
        ];
    }

    function avvDokument(a) {
        return DSV.avvDokument(a, {
            verfahren: 'Raumfinder am Einführungstag (E-komo-mai)',
            avs: auftragsverarbeiter(a),
            betroffene: betroffene(a),
            zweck: 'Neue Schülerinnen und Schüler finden mit der Software E-komo-mai am Einführungstag ihre Klasse und ihren Raum.',
            ohneAv: ['Nach Ihren Angaben betreibt die Schule Webserver und Backend-Server selbst, und kein Dienstleister hat Wartungszugang. Für E-komo-mai ist daher **kein Auftragsverarbeitungsvertrag** erforderlich.'],
            kategorien: (av) => {
                const m = new Map([['Personendaten', ['Familienname, Vornamen, Geburtsdatum']]]);
                if (av.schluessel === 'hoster') {
                    m.set('Technische Daten', ['Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt)']);
                } else {
                    m.set('Schulorganisatorische Daten', ['Klasse, Raum']);
                }
                return m;
            },
        });
    }

    function risiken(a) {
        const netz = ja(a, 'netzsegment');
        const sicher = verbindungSicher(a);
        const r = [
            {
                ereignis: 'Dritte, die Name und Geburtsdatum einer Schülerin oder eines Schülers kennen, fragen Klasse und Raum ab (QR-Code fotografiert oder weitergegeben)',
                schaden: 'Klasse und Raum werden einer unbefugten Person bekannt',
                schwere: 1, w0: 2,
                massnahmen: ['Zugangscode im QR-Code', 'Antwort nur Klasse und Raum', 'Dienst nur um den Einführungstag erreichbar'],
                offen: [],
                w1: 1,
            },
            {
                ereignis: 'Durchprobieren von Geburtsdaten zu einem bekannten Namen',
                schaden: 'Geburtsdatum, Klasse und Raum werden einer unbefugten Person bekannt',
                schwere: 2, w0: 3,
                massnahmen: ['Zugangscode im QR-Code', 'Dienst nur um den Einführungstag erreichbar', 'gleich lange Antwortzeiten',
                    alt(a) ? '' : 'Begrenzung je Nachname (30 je Stunde) und insgesamt (300 je Minute)'].filter(Boolean),
                offen: alt(a) ? ['Update auf den Stand 35fb9a4 (Begrenzung je Nachname und insgesamt)'] : [],
                w1: alt(a) ? 2 : 1,
            },
            {
                ereignis: 'Angriff auf das Backend über das Netz oder Mitlesen der Verbindung zwischen Webserver und Backend',
                schaden: 'Abfluss der Schülerliste oder einzelner Eingaben',
                schwere: 2, w0: 3,
                massnahmen: ['Anfragen nur mit geheimem Schlüssel des Webservers', netz ? 'Port nur vom Webserver erreichbar' : '',
                    ja(a, 'gleicher_server') ? 'Webserver und Backend auf demselben Server' : (ja(a, 'verbindung_tls') ? 'Verbindung verschlüsselt' : '')].filter(Boolean),
                offen: [netz ? '' : (alt(a) ? 'Port des Backends per Firewall oder Bindung an 127.0.0.1 beschränken' : 'BACKEND_BIND nur bei getrennten Servern setzen und den Port per Firewall auf den Webserver beschränken'), sicher ? '' : 'Verbindung zwischen Webserver und Backend verschlüsseln (HTTPS oder VPN)'].filter(Boolean),
                w1: netz && sicher ? 1 : 2,
            },
            {
                ereignis: 'Die Schülerliste bleibt nach dem Einführungstag gespeichert (CSV-Datei, Datensicherungen' + (ja(a, 'csv_minimal') ? '' : ', zusätzliche Spalten') + ')',
                schaden: 'Unzulässige Speicherung; größere Datenmenge bei einem Vorfall',
                schwere: 2, w0: 3,
                massnahmen: [`Löschung ${loeschTage(a)} Tage nach dem Einführungstag`, ja(a, 'csv_minimal') ? 'Export nur mit den nötigen Spalten' : '', a.backup_csv === 'nein' ? 'Keine Datensicherung der Liste' : ''].filter(Boolean),
                offen: ['Löschung terminieren und Verantwortliche/n benennen', ja(a, 'csv_minimal') ? '' : 'Export auf Familienname, Vornamen, Geburtsdatum und Klasse beschränken',
                    unbekannt(a, 'backup_csv') ? 'Klären, ob Datensicherungen die Liste enthalten' : ''].filter(Boolean),
                w1: 1,
            },
            {
                ereignis: 'Die Schülerinnen und Schüler erfahren nicht, was mit ihren Eingaben geschieht' + (link(a) ? '' : ' (das Formular verlinkt keine Datenschutzhinweise)'),
                schaden: 'Rechte werden nicht wahrgenommen',
                schwere: 1, w0: 3,
                massnahmen: [a.hinweis_ort ? `Datenschutzhinweise: ${a.hinweis_ort}` : '', link(a) ? 'Link im Formular' : ''].filter(Boolean),
                offen: ['Datenschutzhinweise neben dem QR-Code aushängen und auf der Homepage veröffentlichen', alt(a) || link(a) ? '' : 'DATENSCHUTZ_URL im Frontend eintragen'].filter(Boolean),
                w1: 1,
            },
        ];
        return DSV.risikenBewerten(r);
    }

    function dsfa(a) {
        const liste = risiken(a);
        const avs = auftragsverarbeiter(a);
        const st = (n) => `${n} ${DSV.STUFEN[n]}`;
        return [
            ...DSV.kopf('Datenschutz-Folgenabschätzung', 'Raumfinder am Einführungstag (E-komo-mai) – nach Art. 35 DSGVO, gegliedert nach der Handreichung des Kultusministeriums', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Bewertung ist ein begründeter Vorschlag aus Ihren Angaben; das DSFA-Team prüft und ändert sie.' },
            { t: 'h2', text: '1. Erforderlichkeit (Schwellwertanalyse)' },
            { t: 'p', text: 'Eine Datenschutz-Folgenabschätzung wird durchgeführt, weil Daten Minderjähriger automatisiert verarbeitet werden (VwV Nr. 1.9.1). Weitere Merkmale eines hohen Risikos liegen nicht vor: keine besonderen Kategorien, keine Bewertung oder Entscheidung über Personen, keine Überwachung, kurzer Einsatz an einer Schule. Die Folgenabschätzung fällt entsprechend knapp aus.' },
            { t: 'h2', text: '2. DSFA-Team und Beteiligte' },
            { t: 'table', head: ['Rolle', 'Person / Stelle'], widths: [4, 6], rows: [
                ['Verantwortlich (Schulleitung)', a.schulleitung || L('Name')],
                ['Datenschutzbeauftragte/r (berät, Art. 35 Abs. 2 DSGVO)', a.dsb_name || L('Name')],
                ['Organisation des Einführungstags / Schulverwaltung', L('Namen')],
                ['Technik (Webserver, Backend-Server)', L('Namen')],
                ...avs.map((x) => [`Auftragsverarbeiter (${x.aufgaben[0]})`, x.name]),
            ] },
            { t: 'h2', text: '3. Systematische Beschreibung der Verarbeitung' },
            { t: 'p', text: `**Zweck und Rechtsgrundlage:** Orientierung neuer Schülerinnen und Schüler am Einführungstag; ${DSV.RECHTSGRUNDLAGE_SCHULE}.` },
            { t: 'p', text: `**Betroffene:** ${betroffene(a)}.` },
            { t: 'table', head: ['Daten', 'Inhalt', 'Schwere'], widths: [2.5, 6, 1.5], rows: datenkategorien(a).map(([k, d, sw]) => [k, d, st(sw)]) },
            { t: 'p', text: '**Ablauf:**' },
            { t: 'ul', items: [
                'Die Schulverwaltung exportiert die Liste aus ASV-BW und legt sie auf dem Backend-Server ab.',
                'Die Schülerin oder der Schüler scannt den QR-Code, gibt Vorname, Nachname und Geburtsdatum ein; der Webserver leitet die Angaben an das Backend weiter.',
                'Das Backend vergleicht mit der Liste und gibt Klasse und Raum zurück, sonst den Hinweis auf die Anlaufstelle.',
                `${loeschTage(a)} Tage nach dem Einführungstag wird der Dienst gestoppt und die Liste gelöscht.`,
            ] },
            { t: 'h2', text: '4. Notwendigkeit und Verhältnismäßigkeit' },
            { t: 'ul', items: [
                '**Erforderlichkeit:** Am Einführungstag suchen viele neue Schülerinnen und Schüler gleichzeitig ihren Raum; der Raumfinder entlastet Aushänge und Aufsicht. Die Nutzung ist freiwillig, die Anlaufstelle bleibt.',
                '**Datenminimierung:** Abgleich mit Name und Geburtsdatum, Antwort nur Klasse und Raum. ' + (ja(a, 'csv_minimal') ? 'Die Liste enthält nur die nötigen Spalten.' : 'Der Export ist noch auf die nötigen Spalten zu beschränken.'),
                '**Zweckbindung:** keine Auswertung, keine Protokolle mit Namen.',
                `**Speicherbegrenzung:** Löschung ${loeschTage(a)} Tage nach dem Einführungstag.`,
                '**Transparenz:** Datenschutzhinweise neben dem QR-Code und auf der Homepage.',
            ] },
            { t: 'h2', text: '5. Risikoquellen' },
            { t: 'ul', items: ['Personen, die den QR-Code und Name und Geburtsdatum einer Schülerin oder eines Schülers kennen', 'Angreifer aus dem Netz', 'Dienstleister (Webhoster, Serverbetrieb)', 'Zu lange Aufbewahrung der Liste'] },
            ...DSV.dsfaRisikoBloecke(liste, 'vor jedem Einführungstag sowie bei Updates von E-komo-mai oder neuem Betreiber'),
        ];
    }

    function pruefliste(a) {
        const avs = auftragsverarbeiter(a);
        const offen = risiken(a).filter((x) => x.offen.length);
        const punkte = [
            '**Datenschutz-Folgenabschätzung:** Entwurf im Dokument „Folgenabschätzung“ mit DSB prüfen und von der Schulleitung entscheiden lassen.' + (offen.length ? ` Offene Maßnahmen: ${offen.map((x) => x.nr).join(', ')}.` : ''),
            alt(a) ? '**Update** auf den Stand 35fb9a4 (Dezember 2026): Port standardmäßig nur auf 127.0.0.1, Begrenzung der Abfragen je Nachname und insgesamt, Link auf die Datenschutzhinweise, nur Suchschlüssel und Klasse im Speicher, Container ohne root-Rechte. Danach die CSV-Dateien für die Gruppe 10001 lesbar machen und `docker compose up -d --build` ausführen.' : '',
            '**Datenschutzhinweise** neben dem QR-Code aushängen und auf der Homepage veröffentlichen' + (link(a) ? '; das Formular verlinkt sie.' : (alt(a) ? '; das Formular selbst enthält keinen Hinweis.' : '; die Adresse als `DATENSCHUTZ_URL` in `frontend/.env` eintragen, dann verlinkt das Formular sie.')),
            avs.length ? `**Verträge:** ${DSV.aufzaehlung(avs.map((x) => x.name))} – vor Inbetriebnahme abschließen.` : '',
            a.personenkreis === 'alle' ? '**Schülerliste** auf die neu aufgenommenen Schülerinnen und Schüler beschränken.' : '',
            ja(a, 'csv_minimal') ? '' : '**Export** aus ASV-BW auf Familienname, Vornamen, Geburtsdatum und Klasse beschränken; ' + (alt(a) ? 'E-komo-mai hält jede Spalte im Speicher.' : 'die Datei liegt sonst mit allen Spalten auf dem Server.'),
            ja(a, 'netzsegment') ? '' : (alt(a)
                ? '**Netz:** In der `docker-compose.yml` die Bindung `127.0.0.1:8002:8000` eintragen (wenn Webserver und Backend auf demselben Server laufen) oder den Port per Firewall auf den Webserver beschränken.'
                : '**Netz:** `BACKEND_BIND` nur bei getrennten Servern setzen und den Port dann per Firewall auf den Webserver beschränken.'),
            verbindungSicher(a) ? '' : '**Verbindung** zwischen Webserver und Backend verschlüsseln (HTTPS über einen Reverse-Proxy oder VPN).',
            `**Löschung:** ${loeschTage(a)} Tage nach dem Einführungstag Container stoppen und die CSV-Dateien in \`backend/data\` löschen; ${L('wer, Termin')}.`,
            unbekannt(a, 'backup_csv') ? '**Datensicherung:** Klären, ob die CSV-Dateien gesichert werden, und ggf. Frist eintragen.' : '',
            !a.log_tage ? '**Zugriffsprotokolle** des Webservers: Aufbewahrungsdauer klären (IP-Adressen).' : '',
            ja(a, 'qr_lokal') ? '' : '**QR-Code** lokal erzeugen (z. B. `qrencode`); ein Online-Generator erhält die Adresse mit Zugangscode. Den Code für jeden Einführungstag neu setzen.',
        ].filter(Boolean);
        const software = alt(a) ? [
            'Die `docker-compose.yml` öffnet den Backend-Port auf allen Netzwerkschnittstellen; README und Dockerfile kündigen eine Bindung an 127.0.0.1 an.',
            'Die Begrenzung der Anfragen gilt je Kombination aus Name und Geburtsdatum; das Durchprobieren von Geburtsdaten zu einem bekannten Namen bremst sie nicht. Vorschlag: zusätzliche Begrenzung je Name oder insgesamt.',
            'Das Formular nennt keine Datenschutzhinweise. Vorschlag: einstellbarer Link (z. B. `DATENSCHUTZ_URL` in der `.env`).',
            'Das Backend hält die ganze CSV-Zeile im Speicher. Vorschlag: nur die eingestellten Spalten übernehmen.',
            'Die Verbindung zum Backend ist nur HTTP, und die Einrichtungsanleitung sagt nicht, dass bei getrennten Servern TLS oder ein VPN nötig ist.',
            'Die Einrichtungsanleitung nennt einen Online-QR-Code-Generator. Vorschlag: nur `qrencode` empfehlen.',
            'Der Container läuft als root. Vorschlag: eigener Benutzer im Dockerfile.',
        ].map((x) => x.replace(/ Vorschlag: .*$/, '') + ' (im Stand 35fb9a4 behoben)') : [
            'Keine offenen Befunde aus dem Datenschutz-Audit (umgesetzt im Stand 35fb9a4).',
            'Zwischen Webserver und Backend spricht E-komo-mai weiter HTTP; bei getrennten Servern beschreibt die Einrichtungsanleitung TLS-Reverse-Proxy oder VPN.',
        ];
        return [
            ...DSV.kopf('Prüfliste Datenschutz', 'E-komo-mai – offene Punkte vor dem Einführungstag', a),
            { t: 'ul', items: punkte },
            { t: 'h2', text: `Hinweise zur Software (E-komo-mai, Stand ${version(a)})` },
            { t: 'p', text: alt(a) ? 'Diese Punkte kann die Schule nicht selbst beheben; sie betreffen die Entwicklung von E-komo-mai:' : 'Stand der Entwicklung von E-komo-mai:' },
            { t: 'ul', items: software },
        ];
    }

    DSV.registriere({
        id: 'ekomomai',
        name: 'E-komo-mai – Raumfinder am Einführungstag',
        formulare: false,
        fragen,
        auftragsverarbeiter,
        risiken,
        dokumente: (a) => [
            { id: 'vvt', titel: 'Verzeichnis von Verarbeitungstätigkeiten', datei: 'E-komo-mai-VVT', bloecke: vvt(a) },
            { id: 'art13', titel: 'Datenschutzhinweise', datei: 'E-komo-mai-Datenschutzhinweise', bloecke: hinweise(a) },
            { id: 'tom', titel: 'Technische und organisatorische Maßnahmen', datei: 'E-komo-mai-TOM', bloecke: tomDokument(a) },
            { id: 'dsfa', titel: 'Folgenabschätzung', datei: 'E-komo-mai-DSFA', bloecke: dsfa(a) },
            { id: 'avv', titel: 'Auftragsverarbeitung', datei: 'E-komo-mai-Auftragsverarbeitung', bloecke: avvDokument(a) },
            { id: 'pruefliste', titel: 'Prüfliste', datei: 'E-komo-mai-Pruefliste', bloecke: pruefliste(a) },
        ],
    });
})(typeof window !== 'undefined' ? window : globalThis);
