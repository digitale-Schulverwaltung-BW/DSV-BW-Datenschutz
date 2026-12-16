// ondisos: Online-Schulanmeldung. Fakten: ../../tools/ondisos/fakten.md
(function (root) {
    'use strict';

    const DSV = root.DSV;
    const W = DSV.wert;
    const L = DSV.LUECKE;

    const JA = [{ wert: 'ja', text: 'Ja' }, { wert: 'nein', text: 'Nein' }];
    const JA_UNBEKANNT = [...JA, { wert: 'unbekannt', text: 'Weiß nicht' }];

    const fragen = [
        {
            gruppe: 'Betrieb von ondisos',
            fragen: [
                { id: 'backend_betreiber', frage: 'Wer betreibt den ondisos-Server (Backend mit Datenbank)?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst (Server im Verwaltungsnetz der Schule)' },
                        { wert: 'schultraeger', text: 'Der Schulträger (z. B. städtische IT)' },
                        { wert: 'medienzentrum', text: 'Ein Kreismedienzentrum oder kommunales Rechenzentrum' },
                        { wert: 'dienstleister', text: 'Ein privater IT-Dienstleister' },
                    ] },
                { id: 'backend_name', frage: 'Name des Betreibers', typ: 'text',
                    wenn: (a) => a.backend_betreiber === 'medienzentrum' || a.backend_betreiber === 'dienstleister' },
                { id: 'backend_anschrift', frage: 'Anschrift des Betreibers', typ: 'textarea',
                    wenn: (a) => a.backend_betreiber === 'medienzentrum' || a.backend_betreiber === 'dienstleister' },
                { id: 'mehrere_schulen', frage: 'Nutzen weitere Schulen denselben ondisos-Server?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Jede Schule sieht nur ihre eigenen Anmeldungen (Mandantentrennung).' },
                { id: 'server_standort', frage: 'Wo steht der Server, und wie ist der Raum gesichert?', typ: 'textarea',
                    hilfe: 'Für die TOM (Zutrittskontrolle), z. B. „Serverraum im Verwaltungsgebäude, verschlossen, Schlüssel nur Hausmeister und Netzwerkberater“.' },
                { id: 'frontend_art', frage: 'Wie ist das Anmeldeformular auf der Homepage eingebunden?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'wordpress', text: 'WordPress-Plugin auf der Schulhomepage' },
                        { wert: 'standalone', text: 'Eigenständiges ondisos-Frontend (eigene Anmeldeseite)' },
                    ] },
                { id: 'website_betreiber', frage: 'Wer betreibt den Webserver, auf dem das Formular läuft?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein Webhoster oder Dienstleister' },
                    ] },
                { id: 'hoster_name', frage: 'Name des Webhosters', typ: 'text', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_anschrift', frage: 'Anschrift des Webhosters', typ: 'textarea', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_eu', frage: 'Stehen die Server des Webhosters in der EU/im EWR?', typ: 'auswahl', optionen: JA_UNBEKANNT,
                    wenn: (a) => a.website_betreiber === 'dienstleister',
                    hilfe: 'VwV Nr. 1.14: Server außerhalb des Geltungsbereichs der DSGVO sind unzulässig.' },
                { id: 'mail_betreiber', frage: 'Über welchen Mailserver gehen die Benachrichtigungen an die Schule?', typ: 'auswahl', pflicht: true,
                    standard: 'webserver',
                    hilfe: 'ondisos verschickt sie vom Webserver aus (PHP mail()). Meist leitet der Webserver an den Mailserver des Hosters oder des Schulträgers weiter.',
                    optionen: [
                        { wert: 'webserver', text: 'Mailserver des Webserver-Betreibers (siehe oben)' },
                        { wert: 'schultraeger', text: 'Mailserver des Schulträgers' },
                        { wert: 'schule', text: 'Mailserver der Schule' },
                        { wert: 'dienstleister', text: 'Anderer E-Mail-Anbieter' },
                    ] },
                { id: 'mail_anbieter', frage: 'Name und Anschrift des E-Mail-Anbieters', typ: 'textarea', wenn: (a) => a.mail_betreiber === 'dienstleister' },
                { id: 'mail_tls', frage: 'Werden Mails zwischen Webserver und Postfach verschlüsselt übertragen (TLS)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'fernwartung', frage: 'Hat ein externer Dienstleister Fernwartungszugang zum ondisos-Server?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Laut FAQ des KM ist auch Wartung mit möglichem Datenzugriff Auftragsverarbeitung.' },
                { id: 'fernwartung_name', frage: 'Name und Anschrift des Wartungsdienstleisters', typ: 'textarea', wenn: (a) => a.fernwartung === 'ja' },
                { id: 'subunternehmer', frage: 'Bekannte Subunternehmer der Auftragsverarbeiter', typ: 'textarea',
                    hilfe: 'Für Anlage 3 des Vertrags, z. B. das Rechenzentrum des Webhosters. Leer lassen, wenn unbekannt.' },
            ],
        },
        {
            gruppe: 'Zugriff und Sicherheit',
            fragen: [
                { id: 'zugriff_personen', frage: 'Wer hat in der Schule Zugriff auf die Anmeldungen?', typ: 'textarea',
                    standard: 'Schulleitung, Sekretariat und die für die Aufnahmeentscheidung zuständigen Abteilungsleitungen' },
                { id: 'login', frage: 'Ist die Anmeldung mit Benutzername und Passwort in ondisos eingeschaltet?', typ: 'auswahl', optionen: JA, standard: 'ja',
                    hilfe: 'Standard. Ohne Login (Modell A) ist der Zugriff nur über das Netz geschützt.' },
                { id: 'zwei_faktor', frage: 'Nutzen die Konten Zwei-Faktor-Anmeldung (App-Code)?', typ: 'auswahl', standard: 'alle',
                    optionen: [{ wert: 'alle', text: 'Alle Konten' }, { wert: 'admin', text: 'Nur Administratoren' }, { wert: 'nein', text: 'Nein' }],
                    wenn: (a) => a.login !== 'nein' },
                { id: 'netzsegment', frage: 'Steht der Server in einem eigenen Netzsegment (Verwaltungs-DMZ), erreichbar nur für Verwaltungsrechner und den Webserver?',
                    typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'ja' },
                { id: 'plattenverschluesselung', frage: 'Sind die Festplatten des Servers verschlüsselt?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_verschluesselt', frage: 'Werden Datensicherungen verschlüsselt gespeichert?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'virenscan', frage: 'Ist der Virenscan für Uploads (ClamAV) eingeschaltet?', typ: 'auswahl', optionen: JA, standard: 'ja' },
                { id: 'nominatim', frage: 'Ist die Teilort-Ermittlung über OpenStreetMap (Nominatim) eingeschaltet?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Einstellung NOMINATIM_CONTACT. Dann geht beim Excel-Export die Anschrift an Server der OpenStreetMap Foundation im Vereinigten Königreich.' },
                { id: 'smartphone_unterschrift', frage: 'Ist die Unterschrift per Smartphone (QR-Code) erlaubt?', typ: 'auswahl', optionen: JA, standard: 'ja' },
            ],
        },
        {
            gruppe: 'Aufbewahrung und Löschung',
            fragen: [
                { id: 'auto_expunge_tage', frage: 'Nach wie vielen Tagen werden archivierte Anmeldungen automatisch gelöscht?', typ: 'zahl', standard: '90',
                    hilfe: 'Einstellung AUTO_EXPUNGE_DAYS des Servers (Standard 90).' },
                { id: 'archivierung', frage: 'Wann archiviert das Sekretariat eine Anmeldung?', typ: 'textarea',
                    standard: 'Bei Aufnahme: nach der Übernahme in ASV-BW. Bei Ablehnung oder Rücknahme: sobald die Entscheidung bestandskräftig ist, spätestens zu Beginn des Schuljahres, für das die Anmeldung galt.',
                    hilfe: 'Für nicht aufgenommene Bewerber nennt die VwV keine Frist; Nr. 1.5.1 verlangt Löschung, sobald die Daten nicht mehr erforderlich sind. Bitte mit der/dem DSB abstimmen.' },
                { id: 'loeschroutine', frage: 'Gibt es einen festen Termin, an dem das Sekretariat alle Anmeldungen archiviert, den Papierkorb leert und die Benachrichtigungs-Mails löscht?', typ: 'auswahl', optionen: JA,
                    hilfe: 'ondisos löscht nur archivierte Anmeldungen automatisch. Neue, akzeptierte und abgelehnte Anmeldungen und der Papierkorb bleiben stehen, bis jemand handelt.' },
                { id: 'backup_rhythmus', frage: 'Wie oft werden Datenbank und Uploads gesichert?', typ: 'text', standard: 'täglich' },
                { id: 'backup_tage', frage: 'Wie viele Tage werden Datensicherungen aufbewahrt?', typ: 'zahl', standard: '30' },
                { id: 'audit_tage', frage: 'Wie viele Tage wird das Zugriffsprotokoll aufbewahrt?', typ: 'zahl', standard: '90',
                    hilfe: 'Einstellung AUDIT_LOG_RETENTION_DAYS (Standard 90).' },
                { id: 'webserver_log_tage', frage: 'Wie viele Tage bewahrt der Webserver seine Zugriffsprotokolle (IP-Adressen) auf?', typ: 'zahl',
                    hilfe: 'Beim Webhoster erfragen; üblich sind 7 bis 14 Tage.' },
                { id: 'papier_alternative', frage: 'Kann man sich alternativ auf Papier anmelden?', typ: 'auswahl', optionen: JA, standard: 'ja' },
            ],
        },
    ];

    // ---------- Ableitungen ----------

    const betreiberName = {
        schule: (a) => W(a, 'schule_name', 'Name der Schule'),
        schultraeger: (a) => W(a, 'traeger_name', 'Schulträger'),
    };

    /** Liste der Auftragsverarbeiter, zusammengefasst nach Stelle. */
    function auftragsverarbeiter(a) {
        const liste = [];
        const hinzu = (schluessel, name, anschrift, vorlage, aufgabe, umfang) => {
            let e = liste.find((x) => x.schluessel === schluessel);
            if (!e) {
                e = { schluessel, name, anschrift, vorlage, aufgaben: [], umfang: [] };
                liste.push(e);
            }
            e.aufgaben.push(aufgabe);
            e.umfang.push(umfang);
        };
        const traeger = () => [W(a, 'traeger_name', 'Schulträger'), W(a, 'traeger_anschrift', 'Anschrift des Schulträgers')];

        const BACKEND = 'Betrieb des ondisos-Servers (Webanwendung, Datenbank, hochgeladene Dateien, Datensicherung, Updates)';
        const BACKEND_UMFANG = 'speichert alle Anmeldedaten und Uploads bis zur Löschung';
        if (a.backend_betreiber === 'schultraeger') hinzu('traeger', ...traeger(), 'km-schultraeger', BACKEND, BACKEND_UMFANG);
        if (a.backend_betreiber === 'medienzentrum') {
            hinzu('backend', W(a, 'backend_name', 'Name des Betreibers'), W(a, 'backend_anschrift', 'Anschrift des Betreibers'), 'km-schultraeger', BACKEND, BACKEND_UMFANG);
        }
        if (a.backend_betreiber === 'dienstleister') {
            hinzu('backend', W(a, 'backend_name', 'Name des Betreibers'), W(a, 'backend_anschrift', 'Anschrift des Betreibers'), 'km-adv', BACKEND, BACKEND_UMFANG);
        }

        const WEB = `Betrieb des Webservers mit dem Anmeldeformular (${a.frontend_art === 'wordpress' ? 'WordPress-Plugin' : 'ondisos-Frontend'})`;
        const WEB_UMFANG = 'Formulardaten und Uploads durchlaufen den Server bei der Übermittlung, werden dort aber nicht gespeichert; Zugriffsprotokolle mit IP-Adressen';
        if (a.website_betreiber === 'schultraeger') hinzu('traeger', ...traeger(), 'km-schultraeger', WEB, WEB_UMFANG);
        if (a.website_betreiber === 'dienstleister') {
            hinzu('hoster', W(a, 'hoster_name', 'Name des Webhosters'), W(a, 'hoster_anschrift', 'Anschrift des Webhosters'), 'km-adv', WEB, WEB_UMFANG);
        }

        const MAIL = 'Zustellung der Benachrichtigungs-E-Mails an die Schule';
        const MAIL_UMFANG = 'E-Mails mit allen Formularangaben (ohne Uploads und Unterschrift) bis zur Zustellung bzw. Löschung im Postfach';
        const mail = a.mail_betreiber === 'webserver' ? a.website_betreiber : a.mail_betreiber;
        if (mail === 'schultraeger') hinzu('traeger', ...traeger(), 'km-schultraeger', MAIL, MAIL_UMFANG);
        if (mail === 'dienstleister') {
            if (a.mail_betreiber === 'webserver') {
                hinzu('hoster', W(a, 'hoster_name', 'Name des Webhosters'), W(a, 'hoster_anschrift', 'Anschrift des Webhosters'), 'km-adv', MAIL, MAIL_UMFANG);
            } else {
                hinzu('mail', W(a, 'mail_anbieter', 'E-Mail-Anbieter'), '', 'km-adv', MAIL, MAIL_UMFANG);
            }
        }

        if (a.fernwartung === 'ja') {
            hinzu('wartung', W(a, 'fernwartung_name', 'Wartungsdienstleister'), '', 'km-adv',
                'Fernwartung des ondisos-Servers', 'möglicher Zugriff auf alle gespeicherten Daten während der Wartung');
        }
        return liste;
    }

    /** Datenkategorien aus Formularanalyse oder Standardannahme. */
    function kategorien(analyse) {
        if (analyse && analyse.kategorien.length) return analyse.kategorien;
        return DSV.KATEGORIEN.filter((k) => DSV.standardKategorien.includes(k.id)).map((k) => ({ ...k, felder: [] }));
    }

    const hatKategorie = (analyse, id) => kategorien(analyse).some((k) => k.id === id);

    const betroffene = (analyse) => DSV.aufzaehlung([
        'Bewerberinnen und Bewerber um Aufnahme an der Schule',
        hatKategorie(analyse, 'erziehungsberechtigte') || !analyse ? 'deren Erziehungsberechtigte' : '',
        hatKategorie(analyse, 'betrieb') ? 'Ausbildende und Ansprechpersonen der Ausbildungsbetriebe' : '',
        'Beschäftigte der Schule mit Zugang zu ondisos (Benutzerkonten, Zugriffsprotokoll)',
    ]);

    const tage = (a, id, standard) => {
        const v = parseInt(a[id], 10);
        return Number.isFinite(v) ? v : standard;
    };

    // ---------- Textbausteine ----------

    function loeschfristenZeilen(a) {
        const expunge = tage(a, 'auto_expunge_tage', 90);
        return [
            ['Anmeldungen und Uploads in ondisos', `${W(a, 'archivierung', 'Zeitpunkt der Archivierung')} Archivierte Anmeldungen löscht ondisos nach ${expunge} Tagen automatisch und endgültig samt Uploads.`],
            ['Aufgenommene Schülerinnen und Schüler', 'Die erforderlichen Daten gehen in die Schulverwaltung (ASV-BW) und die Schülerakte über und folgen deren Fristen (VwV Nr. 2.5.3, z. B. Schülerakte 2 Jahre nach Verlassen der Schule).'],
            ['Benachrichtigungs-E-Mails im Postfach der Schule', 'Löschen, sobald die Anmeldung in ondisos archiviert ist.'],
            ['Ausdrucke und PDF-Dateien', 'Wie die Anmeldung; Ausdrucke nicht aufgenommener Bewerber vernichten (DIN 66399).'],
            ['Unterschrift per Smartphone (Zwischenspeicher)', 'Höchstens 10 Minuten, danach automatisch gelöscht.'],
            ['Download-Link für die Anmeldebestätigung', 'Gültig höchstens 24 Stunden (Standard 30 Minuten).'],
            ['Zugriffsprotokoll von ondisos', `${tage(a, 'audit_tage', 90)} Tage.`],
            ['Zugriffsprotokolle des Webservers', a.webserver_log_tage ? `${a.webserver_log_tage} Tage.` : L('Tage, beim Webserver-Betreiber erfragen')],
            ['Datensicherungen', `${tage(a, 'backup_tage', 30)} Tage; gelöschte Anmeldungen verschwinden damit spätestens nach dieser Zeit auch aus den Sicherungen.`],
        ];
    }

    function empfaengerZeilen(a, analyse) {
        const intern = [W(a, 'zugriff_personen', 'Personen mit Zugriff')];
        const zeilen = [
            ['Innerhalb der Schule', intern[0] + '. Übernahme der Daten aufgenommener Schülerinnen und Schüler in die Schulverwaltung (ASV-BW) per Excel-Import.'],
        ];
        for (const av of auftragsverarbeiter(a)) {
            zeilen.push([`Auftragsverarbeiter: ${av.name}`, DSV.aufzaehlung(av.aufgaben) + '.']);
        }
        if (a.nominatim === 'ja') {
            zeilen.push(['OpenStreetMap Foundation (Vereinigtes Königreich)', 'Straße, Hausnummer, PLZ und Ort beim Excel-Export, um den Teilort zu ermitteln. Übermittlung in ein Drittland auf Grundlage des Angemessenheitsbeschlusses der EU-Kommission für das Vereinigte Königreich.']);
        }
        if (hatKategorie(analyse, 'leistung') && analyse && analyse.kategorien.some((k) => k.felder.some((f) => /austausch/i.test(f.name)))) {
            zeilen.push(['Abgebende Einrichtung (z. B. Kindergarten)', 'Nur mit Einwilligung im Formular.']);
        }
        zeilen.push(['Weitere Empfänger', 'Keine. Eine Übermittlung an Dritte findet nur statt, wenn ein Gesetz sie vorschreibt.']);
        return zeilen;
    }

    function tomBloecke(a, analyse) {
        const login = a.login !== 'nein';
        const zweiFaktor = { alle: 'für alle Konten', admin: 'für Administratoren' }[a.zwei_faktor];
        const ja = (id) => a[id] === 'ja';
        const unbekannt = (id) => !a[id] || a[id] === 'unbekannt';
        const avs = auftragsverarbeiter(a);

        const bloecke = [];
        const abschnitt = (titel, punkte) => {
            bloecke.push({ t: 'h3', text: titel }, { t: 'ul', items: punkte.filter(Boolean) });
        };

        bloecke.push({ t: 'h2', text: 'Vertraulichkeit (Art. 32 Abs. 1 Buchst. b DSGVO)' });
        abschnitt('Zutrittskontrolle', [
            a.server_standort ? a.server_standort : L('Standort des Servers und Sicherung des Raums'),
            a.website_betreiber === 'dienstleister' ? 'Webserver im Rechenzentrum des Webhosters; Zutrittsschutz nach dessen TOM (Anlage zum Vertrag mit dem Webhoster).' : '',
        ]);
        abschnitt('Zugangskontrolle', [
            login ? 'Zugang zur Verwaltungsoberfläche nur mit persönlichem Benutzerkonto und Passwort; Passwörter werden nur als bcrypt-Hash gespeichert.' : 'Die Verwaltungsoberfläche hat kein eigenes Login; der Zugang ist ausschließlich über das Netz auf die Rechner der berechtigten Personen beschränkt.',
            login && zweiFaktor ? `Zwei-Faktor-Anmeldung (TOTP) ${zweiFaktor}; Wiederherstellungscodes nur als Hash gespeichert.` : '',
            login ? 'Sperre nach wiederholten Fehlversuchen (5 je Konto und Adresse bzw. 20 je Adresse in 15 Minuten); Sitzungen enden nach 60 Minuten Inaktivität.' : '',
            ja('netzsegment') ? 'Server in einem eigenen Netzsegment (Verwaltungs-DMZ). Erreichbar sind die Oberfläche nur von den Verwaltungsrechnern und die Schnittstelle nur vom Webserver der Anmeldeseite.' : 'Netzfreigaben (Allowlist) beschränken, von welchen Adressen Oberfläche und Schnittstelle erreichbar sind.',
            unbekannt('netzsegment') ? L('Netzsegment des Servers beim Betreiber erfragen') : '',
            'Datenbank nicht von außen erreichbar; Verwaltungsoberfläche und Schnittstelle auf getrennten Ports.',
        ]);
        abschnitt('Zugriffskontrolle', [
            `Zugriff auf Anmeldungen nur für: ${W(a, 'zugriff_personen', 'Personen mit Zugriff')}.`,
            a.mehrere_schulen === 'ja' ? 'Mandantentrennung: Jede Schule sieht ausschließlich ihre eigenen Anmeldungen und Formulare; jede Datenbankabfrage ist auf die Schule beschränkt, Zugriffsversuche auf fremde Datensätze werden protokolliert.' : 'Jede Datenbankabfrage ist auf die Schule beschränkt; Zugriffsversuche auf fremde Datensätze werden protokolliert.',
            'Hochgeladene Dateien werden nur nach Anmeldung über die Anwendung ausgeliefert, nicht direkt über den Webserver.',
            'Der Webserver der Anmeldeseite speichert keine Anmeldungen; er reicht sie unmittelbar an den ondisos-Server weiter.',
            'Exporte (Excel, PDF) werden bei Bedarf erzeugt und nicht auf dem Server abgelegt.',
        ]);

        bloecke.push({ t: 'h2', text: 'Integrität (Art. 32 Abs. 1 Buchst. b DSGVO)' });
        abschnitt('Weitergabekontrolle', [
            'Übertragung zwischen Browser und Webserver ausschließlich verschlüsselt (HTTPS, VwV Nr. 2.2.1).',
            'Jede Anfrage des Webservers an den ondisos-Server ist mit einem schulspezifischen Schlüssel signiert (HMAC-SHA256 mit Zeitstempel und Einmalwert); Uploads sind zusätzlich über ihre Prüfsumme gesichert. Die Verbindung läuft über HTTPS.',
            ja('mail_tls') ? 'Benachrichtigungs-E-Mails werden verschlüsselt (TLS) zum Postfach der Schule übertragen.'
                : `Benachrichtigungs-E-Mails enthalten die Formularangaben ohne Uploads. ${L('Transportverschlüsselung (TLS) des Mailwegs beim Betreiber prüfen')}`,
            'Bewerberinnen und Bewerber erhalten ihre Anmeldebestätigung nicht per E-Mail, sondern als PDF-Download über einen zeitlich begrenzten Link.',
            'Keine Einbindung externer Dienste auf der Anmeldeseite (keine Tracker, keine Schriftarten oder Skripte von fremden Servern, kein Captcha).',
            a.nominatim === 'ja' ? 'Beim Excel-Export wird die Anschrift an den Dienst Nominatim der OpenStreetMap Foundation übermittelt, um den Teilort zu ermitteln.' : 'Keine Übermittlung an externe Dienste (die optionale Teilort-Ermittlung über OpenStreetMap ist ausgeschaltet).',
        ]);
        abschnitt('Eingabekontrolle', [
            'Zugriffsprotokoll: Anmeldung am System, Ansehen von Anmeldungen, Downloads, Exporte, Statusänderungen, Löschungen und Änderungen an Formularen werden mit Zeitpunkt, Benutzer und Adresse protokolliert, ohne Inhalte der Anmeldungen.',
            `Aufbewahrung des Zugriffsprotokolls: ${tage(a, 'audit_tage', 90)} Tage.`,
            'Formularänderungen werden mit Versionsverlauf gespeichert.',
        ]);

        bloecke.push({ t: 'h2', text: 'Verfügbarkeit und Belastbarkeit (Art. 32 Abs. 1 Buchst. b und c DSGVO)' });
        abschnitt('Verfügbarkeitskontrolle', [
            `Datensicherung von Datenbank und Uploads ${a.backup_rhythmus || L('Rhythmus')}; Aufbewahrung ${tage(a, 'backup_tage', 30)} Tage${ja('backup_verschluesselt') ? ', verschlüsselt' : ''}.`,
            unbekannt('backup_verschluesselt') ? L('Verschlüsselung der Datensicherungen beim Betreiber erfragen') : '',
            ja('virenscan') ? 'Hochgeladene Dateien werden auf Schadsoftware geprüft (ClamAV), nur in zugelassenen Formaten angenommen und auf ihren tatsächlichen Dateityp geprüft.' : 'Hochgeladene Dateien werden nur in zugelassenen Formaten angenommen und auf ihren tatsächlichen Dateityp geprüft.',
            'Begrenzung der Anfragen je Besucher (Rate-Limit) gegen Überlastung und automatisierte Angriffe.',
            'Regelmäßige Updates von ondisos und Betriebssystem durch den Betreiber.',
        ]);

        bloecke.push({ t: 'h2', text: 'Verfahren zur regelmäßigen Überprüfung (Art. 25 Abs. 1, Art. 32 Abs. 1 Buchst. d DSGVO)' });
        abschnitt('Datenschutz-Management', [
            'Verantwortlich ist die Schulleitung; die/der Datenschutzbeauftragte der Schule wird bei Änderungen beteiligt.',
            'Überprüfung dieser Maßnahmen jährlich vor Beginn des Anmeldezeitraums und nach jedem größeren Update.',
        ]);
        abschnitt('Umgang mit Sicherheitsvorfällen', [
            'Datenpannen meldet die Schule möglichst innerhalb von 72 Stunden dem Landesbeauftragten für den Datenschutz, mit Kopie an die Datenschutzbeauftragte bzw. den Datenschutzbeauftragten und die Schulaufsicht (VwV Nr. 1.10).',
            avs.length ? 'Auftragsverarbeiter melden Vorfälle unverzüglich an die Schule.' : '',
            'Bei Verdacht auf Kompromittierung werden die Schlüssel zwischen Webserver und ondisos-Server sowie die Passwörter erneuert.',
        ]);
        abschnitt('Datenschutzfreundliche Voreinstellungen (Art. 25 Abs. 2 DSGVO)', [
            'Das Formular fragt nur ab, was für die Aufnahmeentscheidung erforderlich ist; freiwillige Angaben sind gekennzeichnet.',
            `Automatische Löschung archivierter Anmeldungen nach ${tage(a, 'auto_expunge_tage', 90)} Tagen.`,
            'IP-Adressen der Bewerberinnen und Bewerber werden nicht mit der Anmeldung gespeichert; für die Begrenzung der Anfragen dient eine nicht umkehrbare, pseudonyme Kennung.',
            a.frontend_art === 'wordpress' ? 'Das Anmeldeformular setzt keine eigenen Cookies; kein Tracking.' : 'Keine Cookies außer dem technisch notwendigen Sitzungscookie; kein Tracking.',
        ]);
        abschnitt('Auftragskontrolle', [
            avs.length ? `Auftragsverarbeitungsverträge nach Art. 28 DSGVO mit: ${DSV.aufzaehlung(avs.map((x) => x.name))}.` : 'Keine Auftragsverarbeitung: Die Schule betreibt alle Komponenten selbst.',
        ]);
        abschnitt('Pseudonymisierung und Verschlüsselung (Art. 32 Abs. 1 Buchst. a DSGVO)', [
            'Transportverschlüsselung (HTTPS) auf allen Verbindungen.',
            ja('plattenverschluesselung') ? 'Festplatten des Servers verschlüsselt.' : (unbekannt('plattenverschluesselung') ? L('Festplattenverschlüsselung des Servers beim Betreiber erfragen') : 'Die Daten liegen unverschlüsselt auf den Datenträgern des Servers; Schutz durch Zutritts- und Zugangskontrolle.'),
            'Geheimnisse der Zwei-Faktor-Anmeldung verschlüsselt, Passwörter und Wiederherstellungscodes nur als Hash gespeichert.',
        ]);
        return bloecke;
    }

    // ---------- Dokumente ----------

    function vvt(a, analyse) {
        const kats = kategorien(analyse);
        const datenliste = kats.map((k) => '- ' + k.name + (k.art9 ? ' (besondere Kategorie, Art. 9 DSGVO)' : '')).join('\n');
        const avs = auftragsverarbeiter(a);
        const drittland = a.nominatim === 'ja'
            ? 'Vereinigtes Königreich (OpenStreetMap Foundation, Teilort-Ermittlung): Angemessenheitsbeschluss der EU-Kommission. Sonst keine.'
            : (a.hoster_eu === 'nein' ? L('Server des Webhosters außerhalb der EU: nach VwV Nr. 1.14 unzulässig, Hoster wechseln') : 'Keine.');

        const zeilen = [
            ['1', 'Verantwortlicher, Datenschutzbeauftragte/r',
                `${DSV.verantwortlicher(a)}\nvertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}\n\n**Datenschutzbeauftragte/r:** ${a.dsb_name ? a.dsb_name + ', ' : ''}${W(a, 'dsb_kontakt', 'Kontakt DSB')}`],
            ['', 'Bezeichnung der Verarbeitung', 'Online-Anmeldung und Aufnahmeverfahren mit ondisos'],
            ['2', 'Zweck der Verarbeitung',
                'Entgegennahme und Bearbeitung von Anmeldungen bzw. Bewerbungen für die Bildungsgänge der Schule über ein Online-Formular, Vorbereitung der Aufnahmeentscheidung, Benachrichtigung der Schule, Übernahme der Daten aufgenommener Schülerinnen und Schüler in die Schulverwaltung (ASV-BW).\n\n'
                + `**Rechtsgrundlage:** ${DSV.RECHTSGRUNDLAGE_SCHULE}; für freiwillige Angaben ${DSV.RECHTSGRUNDLAGE_EINWILLIGUNG}.`],
            ['3', 'Kategorien betroffener Personen und personenbezogener Daten',
                `**Betroffene:** ${betroffene(analyse)}.\n\n**Daten aus dem Anmeldeformular${analyse ? ' (ausgewertet: ' + analyse.formulare.map((f) => f.titel).join(', ') + ')' : ''}:**\n${datenliste}\n\n`
                + '**Technisch und organisatorisch:** Zeitpunkt und Status der Anmeldung; Benutzerkonten der Schule; Zugriffsprotokoll (Zeitpunkt, Benutzer, IP-Adresse, Aktion); Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt, aufgerufene Seite).'],
            ['4', 'Kategorien von Empfängern', empfaengerZeilen(a, analyse).map(([w, was]) => `**${w}:** ${was}`).join('\n\n')],
            ['5', 'Übermittlung in Drittländer', drittland],
            ['6', 'Löschfristen', loeschfristenZeilen(a).map(([w, f]) => `**${w}:** ${f}`).join('\n\n')],
            ['7', 'Technische und organisatorische Maßnahmen (Art. 32 DSGVO)',
                'Ausführlich in der Anlage „Technische und organisatorische Maßnahmen“. Kurzfassung: verschlüsselte Übertragung (HTTPS) und signierte Schnittstelle; '
                + `Server ${a.netzsegment === 'ja' ? 'in eigenem Netzsegment' : 'mit Netzfreigaben'}; ${a.login !== 'nein' ? 'persönliche Konten' + (a.zwei_faktor && a.zwei_faktor !== 'nein' ? ' mit Zwei-Faktor-Anmeldung' : '') : 'Zugang nur aus dem Verwaltungsnetz'}; `
                + 'Zugriffsprotokoll; regelmäßige Datensicherung; automatische Löschung; keine externen Dienste und kein Tracking.'],
            ['8.1', 'Rechtmäßigkeit, Treu und Glauben, Transparenz',
                'Rechtsgrundlage siehe Nr. 2. Der Datenschutzhinweis nach Art. 13 DSGVO ist auf der Anmeldeseite vor dem Absenden abrufbar und muss bestätigt werden; Pflicht- und freiwillige Angaben sind gekennzeichnet.'],
            ['8.2', 'Zweckbindung', 'Die Daten werden nur für das Aufnahmeverfahren und, bei Aufnahme, für die Schulverwaltung verwendet. Keine Weitergabe für andere Zwecke.'],
            ['8.3', 'Datenminimierung',
                'Das Formular enthält nur Angaben, die für die Aufnahmeentscheidung erforderlich sind. Angaben, die erst nach der Aufnahme benötigt werden (z. B. Religionszugehörigkeit, Verkehrssprache, VwV Nr. 1.4), werden erst mit dem Aufnahmebogen erhoben. IP-Adressen werden nicht mit der Anmeldung gespeichert.'],
            ['8.4', 'Richtigkeit', 'Eingabeprüfungen im Formular; Bewerberinnen und Bewerber erhalten eine Bestätigung zur Kontrolle; Korrekturen jederzeit über die Schule.'],
            ['8.5', 'Speicherbegrenzung', 'Löschfristen siehe Nr. 6; archivierte Anmeldungen löscht ondisos automatisch.'],
            ['8.6', 'Integrität und Vertraulichkeit', 'Siehe Nr. 7 und Anlage.'],
        ];

        return [
            ...DSV.kopf('Verzeichnis von Verarbeitungstätigkeiten', 'Eintrag nach Art. 30 Abs. 1 DSGVO, gegliedert nach dem Formular des Kultusministeriums', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Der Eintrag kann in vvbw-online übernommen werden (VwV Nr. 1.8).' },
            { t: 'table', head: ['Nr.', 'Angabe', 'Inhalt'], rows: zeilen, widths: [0.6, 2.2, 7] },
            { t: 'p', text: `Datenschutz-Folgenabschätzung: durchgeführt nach VwV Nr. 1.9 (Dokument „Datenschutz-Folgenabschätzung“), Stand ${L('Datum der Entscheidung der Schulleitung')}` },
            { t: 'p', text: `Datum der Erstellung/Änderung: ${a._stand || DSV.datum(new Date())}` },
        ];
    }

    function hinweisArt13(a, analyse) {
        const kats = kategorien(analyse);
        const mitEinwilligung = analyse ? analyse.kategorien.some((k) => k.id === 'einwilligung' && k.felder.some((f) => !f.pflicht || /austausch/i.test(f.name))) : false;
        const ranking = analyse && analyse.warnungen.some((w) => w.art === 'art22');
        const avs = auftragsverarbeiter(a);

        return [
            ...DSV.kopf('Datenschutzhinweise zur Online-Anmeldung', 'Informationen nach Art. 13 der Datenschutz-Grundverordnung (DSGVO)', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Diese Seite auf der Homepage veröffentlichen und im Formular im Feld „consent_DatenschutzOk“ verlinken.' },
            { t: 'h2', text: '1. Verantwortlich' },
            { t: 'p', text: DSV.verantwortlicher(a) },
            { t: 'p', text: 'Die Schule wird durch die Schulleitung vertreten.' },
            { t: 'h2', text: '2. Datenschutzbeauftragte/r der Schule' },
            { t: 'p', text: W(a, 'dsb_kontakt', 'Kontakt DSB') },
            { t: 'h2', text: '3. Zweck und Rechtsgrundlage' },
            { t: 'p', text: 'Mit der Online-Anmeldung können Sie sich für die Bildungsgänge der Schule anmelden bzw. bewerben. Ihre Angaben verwenden wir ausschließlich, um das Aufnahmeverfahren durchzuführen und, wenn Sie aufgenommen werden, Ihre Schülerdaten in der Schulverwaltung anzulegen.' },
            { t: 'p', text: `Rechtsgrundlage ist ${DSV.RECHTSGRUNDLAGE_SCHULE}.` },
            ...(mitEinwilligung ? [{ t: 'p', text: `Freiwillige Angaben und gesondert erklärte Einwilligungen verarbeiten wir auf Grundlage von ${DSV.RECHTSGRUNDLAGE_EINWILLIGUNG}.` }] : []),
            { t: 'p', text: 'Mit * gekennzeichnete Angaben sind Pflichtangaben. Ohne sie können wir Ihre Anmeldung nicht bearbeiten.'
                + (a.papier_alternative !== 'nein' ? ' Statt online können Sie sich auch auf Papier anmelden; das Formular erhalten Sie im Sekretariat.' : '') },
            { t: 'h2', text: '4. Welche Daten wir verarbeiten' },
            { t: 'ul', items: [...kats.map((k) => k.name), 'Zeitpunkt der Anmeldung'] },
            { t: 'h2', text: '5. So läuft die Anmeldung technisch ab' },
            { t: 'ul', items: [
                'Ihre Angaben werden verschlüsselt (HTTPS) übertragen.',
                `Der Webserver der Anmeldeseite speichert Ihre Anmeldung nicht. Er leitet sie sofort an den Anmeldeserver der Schule (ondisos) weiter${a.backend_betreiber === 'schule' ? ', der im Verwaltungsnetz der Schule steht' : ''}.`,
                'Das Sekretariat erhält eine E-Mail-Benachrichtigung mit Ihren Angaben (ohne hochgeladene Dateien).',
                'Sie erhalten nach dem Absenden eine Bestätigung als PDF zum Herunterladen. Der Link ist nur kurze Zeit gültig. Wir senden Ihnen keine E-Mail mit Ihren Daten.',
                a.smartphone_unterschrift !== 'nein' ? 'Unterschreiben Sie per Smartphone (QR-Code), wird die Unterschrift höchstens 10 Minuten zwischengespeichert und dann gelöscht.' : '',
                'Wir setzen kein Tracking und keine Dienste anderer Anbieter ein. ' + (a.frontend_art === 'wordpress'
                    ? 'Das Anmeldeformular setzt keine eigenen Cookies.'
                    : 'Ein technisch notwendiges Sitzungscookie schützt das Formular vor Missbrauch und wird beim Schließen des Browsers gelöscht.'),
                'Ihre IP-Adresse wird nicht mit der Anmeldung gespeichert. Der Webserver protokolliert Zugriffe kurzzeitig zur Sicherheit.',
                ranking ? 'Das Formular berechnet aus Ihren Angaben eine Rangfolge (z. B. eine Durchschnittsnote). Sie dient nur der Vorsortierung; über die Aufnahme entscheidet die Schule im Einzelfall.' : '',
            ].filter(Boolean) },
            { t: 'h2', text: '6. Empfänger' },
            { t: 'p', text: `Innerhalb der Schule erhalten nur die Personen Zugriff, die über die Aufnahme entscheiden oder sie verwalten (${W(a, 'zugriff_personen', 'Personen mit Zugriff')}).` },
            ...(avs.length ? [
                { t: 'p', text: 'Folgende Stellen verarbeiten die Daten in unserem Auftrag und nach unserer Weisung (Art. 28 DSGVO):' },
                { t: 'ul', items: avs.map((x) => `${x.name}: ${DSV.aufzaehlung(x.aufgaben)}`) },
            ] : []),
            ...(a.nominatim === 'ja' ? [{ t: 'p', text: 'Um den Teilort Ihrer Anschrift zu ermitteln, übermitteln wir Straße, Hausnummer, PLZ und Ort an den Dienst Nominatim der OpenStreetMap Foundation im Vereinigten Königreich. Für das Vereinigte Königreich besteht ein Angemessenheitsbeschluss der EU-Kommission.' }] : []),
            { t: 'p', text: 'Eine Übermittlung an andere Dritte findet nicht statt, es sei denn, ein Gesetz schreibt sie vor.' },
            { t: 'h2', text: '7. Speicherdauer' },
            { t: 'p', text: `Wenn Sie nicht aufgenommen werden oder Ihre Anmeldung zurückziehen, löschen wir Ihre Daten, sobald das Aufnahmeverfahren abgeschlossen ist, spätestens ${tage(a, 'auto_expunge_tage', 90)} Tage danach. Wenn Sie aufgenommen werden, übernehmen wir die erforderlichen Daten in die Schulverwaltung; dort gelten die Aufbewahrungsfristen der Verwaltungsvorschrift „Datenschutz an öffentlichen Schulen“. Aus Datensicherungen verschwinden gelöschte Daten nach höchstens ${tage(a, 'backup_tage', 30)} Tagen.` },
            { t: 'h2', text: '8. Ihre Rechte' },
            ...DSV.rechteBloecke(a, mitEinwilligung),
            { t: 'h2', text: '9. Keine automatisierte Entscheidung' },
            { t: 'p', text: 'Über Ihre Aufnahme entscheidet die Schule. Eine ausschließlich automatisierte Entscheidung (Art. 22 DSGVO) findet nicht statt.' },
        ];
    }

    function homepageBaustein(a) {
        const hoster = a.website_betreiber === 'dienstleister' ? W(a, 'hoster_name', 'Name des Webhosters')
            : a.website_betreiber === 'schultraeger' ? W(a, 'traeger_name', 'Schulträger') : null;
        return [
            ...DSV.kopf('Baustein für die Datenschutzerklärung der Homepage', 'Abschnitt „Online-Anmeldung“ zum Einfügen in die allgemeine Datenschutzerklärung (Muster des Kultusministeriums, Abschnitt 2)', a),
            { t: 'note', text: 'Die allgemeine Datenschutzerklärung der Homepage richtet sich nach dem Muster in „Hinweise zu Angaben im Internetauftritt von Schulen“ des Kultusministeriums (it.kultus-bw.de, Datenschutz an Schulen). Diesen Abschnitt dort unter „Erhebung und Speicherung personenbezogener Daten“ einfügen und auf die ausführlichen Datenschutzhinweise zur Online-Anmeldung verlinken.' },
            { t: 'h2', text: 'Online-Anmeldung' },
            { t: 'p', text: `Über unsere Homepage können Sie sich online für unsere Bildungsgänge anmelden. Dafür setzen wir die Software ondisos ein${a.frontend_art === 'wordpress' ? ', eingebunden als Erweiterung (Plugin) dieser Website' : ''}. Ihre Angaben werden verschlüsselt übertragen und nicht auf dem Webserver gespeichert, sondern sofort an den Anmeldeserver der Schule weitergeleitet. Wir verwenden sie ausschließlich für das Aufnahmeverfahren.` },
            { t: 'p', text: `Rechtsgrundlage ist ${DSV.RECHTSGRUNDLAGE_SCHULE}. Welche Daten wir erheben, an wen sie gehen und wann wir sie löschen, erfahren Sie in den Datenschutzhinweisen zur Online-Anmeldung: ${L('Link auf die Seite mit den Datenschutzhinweisen zur Online-Anmeldung')}.` },
            { t: 'p', text: (a.frontend_art === 'wordpress'
                ? 'Das Anmeldeformular setzt keine eigenen Cookies.'
                : 'Die Anmeldeseite setzt ein technisch notwendiges Sitzungscookie, das das Formular vor Missbrauch schützt und beim Schließen des Browsers gelöscht wird (§ 25 Abs. 2 Nr. 2 TDDDG). Eine Einwilligung ist dafür nicht erforderlich.')
                + ' Externe Dienste, Schriftarten oder Tracking setzt die Anmeldung nicht ein.' },
            ...(hoster ? [{ t: 'p', text: `Die Website wird von ${hoster} in unserem Auftrag betrieben (Art. 28 DSGVO). Dort durchlaufen die Anmeldedaten den Webserver bei der Übermittlung.` }] : []),
        ];
    }

    function tomDokument(a, analyse) {
        return [
            ...DSV.kopf('Technische und organisatorische Maßnahmen', 'Online-Anmeldung mit ondisos – Anlage zum Verzeichnis von Verarbeitungstätigkeiten (Nr. 7) und Anlage 2 zu Auftragsverarbeitungsverträgen', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Maßnahmen der Software sind aus ondisos belegt; Maßnahmen des Betreibers (Raum, Netz, Datensicherung) bitte mit ihm abgleichen.' },
            ...tomBloecke(a, analyse),
        ];
    }

    function avvDokument(a, analyse) {
        const avs = auftragsverarbeiter(a);
        const kats = kategorien(analyse);
        const bloecke = [
            ...DSV.kopf('Auftragsverarbeitung: Prüfergebnis und Ausfüllhilfe', 'Online-Anmeldung mit ondisos', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS },
        ];
        if (!avs.length) {
            bloecke.push({ t: 'p', text: 'Nach Ihren Angaben betreibt die Schule Anmeldeserver, Webserver und Mailserver selbst, und kein Dienstleister hat Wartungszugang. Für ondisos ist daher **kein Auftragsverarbeitungsvertrag** erforderlich.' });
            bloecke.push({ t: 'p', text: 'Betreut der Schulträger das Verwaltungsnetz, auf dem der Server steht, prüfen Sie, ob der bestehende Vertrag mit dem Schulträger („Bereitstellung des Verwaltungs- und Lehrernetzes sowie dazugehöriger Software“) die Wartung dieses Servers abdeckt.' });
            return bloecke;
        }

        bloecke.push({ t: 'p', text: `Für ondisos ist mit ${avs.length === 1 ? 'folgender Stelle' : 'folgenden Stellen'} ein Vertrag nach Art. 28 DSGVO zu schließen (VwV Nr. 1.14). Die Schule bleibt Verantwortliche.` });
        bloecke.push({ t: 'table', head: ['Auftragsverarbeiter', 'Aufgabe', 'Vorlage'], widths: [3, 5, 3],
            rows: avs.map((x) => [x.name, DSV.aufzaehlung(x.aufgaben), x.vorlage === 'km-schultraeger' ? 'KM-Muster Schule–Schulträger (2025)' : 'KM-Vorlage ADV (2021)']) });

        bloecke.push({ t: 'h2', text: 'Vorlagen' });
        bloecke.push({ t: 'ul', items: [
            '**KM-Muster Schule–Schulträger (30.07.2025)** mit Anlagen 1–3: it.kultus-bw.de → Datenschutz an Schulen → Auftragsverarbeitungsvertrag Schule–Schulträger. Für Schulträger, Kreismedienzentren und kommunale Rechenzentren. Besteht schon ein solcher Vertrag, genügt eine Ergänzung der Nummern 1, 2 und 4.',
            '**KM-Vorlage ADV mit Anlage 1 (02/2021)** und Hinweise zur Verwendung: it.kultus-bw.de → Datenschutz an Schulen → Formulare. Für private Dienstleister. Viele Webhoster bieten eigene Verträge an; diese sind zulässig, wenn sie Art. 28 Abs. 3 DSGVO erfüllen.',
        ] });

        for (const av of avs) {
            bloecke.push({ t: 'pagebreak' });
            bloecke.push({ t: 'h2', text: `Vertrag mit ${av.name}` });
            bloecke.push({ t: 'p', text: `**Vorlage:** ${av.vorlage === 'km-schultraeger' ? 'KM-Muster Schule–Schulträger' : 'KM-Vorlage ADV'}` });
            bloecke.push({ t: 'h3', text: 'Vertragsparteien' });
            bloecke.push({ t: 'p', text: `**Auftraggeber:** ${W(a, 'schule_name', 'Name der Schule')}, ${W(a, 'schule_anschrift', 'Anschrift').replace(/\n/g, ', ')}, vertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}` });
            bloecke.push({ t: 'p', text: `**Auftragsverarbeiter:** ${av.name}${av.anschrift ? ', ' + av.anschrift.replace(/\n/g, ', ') : ''}` });
            bloecke.push({ t: 'p', text: `**Datenschutzbeauftragte:** Schule: ${W(a, 'dsb_kontakt', 'Kontakt DSB').replace(/\n/g, ', ')}; Auftragsverarbeiter: ${av.schluessel === 'traeger' && a.traeger_dsb ? a.traeger_dsb : L('Kontakt DSB des Auftragsverarbeiters')}` });
            bloecke.push({ t: 'h3', text: 'Nr. 1 Gegenstand (Dienst ergänzen)' });
            bloecke.push({ t: 'ul', items: av.aufgaben.map((x) => x + ' für das Verfahren „Online-Anmeldung mit ondisos“') });
            bloecke.push({ t: 'h3', text: 'Nr. 2 Art und Zweck der Verarbeitung' });
            bloecke.push({ t: 'p', text: `Die Schule nimmt mit der Software ondisos Anmeldungen für ihre Bildungsgänge online entgegen. Der Auftragsverarbeiter übernimmt: ${DSV.aufzaehlung(av.aufgaben)}. Umfang: ${DSV.aufzaehlung(av.umfang)}. Die Daten werden ausschließlich auf Weisung der Schule verarbeitet; eine Auswertung für eigene Zwecke findet nicht statt.` });
            bloecke.push({ t: 'p', text: `**Betroffene Personen:** ${betroffene(analyse)}.` });
            bloecke.push({ t: 'h3', text: 'Nr. 4 Kategorien personenbezogener Daten (ankreuzen und eintragen)' });
            const avvKat = new Map();
            for (const k of kats) {
                if (!avvKat.has(k.avv)) avvKat.set(k.avv, []);
                avvKat.get(k.avv).push(k.name);
            }
            if (!avvKat.has('Bewerberdaten')) avvKat.set('Bewerberdaten', ['Anmeldung/Bewerbung für einen Bildungsgang mit Status der Aufnahmeentscheidung']);
            const technisch = av.schluessel === 'traeger' || av.schluessel === 'backend' || av.schluessel === 'wartung'
                ? 'Zugriffsprotokoll (Zeitpunkt, Benutzer, IP-Adresse, Aktion); Benutzerkonten der Schule'
                : 'Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt, aufgerufene Seite)';
            avvKat.set('Technische Daten', [...(avvKat.get('Technische Daten') || []), technisch]);
            if (av.schluessel !== 'hoster' && av.schluessel !== 'mail') {
                avvKat.set('Nutzerkennungen', ['Benutzernamen der Beschäftigten mit Zugang zu ondisos']);
                avvKat.set('Passwörter', ['nur als Hash gespeichert']);
            }
            bloecke.push({ t: 'table', head: ['☒ Kategorie', 'Daten'], widths: [3, 7],
                rows: [...avvKat.entries()].map(([k, d]) => ['☒ ' + k, d.join('; ')]) });
            bloecke.push({ t: 'h3', text: 'Anlage 2 (TOM)' });
            bloecke.push({ t: 'p', text: av.schluessel === 'hoster' || av.schluessel === 'mail'
                ? 'Die TOM des Dienstleisters (Rechenzentrum, Zugang, Datensicherung) liefert dieser. Zusätzlich die Maßnahmen der Software aus dem Dokument „Technische und organisatorische Maßnahmen“ beifügen.'
                : 'Dokument „Technische und organisatorische Maßnahmen“ beifügen; Raum-, Netz- und Sicherungsmaßnahmen mit dem Betreiber abgleichen.' });
            bloecke.push({ t: 'h3', text: 'Anlage 3 (Subunternehmer)' });
            bloecke.push({ t: 'p', text: a.subunternehmer ? a.subunternehmer : L('Subunternehmer beim Auftragsverarbeiter erfragen, sonst „keine“') });
        }
        return bloecke;
    }

    function pruefliste(a, analyse) {
        const punkte = [];
        const avs = auftragsverarbeiter(a);
        const offeneMassnahmen = risiken(a, analyse).filter((x) => x.offen.length);
        punkte.push('**Datenschutz-Folgenabschätzung:** Entwurf im Dokument „Folgenabschätzung“. Mit dem DSFA-Team und der/dem DSB prüfen, von der Schulleitung entscheiden lassen und das Datum im Verzeichnis eintragen (VwV Nr. 1.9).'
            + (offeneMassnahmen.length ? ` Offene Maßnahmen dort: ${offeneMassnahmen.map((x) => x.nr).join(', ')}.` : ''));
        punkte.push('**Verzeichnis:** Eintrag in vvbw-online übernehmen oder dem schulischen Verzeichnis beifügen; vor dem ersten Anmeldezeitraum.');
        if (avs.length) punkte.push(`**Verträge:** ${DSV.aufzaehlung(avs.map((x) => x.name))} – vor Inbetriebnahme abschließen.`);
        if (a.hoster_eu === 'nein') punkte.push('**Webhoster außerhalb der EU:** nach VwV Nr. 1.14 unzulässig.');
        if (a.hoster_eu === 'unbekannt') punkte.push('**Serverstandort des Webhosters** klären (EU/EWR erforderlich).');
        if (a.login === 'nein') punkte.push('**Kein Login:** Zugriff ist nur über das Netz geschützt, und das Zugriffsprotokoll kennt keine Personen. Login einschalten empfohlen.');
        if (a.login !== 'nein' && a.zwei_faktor === 'nein') punkte.push('**Zwei-Faktor-Anmeldung** für alle Konten einschalten (Einstellungen → Zwei-Faktor).');
        if (a.mail_tls !== 'ja') punkte.push('**Mailweg:** Die Benachrichtigung enthält alle Formularangaben. Transportverschlüsselung (TLS) vom Webserver bis zum Postfach mit dem Betreiber klären.');
        if (a.plattenverschluesselung !== 'ja') punkte.push('**Festplattenverschlüsselung** des Servers klären; ondisos speichert die Anmeldungen unverschlüsselt in der Datenbank.');
        if (a.virenscan === 'nein') punkte.push('**Virenscan** für Uploads einschalten (VIRUS_SCAN_ENABLED, ClamAV).');
        if (a.loeschroutine !== 'ja') punkte.push('**Löschroutine im Sekretariat:** ondisos löscht nur archivierte Anmeldungen automatisch. Anmeldungen mit Status „neu“, „akzeptiert“ oder „abgelehnt“ und der Papierkorb bleiben stehen, bis jemand sie archiviert bzw. endgültig löscht. Zum Ende des Aufnahmeverfahrens alle Anmeldungen archivieren und den Papierkorb leeren; Benachrichtigungs-Mails im Postfach löschen.');
        punkte.push('**Archiv:** Vor dem Löschen sind Unterlagen dem zuständigen Archiv anzubieten (VwV Nr. 1.5.3, Landesarchivgesetz). Mit dem Archiv klären, ob es auf Anmeldedaten verzichtet.');
        punkte.push('**Datenschutzhinweis verlinken:** Im Feld „consent_DatenschutzOk“ jedes Formulars auf die Seite mit den Datenschutzhinweisen zur Online-Anmeldung verlinken.');
        if (!analyse) punkte.push('**Formulare nicht ausgewertet:** Die Datenkategorien entsprechen der ondisos-Standardvorlage. Für genaue Angaben die Formulare (JSON-Text aus dem Formular-Editor) hochladen.');

        const bloecke = [
            ...DSV.kopf('Prüfliste Datenschutz', 'Online-Anmeldung mit ondisos – offene Punkte vor Inbetriebnahme', a),
            { t: 'ul', items: punkte },
        ];
        if (analyse && analyse.warnungen.length) {
            bloecke.push({ t: 'h2', text: 'Hinweise zu den Formularen' });
            bloecke.push({ t: 'ul', items: analyse.warnungen.map((w) => w.text) });
        }
        if (analyse && analyse.unzugeordnet.length) {
            bloecke.push({ t: 'h2', text: 'Nicht zugeordnete Felder' });
            bloecke.push({ t: 'p', text: 'Diese Felder konnte der Generator keiner Kategorie zuordnen. Prüfen Sie, ob sie im Verzeichnis (Nr. 3) fehlen:' });
            bloecke.push({ t: 'ul', items: analyse.unzugeordnet.map((f) => `${f.name}${f.titel ? ' („' + f.titel + '“)' : ''} – ${f.formular}`) });
        }
        return bloecke;
    }

    // ---------- Datenschutz-Folgenabschätzung ----------

    /** Höchste Schwere der erhobenen Daten nach den KM-Hinweisen (mindestens „begrenzt“: Anschrift und Kontakt). */
    function datenSchwere(analyse) {
        return Math.max(2, ...kategorien(analyse).map((k) => DSV.SCHWERE_NACH_KATEGORIE[k.id] || 1));
    }

    /**
     * Risiken der Online-Anmeldung. Je Risiko: Wahrscheinlichkeit ohne (w0) und mit (w1) den Maßnahmen,
     * abhängig von den Antworten. offen: Maßnahmen, die noch umzusetzen sind (dann gilt w1 erst danach).
     */
    function risiken(a, analyse) {
        const s = datenSchwere(analyse);
        const ja = (id) => a[id] === 'ja';
        const login = a.login !== 'nein';
        const zweiFaktorAlle = login && (a.zwei_faktor || 'alle') === 'alle';
        const avs = auftragsverarbeiter(a);
        const warnungen = analyse ? analyse.warnungen : [];
        const vwv14 = warnungen.filter((w) => w.art === 'vwv-1.4');
        const r = [];

        r.push({
            ereignis: 'Angriff aus dem Internet auf die Anmeldeseite oder die Schnittstelle zum Anmeldeserver; Abfluss von Anmeldedaten',
            schaden: 'Offenlegung der Angaben von Bewerberinnen, Bewerbern und Familien; Identitätsmissbrauch, Diskriminierung',
            schwere: s, w0: 3,
            massnahmen: [
                'Webserver speichert keine Anmeldungen, sondern reicht sie sofort weiter',
                'Schnittstelle nur mit schulspezifischer Signatur (HMAC, Zeitstempel, Einmalwert) nutzbar',
                ja('netzsegment') ? 'Anmeldeserver in eigenem Netzsegment, nur vom Webserver erreichbar' : 'Netzfreigaben für die Schnittstelle',
                'Rate-Limit, CSRF-Schutz, Content-Security-Policy; regelmäßige Updates',
            ],
            offen: ja('netzsegment') ? [] : ['Anmeldeserver in ein eigenes Netzsegment (Verwaltungs-DMZ) stellen'],
            w1: ja('netzsegment') ? 2 : 3,
        });
        r.push({
            ereignis: 'Unbefugter Zugriff auf die Verwaltungsoberfläche (erratenes oder abgegriffenes Passwort, fremde Person im Verwaltungsnetz)',
            schaden: 'Einsicht in alle Anmeldungen und Uploads, Veränderung oder Löschung',
            schwere: s, w0: 3,
            massnahmen: [
                login ? 'Persönliche Konten, Passwörter nur als Hash' : 'Zugang nur aus dem Verwaltungsnetz',
                zweiFaktorAlle ? 'Zwei-Faktor-Anmeldung für alle Konten' : (login && a.zwei_faktor === 'admin' ? 'Zwei-Faktor-Anmeldung für Administratoren' : ''),
                login ? 'Sperre nach Fehlversuchen, Sitzungsende nach 60 Minuten' : '',
                'Netzfreigaben für die Oberfläche; Zugriffsprotokoll',
            ].filter(Boolean),
            offen: [
                !login ? 'Login in ondisos einschalten' : '',
                login && !zweiFaktorAlle ? 'Zwei-Faktor-Anmeldung für alle Konten' : '',
            ].filter(Boolean),
            w1: !login ? 3 : (zweiFaktorAlle ? 1 : 2),
        });
        r.push({
            ereignis: 'Offenlegung über die Benachrichtigungs-E-Mail (unverschlüsselter Mailweg, falsche Empfängeradresse, Postfach mit vielen Zugriffsberechtigten)',
            schaden: 'Formularangaben gelangen an Unbefugte',
            schwere: s, w0: 3,
            massnahmen: [
                ja('mail_tls') ? 'Transportverschlüsselung (TLS) bis zum Postfach' : '',
                'Empfänger nur ein Funktionspostfach der Schule; Uploads und Unterschrift nicht in der E-Mail',
                'Bewerberinnen und Bewerber erhalten keine E-Mail mit ihren Daten (PDF-Download statt Mail)',
                'Mails werden gelöscht, sobald die Anmeldung archiviert ist',
            ].filter(Boolean),
            offen: ja('mail_tls') ? [] : ['Transportverschlüsselung des Mailwegs vom Webserver bis zum Postfach sicherstellen'],
            w1: ja('mail_tls') ? 2 : 3,
        });
        r.push({
            ereignis: avs.length ? 'Zugriff durch Beschäftigte von Betreibern oder Dienstleistern' : 'Zugriff durch Administratoren des Servers über ihre Aufgabe hinaus',
            schaden: 'Einsicht in Anmeldungen ohne dienstlichen Anlass',
            schwere: s, w0: 2,
            massnahmen: [
                avs.length ? `Auftragsverarbeitungsverträge mit Weisungsbindung (${DSV.aufzaehlung(avs.map((x) => x.name))})` : 'Administration nur durch benannte Personen der Schule',
                'Datenbank nicht von außen erreichbar; Zugriffe über die Oberfläche werden protokolliert',
            ],
            offen: [],
            w1: avs.length ? 2 : 1,
        });
        r.push({
            ereignis: 'Verlust oder Diebstahl von Festplatten oder Datensicherungen',
            schaden: 'Offenlegung aller gespeicherten Anmeldungen',
            schwere: s, w0: 2,
            massnahmen: [
                a.server_standort ? 'Server in gesichertem Raum (siehe TOM)' : 'Zutrittsschutz des Serverraums (siehe TOM)',
                ja('plattenverschluesselung') ? 'Festplattenverschlüsselung' : '',
                ja('backup_verschluesselt') ? 'Verschlüsselte Datensicherungen' : '',
                `Datensicherungen nur ${tage(a, 'backup_tage', 30)} Tage aufbewahrt`,
            ].filter(Boolean),
            offen: [
                ja('plattenverschluesselung') ? '' : 'Festplatten des Servers verschlüsseln',
                ja('backup_verschluesselt') ? '' : 'Datensicherungen verschlüsselt ablegen',
            ].filter(Boolean),
            w1: ja('plattenverschluesselung') && ja('backup_verschluesselt') ? 1 : 2,
        });
        r.push({
            ereignis: 'Daten werden länger gespeichert als nötig (Anmeldungen nicht archiviert, Papierkorb nicht geleert, Benachrichtigungs-Mails und Ausdrucke aufbewahrt)',
            schaden: 'Unzulässige Speicherung; größere Menge an Daten bei einem späteren Vorfall',
            schwere: s, w0: 3,
            massnahmen: [
                `ondisos löscht archivierte Anmeldungen nach ${tage(a, 'auto_expunge_tage', 90)} Tagen automatisch samt Uploads`,
                'Festgelegter Archivierungszeitpunkt (siehe Verzeichnis Nr. 6)',
                ja('loeschroutine') ? 'Fester Termin im Jahresplan: Anmeldungen archivieren, Papierkorb leeren, Mails löschen' : '',
            ].filter(Boolean),
            offen: ja('loeschroutine') ? [] : ['Löschroutine im Sekretariat zum Ende des Aufnahmeverfahrens: alle Anmeldungen archivieren, Papierkorb leeren, Mails löschen (Termin im Jahresplan)'],
            w1: 2,
        });
        r.push({
            ereignis: 'Ausfall oder Fehler während des Anmeldezeitraums; Anmeldungen gehen verloren',
            schaden: 'Nachteile im Aufnahmeverfahren (Frist versäumt)',
            schwere: 2, w0: 2,
            massnahmen: [
                'Ist der Anmeldeserver nicht erreichbar, erhält die Person eine Fehlermeldung statt einer scheinbaren Bestätigung',
                `Datensicherung ${a.backup_rhythmus || 'regelmäßig'}`,
                a.papier_alternative !== 'nein' ? 'Anmeldung auf Papier weiterhin möglich' : '',
            ].filter(Boolean),
            offen: [],
            w1: 1,
        });
        if (hatKategorie(analyse, 'datei') || !analyse) {
            r.push({
                ereignis: 'Schadsoftware in hochgeladenen Dateien gelangt auf Verwaltungsrechner',
                schaden: 'Kompromittierung des Verwaltungsnetzes mit weiteren Schülerdaten',
                schwere: 3, w0: 3,
                massnahmen: [
                    'Nur zugelassene Dateiformate, Prüfung des tatsächlichen Dateityps',
                    ja('virenscan') || a.virenscan === undefined ? 'Virenscan (ClamAV) beim Hochladen' : '',
                    'Uploads nur über die angemeldete Oberfläche abrufbar',
                ].filter(Boolean),
                offen: a.virenscan === 'nein' ? ['Virenscan für Uploads einschalten'] : [],
                w1: a.virenscan === 'nein' ? 3 : 2,
            });
        }
        if (vwv14.length) {
            r.push({
                ereignis: `Erhebung von Angaben, die vor der Aufnahme nicht erhoben werden dürfen (${[...new Set(vwv14.map((w) => w.feld))].join(', ')}; VwV Nr. 1.4)`,
                schaden: 'Unrechtmäßige Verarbeitung besonderer Kategorien; Gefahr der Diskriminierung im Aufnahmeverfahren',
                schwere: 4, w0: 4,
                massnahmen: [],
                offen: ['Felder aus den Anmeldeformularen entfernen und erst mit dem Aufnahmebogen nach der Zusage erheben'],
                w1: 1,
            });
        }
        if (warnungen.some((w) => w.art === 'art22')) {
            r.push({
                ereignis: 'Die berechnete Rangfolge oder Note ersetzt faktisch die Einzelfallentscheidung',
                schaden: 'Ablehnung ohne Prüfung des Einzelfalls (Art. 22 DSGVO)',
                schwere: 3, w0: 3,
                massnahmen: ['Rangfolge dient nur der Vorsortierung; Hinweis im Datenschutzhinweis'],
                offen: ['Ablauf festlegen: Aufnahmeentscheidung trifft eine Person nach Prüfung jeder Anmeldung'],
                w1: 1,
            });
        }
        if (a.nominatim === 'ja') {
            r.push({
                ereignis: 'Übermittlung von Anschriften an OpenStreetMap (Vereinigtes Königreich) beim Excel-Export',
                schaden: 'Anschrift bei einem Dritten außerhalb der EU',
                schwere: 2, w0: 3,
                massnahmen: ['Nur Straße, Hausnummer, PLZ und Ort, ohne Namen', 'Angemessenheitsbeschluss der EU-Kommission für das Vereinigte Königreich'],
                offen: [],
                w1: 2,
            });
        }
        r.push({
            ereignis: 'Betroffene wissen nicht, was mit ihren Daten geschieht',
            schaden: 'Rechte können nicht wahrgenommen werden',
            schwere: 2, w0: 2,
            massnahmen: ['Datenschutzhinweis nach Art. 13 vor dem Absenden, Bestätigung im Formular', 'Pflicht- und freiwillige Angaben gekennzeichnet'],
            offen: warnungen.some((w) => w.art === 'hinweis-fehlt') ? ['Datenschutzhinweis in allen Formularen verlinken (Feld consent_DatenschutzOk)'] : [],
            w1: 1,
        });

        return r.map((x, i) => ({ ...x, nr: 'R' + (i + 1), r0: DSV.risiko(x.schwere, x.w0), r1: DSV.risiko(x.schwere, x.w1) }));
    }

    function dsfa(a, analyse) {
        const liste = risiken(a, analyse);
        const avs = auftragsverarbeiter(a);
        const kats = kategorien(analyse);
        const art9 = kats.filter((k) => k.art9 || k.nachAufnahme);
        const offen = liste.filter((x) => x.offen.length);
        const hochNachher = liste.filter((x) => x.r1 === 3);
        const hochOhneOffene = liste.filter((x) => x.r1 === 3 && !x.offen.length);
        const st = (n) => `${n} ${DSV.STUFEN[n]}`;

        const bloecke = [
            ...DSV.kopf('Datenschutz-Folgenabschätzung', 'Online-Anmeldung mit ondisos – nach Art. 35 DSGVO und VwV Nr. 1.9, gegliedert nach der Handreichung des Kultusministeriums', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Bewertung ist ein begründeter Vorschlag aus Ihren Angaben; das DSFA-Team prüft und ändert sie. Die Folgenabschätzung verantwortet die Schule, nicht die/der Datenschutzbeauftragte.' },

            { t: 'h2', text: '1. Erforderlichkeit (Schwellwertanalyse)' },
            { t: 'p', text: 'Eine Datenschutz-Folgenabschätzung ist durchzuführen, weil' },
            { t: 'ul', items: [
                'die Schule personenbezogene Daten Minderjähriger automatisiert verarbeitet (VwV Nr. 1.9),',
                'die Anmeldung über das Internet angenommen wird und die Daten über die Aufnahme in die Schule entscheiden,',
                art9.length ? `das Formular Angaben enthält, die die KM-Hinweise der höchsten Schwere zuordnen (${DSV.aufzaehlung(art9.map((k) => k.name))}),` : '',
                liste.some((x) => /Rangfolge/.test(x.ereignis)) ? 'das Formular aus den Angaben eine Rangfolge berechnet (systematische Bewertung persönlicher Aspekte),' : '',
                'die Verarbeitung neben der Schule weitere Systeme und ggf. Dienstleister einbezieht.',
            ].filter(Boolean) },

            { t: 'h2', text: '2. DSFA-Team und Beteiligte' },
            { t: 'table', head: ['Rolle', 'Person / Stelle'], widths: [4, 6], rows: [
                ['Verantwortlich (Schulleitung)', a.schulleitung || L('Name')],
                ['Datenschutzbeauftragte/r (berät, Art. 35 Abs. 2 DSGVO)', a.dsb_name || L('Name')],
                ['Fachprozess Aufnahme (Sekretariat, Abteilungsleitungen)', L('Namen')],
                ['Technik (Netzwerkbetreuung, Betreiber des Servers)', L('Namen')],
                ...avs.map((x) => [`Auftragsverarbeiter (${DSV.aufzaehlung(x.aufgaben.slice(0, 1))})`, x.name]),
                ['Personalrat (das Zugriffsprotokoll erfasst Beschäftigtendaten)', L('beteiligt am …')],
                ['Standpunkt der Betroffenen (Art. 35 Abs. 9 DSGVO), z. B. Elternbeirat, Schülermitverantwortung', L('angehört am … / nicht angehört, weil …')],
            ] },

            { t: 'h2', text: '3. Systematische Beschreibung der Verarbeitung' },
            { t: 'p', text: '**Zweck:** Entgegennahme und Bearbeitung von Anmeldungen für die Bildungsgänge der Schule, Vorbereitung der Aufnahmeentscheidung, Übernahme der Daten Aufgenommener in ASV-BW.' },
            { t: 'p', text: `**Rechtsgrundlage:** ${DSV.RECHTSGRUNDLAGE_SCHULE}.` },
            { t: 'p', text: `**Betroffene:** ${betroffene(analyse)}.` },
            { t: 'p', text: '**Daten** (Schwere nach KM-Hinweisen):' },
            { t: 'table', head: ['Datenkategorie', 'Schwere'], widths: [7, 3],
                rows: kats.map((k) => [k.name, st(DSV.SCHWERE_NACH_KATEGORIE[k.id] || 1)]) },
            { t: 'p', text: '**Ablauf:**' },
            { t: 'ul', items: [
                `Die Person füllt das Formular auf der Homepage aus (${a.frontend_art === 'wordpress' ? 'WordPress-Plugin' : 'ondisos-Frontend'}); Übertragung per HTTPS.`,
                'Der Webserver prüft die Eingaben und leitet sie signiert an den Anmeldeserver weiter; er speichert sie nicht.',
                `Der Anmeldeserver (${a.backend_betreiber === 'schule' ? 'betrieben von der Schule' : 'betrieben von ' + (avs.find((x) => /ondisos-Servers/.test(x.aufgaben.join())) || { name: L('Betreiber') }).name}) speichert Anmeldung und Uploads in der Datenbank.`,
                'Das Sekretariat erhält eine Benachrichtigungs-E-Mail; die Person erhält eine Bestätigung als PDF-Download.',
                'Berechtigte Personen sichten die Anmeldungen in der Verwaltungsoberfläche, setzen den Status und exportieren Aufgenommene per Excel nach ASV-BW.',
                `Nach Abschluss wird archiviert; ondisos löscht archivierte Anmeldungen nach ${tage(a, 'auto_expunge_tage', 90)} Tagen.`,
            ] },
            { t: 'p', text: 'Empfänger, Löschfristen und Maßnahmen im Einzelnen: Verzeichnis von Verarbeitungstätigkeiten und Dokument „Technische und organisatorische Maßnahmen“.' },

            { t: 'h2', text: '4. Notwendigkeit und Verhältnismäßigkeit' },
            { t: 'ul', items: [
                '**Erforderlichkeit:** Die Schule muss Anmeldungen entgegennehmen und über die Aufnahme entscheiden (§ 1 SchG). Die Online-Anmeldung ersetzt den Papierbogen und vermeidet Abschreibfehler; ' + (a.papier_alternative !== 'nein' ? 'die Anmeldung auf Papier bleibt möglich, niemand ist auf das Online-Verfahren angewiesen.' : 'eine Papier-Alternative gibt es nicht; das ist zu begründen.'),
                '**Datenminimierung:** ' + (liste.some((x) => /VwV Nr\. 1\.4/.test(x.ereignis))
                    ? 'Noch nicht erfüllt: Das Formular erhebt Angaben, die erst nach der Aufnahme zulässig sind (siehe R' + (liste.findIndex((x) => /VwV Nr\. 1\.4/.test(x.ereignis)) + 1) + ').'
                    : analyse
                        ? 'Das Formular enthält nur Angaben, die für die Aufnahmeentscheidung gebraucht werden; Religion und Verkehrssprache werden erst nach der Aufnahme erhoben.'
                        : `Religion und Verkehrssprache dürfen erst nach der Aufnahme erhoben werden (VwV Nr. 1.4). ${L('Formulare daraufhin prüfen oder im Generator hochladen')}`),
                '**Zweckbindung:** Verwendung nur für das Aufnahmeverfahren und die Schulverwaltung; keine Auswertung für andere Zwecke, kein Tracking.',
                `**Speicherbegrenzung:** Automatische Löschung archivierter Anmeldungen nach ${tage(a, 'auto_expunge_tage', 90)} Tagen, Datensicherungen ${tage(a, 'backup_tage', 30)} Tage.`,
                '**Transparenz und Betroffenenrechte:** Datenschutzhinweis nach Art. 13 vor dem Absenden; Auskunft, Berichtigung und Löschung über das Sekretariat.',
                avs.length ? `**Auftragsverarbeitung:** Verträge nach Art. 28 DSGVO mit ${DSV.aufzaehlung(avs.map((x) => x.name))}; Verarbeitung nur in der EU.` : '**Auftragsverarbeitung:** keine, die Schule betreibt alle Komponenten selbst.',
            ] },

            { t: 'h2', text: '5. Risikoquellen' },
            { t: 'ul', items: [
                'Angreifer aus dem Internet (die Anmeldeseite ist öffentlich erreichbar)',
                'Unbefugte Personen in der Schule oder im Verwaltungsnetz',
                avs.length ? 'Beschäftigte von Betreibern und Dienstleistern' : 'Administratoren des Servers',
                'Fehlbedienung (falscher Empfänger, unterlassene Löschung)',
                'Technische Störungen und Schadsoftware',
            ] },

            { t: 'h2', text: '6. Risikobeurteilung' },
            { t: 'p', text: 'Schwere und Eintrittswahrscheinlichkeit in den Stufen 1 (vernachlässigbar) bis 4 (maximal); Risikobereich nach der Matrix im Anhang. „Vorher“ ohne, „nachher“ mit den Maßnahmen aus Abschnitt 7.' },
            { t: 'table', head: ['Nr.', 'Ereignis und möglicher Schaden', 'Schwere', 'Wahrsch. vorher', 'Risiko vorher', 'Wahrsch. nachher', 'Restrisiko'],
                widths: [0.7, 5.3, 1.3, 1.3, 1.3, 1.3, 1.3],
                rows: liste.map((x) => [x.nr, `**${x.ereignis}**\n${x.schaden}`, String(x.schwere), String(x.w0), DSV.RISIKO_NAME[x.r0], String(x.w1) + (x.offen.length ? ' *' : ''), DSV.RISIKO_NAME[x.r1] + (x.offen.length ? ' *' : '')]) },
            ...(offen.length ? [{ t: 'small', text: '* gilt erst, wenn die offenen Maßnahmen aus Abschnitt 7 umgesetzt sind.' }] : []),

            { t: 'h2', text: '7. Abhilfemaßnahmen' },
            { t: 'table', head: ['Nr.', 'Umgesetzt', 'Noch umzusetzen (verantwortlich, bis)'], widths: [0.7, 5, 4.3],
                rows: liste.map((x) => [x.nr, x.massnahmen.length ? x.massnahmen.map((m) => '• ' + m).join('\n') : '–',
                    x.offen.length ? x.offen.map((m) => `• ${m} (${L('wer, bis wann')})`).join('\n') : '–']) },

            { t: 'h2', text: '8. Restrisiken und Ergebnis' },
        ];

        if (hochOhneOffene.length) {
            bloecke.push({ t: 'p', text: `**Ergebnis:** Auch mit den Maßnahmen bleibt ein hohes Risiko (${hochOhneOffene.map((x) => x.nr).join(', ')}). Vor Beginn der Verarbeitung ist der Landesbeauftragte für den Datenschutz zu konsultieren (Art. 36 DSGVO).` });
        } else if (hochNachher.length || offen.length) {
            bloecke.push({ t: 'p', text: `**Ergebnis:** Mit den umgesetzten und den noch offenen Maßnahmen verbleibt kein hohes Risiko. Die Online-Anmeldung darf erst in Betrieb gehen, wenn die offenen Maßnahmen umgesetzt sind${hochNachher.length ? ` – insbesondere ${hochNachher.map((x) => x.nr).join(', ')}, sonst bleibt ein hohes Risiko und die Aufsichtsbehörde ist zu konsultieren (Art. 36 DSGVO)` : ''}.` });
        } else {
            bloecke.push({ t: 'p', text: '**Ergebnis:** Mit den umgesetzten Maßnahmen verbleibt kein hohes Risiko. Eine Konsultation der Aufsichtsbehörde nach Art. 36 DSGVO ist nicht erforderlich.' });
        }
        bloecke.push(
            { t: 'p', text: `Verbleibende Risiken: ${liste.filter((x) => x.r1 === 2).map((x) => x.nr).join(', ') || 'keine'} im Bereich „Risiko“, ${liste.filter((x) => x.r1 === 1).map((x) => x.nr).join(', ') || 'keine'} gering. Die Schule trägt diese Restrisiken.` },
            { t: 'p', text: `**Stellungnahme der/des Datenschutzbeauftragten:** ${L('Stellungnahme, Datum')}` },
            { t: 'p', text: `**Entscheidung der Schulleitung:** ${L('Die Verarbeitung wird wie beschrieben durchgeführt / nach Umsetzung der Maßnahmen durchgeführt / nicht durchgeführt')}` },
            { t: 'p', text: '\n\n______________________________          ______________________________\nOrt, Datum                                              Schulleitung' },
            { t: 'p', text: '**Überprüfung:** vor jedem Anmeldezeitraum sowie bei wesentlichen Änderungen (neue Formularfelder, neuer Betreiber, größere Updates).' },
            { t: 'h2', text: 'Anhang: Methode der Risikobewertung' },
            ...DSV.risikoMethodeBloecke(),
        );
        return bloecke;
    }

    DSV.registriere({
        id: 'ondisos',
        name: 'ondisos – Online-Schulanmeldung',
        formulare: true,
        fragen,
        auftragsverarbeiter,
        risiken,
        dokumente: (a, analyse) => [
            { id: 'vvt', titel: 'Verzeichnis von Verarbeitungstätigkeiten', datei: 'ondisos-VVT', bloecke: vvt(a, analyse) },
            { id: 'art13', titel: 'Datenschutzhinweise zur Online-Anmeldung', datei: 'ondisos-Datenschutzhinweise', bloecke: hinweisArt13(a, analyse) },
            { id: 'homepage', titel: 'Baustein Homepage-Datenschutzerklärung', datei: 'ondisos-Homepage-Baustein', bloecke: homepageBaustein(a, analyse) },
            { id: 'tom', titel: 'Technische und organisatorische Maßnahmen', datei: 'ondisos-TOM', bloecke: tomDokument(a, analyse) },
            { id: 'dsfa', titel: 'Folgenabschätzung', datei: 'ondisos-DSFA', bloecke: dsfa(a, analyse) },
            { id: 'avv', titel: 'Auftragsverarbeitung', datei: 'ondisos-Auftragsverarbeitung', bloecke: avvDokument(a, analyse) },
            { id: 'pruefliste', titel: 'Prüfliste', datei: 'ondisos-Pruefliste', bloecke: pruefliste(a, analyse) },
        ],
    });
})(typeof window !== 'undefined' ? window : globalThis);
