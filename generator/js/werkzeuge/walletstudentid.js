// WalletStudentID mit Student-ID-portal: digitaler Schülerausweis in Apple und Google Wallet.
// Fakten: ../../tools/walletstudentid/fakten.md (WalletStudentID v2.0 und a9b234f, Student-ID-portal 1.0.0 und 1.1.0)
(function (root) {
    'use strict';

    const DSV = root.DSV;
    const W = DSV.wert;
    const L = DSV.LUECKE;
    const tage = DSV.tage;

    const JA = [{ wert: 'ja', text: 'Ja' }, { wert: 'nein', text: 'Nein' }];
    const JA_UNBEKANNT = [...JA, { wert: 'unbekannt', text: 'Weiß nicht' }];
    const STAND_ALT = { portal: 'Student-ID-portal 1.0.0', wallet: 'WalletStudentID v2.0' };
    const STAND_NEU = { portal: 'Student-ID-portal 1.1.0', wallet: 'WalletStudentID ab Dezember 2026 (a9b234f)' };
    const VERFAHREN = 'Digitaler Schülerausweis (WalletStudentID)';

    const fragen = [
        {
            gruppe: 'Betrieb des digitalen Schülerausweises',
            fragen: [
                { id: 'dienst', frage: 'Über welchen Dienst werden die Ausweise erzeugt?', typ: 'auswahl', standard: 'walletstudentid',
                    optionen: [
                        { wert: 'walletstudentid', text: 'WalletStudentID' },
                        { wert: 'kortpress', text: 'Kortpress (Student-ID-Kortpress, abgelöst)' },
                    ] },
                { id: 'wallet_betreiber', frage: 'Wer betreibt den WalletStudentID-Server?', typ: 'auswahl', pflicht: true,
                    wenn: (a) => a.dienst !== 'kortpress',
                    hilfe: 'Der Server erzeugt die Ausweise und speichert Name und Geburtsdatum der registrierten Schülerinnen und Schüler. Nutzt Ihre Schule die Instanz einer anderen Schule (z. B. verwaltung-wallet.hhs.karlsruhe.de), ist diese Ihr Auftragsverarbeiter.',
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'andere_schule', text: 'Eine andere Schule (gemeinsame Instanz)' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein privater IT-Dienstleister' },
                    ] },
                { id: 'wallet_name', frage: 'Name des Betreibers', typ: 'text',
                    wenn: (a) => a.dienst !== 'kortpress' && ['andere_schule', 'dienstleister'].includes(a.wallet_betreiber) },
                { id: 'wallet_anschrift', frage: 'Anschrift des Betreibers', typ: 'textarea',
                    wenn: (a) => a.dienst !== 'kortpress' && ['andere_schule', 'dienstleister'].includes(a.wallet_betreiber) },
                { id: 'kortpress_anbieter', frage: 'Name und Anschrift des Kortpress-Anbieters', typ: 'textarea', wenn: (a) => a.dienst === 'kortpress' },
                { id: 'google_nutzen', frage: 'Wird der Ausweis für Google Wallet angeboten?', typ: 'auswahl', optionen: JA, standard: 'ja',
                    hilfe: 'Für Google Wallet speichert Google den Ausweis (Name, Geburtsdatum, Gültigkeit) auf seinen Servern. Apple Wallet erhält den Ausweis direkt vom Server der Schule.' },
                { id: 'portal_version', frage: 'Welche Version des Student-ID-portals ist installiert?', typ: 'auswahl', standard: 'neu',
                    optionen: [
                        { wert: 'neu', text: '1.1.0 oder neuer (Prüfseite ohne Geburtsdatum, Austrittsdatum wird geprüft)' },
                        { wert: 'alt', text: '1.0.x (Prüfseite zeigt das Geburtsdatum)' },
                    ],
                    hilfe: 'Ab 1.1.0 zeigt die Prüfseite kein Geburtsdatum mehr und begrenzt Fehlversuche bei der Registrierung; Ausgetretene gelten ab dem Austrittsdatum als ungültig; Webserver und interner Server teilen einen Schlüssel (PORTAL_KEY); die Admin-Seite ist ohne ADMIN_CIDR nur lokal erreichbar. Die Version steht im WordPress-Plugin unter Plugins.' },
                { id: 'wallet_version', frage: 'Welche Version von WalletStudentID läuft auf dem Wallet-Server?', typ: 'auswahl', standard: 'neu',
                    wenn: (a) => a.dienst !== 'kortpress',
                    optionen: [
                        { wert: 'neu', text: 'Neuer als v2.0 (ab Dezember 2026)' },
                        { wert: 'alt', text: 'v2.0 oder älter' },
                    ],
                    hilfe: 'Neuere Versionen überschreiben beim Sperren Name, Angaben und QR-Code bei Google, schreiben keine Download-Token ins Protokoll, veröffentlichen den Datenbank-Port nicht, verlangen ein eigenes Datenbank-Passwort und laden keine Google Fonts.' },
                { id: 'lehrer_ausweis', frage: 'Gibt es auch Ausweise für Lehrkräfte (LID)?', typ: 'auswahl', optionen: JA, standard: 'nein' },
                { id: 'frontend_art', frage: 'Wie sind Registrierungs- und Prüfseite in die Homepage eingebunden?', typ: 'auswahl', standard: 'wordpress',
                    optionen: [{ wert: 'wordpress', text: 'WordPress-Plugin' }, { wert: 'standalone', text: 'Eigenständig (external)' }] },
                { id: 'website_betreiber', frage: 'Wer betreibt den Webserver der Homepage?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein Webhoster oder Dienstleister' },
                    ] },
                { id: 'hoster_name', frage: 'Name des Webhosters', typ: 'text', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_anschrift', frage: 'Anschrift des Webhosters', typ: 'textarea', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'backend_betreiber', frage: 'Wer betreibt den internen Server mit der Schülerliste (internal)?', typ: 'auswahl', standard: 'schule',
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein privater IT-Dienstleister' },
                    ] },
                { id: 'backend_name', frage: 'Name des Dienstleisters', typ: 'text', wenn: (a) => a.backend_betreiber === 'dienstleister' },
                { id: 'backend_anschrift', frage: 'Anschrift des Dienstleisters', typ: 'textarea', wenn: (a) => a.backend_betreiber === 'dienstleister' },
                { id: 'server_standort', frage: 'Wo stehen interner Server und WalletStudentID-Server, und wie sind die Räume gesichert?', typ: 'textarea' },
                { id: 'fernwartung', frage: 'Hat ein externer Dienstleister Fernwartungszugang?', typ: 'auswahl', optionen: JA, standard: 'nein' },
                { id: 'fernwartung_name', frage: 'Name und Anschrift des Wartungsdienstleisters', typ: 'textarea', wenn: (a) => a.fernwartung === 'ja' },
                { id: 'subunternehmer', frage: 'Bekannte Subunternehmer der Auftragsverarbeiter', typ: 'textarea' },
            ],
        },
        {
            gruppe: 'Einwilligung und Ausgabe',
            fragen: [
                { id: 'einwilligung', frage: 'Wie willigen Schülerinnen und Schüler ein?', typ: 'auswahl', standard: 'klick',
                    hilfe: 'Der digitale Ausweis ist freiwillig; Rechtsgrundlage ist die Einwilligung. Die Schule muss die Einwilligungserklärung aufbewahren (VwV Nr. 1.1.2). Der Hinweis im Portal („mit dem Klicken … zustimmen“) wird nicht gespeichert.',
                    optionen: [
                        { wert: 'schriftlich', text: 'Schriftliche oder elektronische Erklärung, die die Schule aufbewahrt' },
                        { wert: 'klick', text: 'Nur durch Klick im Portal' },
                    ] },
                { id: 'unter16', frage: 'Wie gehen Sie mit Schülerinnen und Schülern unter 16 Jahren um?', typ: 'auswahl', standard: 'offen',
                    hilfe: 'Ab 16 ist in der Regel von der Einsichtsfähigkeit auszugehen; sonst willigen die Erziehungsberechtigten ein (VwV Nr. 2.1.2).',
                    optionen: [
                        { wert: 'eltern', text: 'Erziehungsberechtigte willigen ein' },
                        { wert: 'ab16', text: 'Ausweis erst ab 16 Jahren' },
                        { wert: 'offen', text: 'Noch nicht geregelt' },
                    ] },
                { id: 'geburtsdatum_abfrage', frage: 'Fragt die Registrierung das Geburtsdatum ab (require_birthday)?', typ: 'auswahl', optionen: JA, standard: 'ja',
                    hilfe: 'Ohne Abfrage genügt der Link aus dem Serienbrief. Dieselbe ID steht aber im QR-Code jedes Ausweises.' },
                { id: 'export_reduziert', frage: 'Enthält der ASV-Export nur die nötigen Spalten?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Nötig sind ID, Login, Name, Vorname, Klasse, Geburtsdatum, Austrittsdatum. Die mitgelieferte Exportvorlage enthält zusätzlich Anschrift, Geburtsort und private E-Mail.' },
                { id: 'export_rhythmus', frage: 'Wie oft wird die Schülerliste aus ASV-BW neu exportiert?', typ: 'text', standard: 'monatlich' },
                { id: 'austritt_verfahren', frage: 'Werden Ausweise ausgetretener Schülerinnen und Schüler regelmäßig gesperrt?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Ab Portal 1.1.0: Nach jedem Export auf der Admin-Seite „Ausweise Ausgetretener sperren“ ausführen; die Prüfseite zeigt ab dem Austrittsdatum ohnehin „ungültig“. Version 1.0 prüft das Austrittsdatum nicht; wer aus der Liste entfernt ist, lässt sich dort nicht mehr sperren.' },
            ],
        },
        {
            gruppe: 'Sicherheit und Aufbewahrung',
            fragen: [
                { id: 'netzsegment', frage: 'Ist der interne Server nur vom Webserver aus erreichbar (Firewall, HTTPS)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Portal 1.0 kennt keine Anmeldung zwischen Homepage und internem Server; geschützt ist er dann nur durch das Netz.' },
                { id: 'portal_key', frage: 'Ist der gemeinsame Schlüssel PORTAL_KEY auf beiden Servern gesetzt?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    wenn: (a) => a.portal_version !== 'alt',
                    hilfe: 'Ohne Schlüssel beantwortet der interne Server jede Anfrage, die ihn erreicht. Eintragen in internal/config.php und im Frontend (config.php bzw. Einstellungen des WordPress-Plugins).' },
                { id: 'admin_ip', frage: 'Ist die Admin-Seite des internen Servers auf bestimmte IP-Adressen beschränkt (ADMIN_CIDR)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Die Admin-Seite hat keinen Login. In Portal 1.0 ist sie ohne ADMIN_CIDR für jeden im Netz erreichbar, ab 1.1.0 nur vom Server selbst (127.0.0.1).' },
                { id: 'wallet_haertung', frage: 'Ist der WalletStudentID-Server gehärtet (Datenbank-Port nicht veröffentlicht, eigenes Datenbank-Passwort, /admin und /docs nur intern)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    wenn: (a) => a.dienst !== 'kortpress',
                    hilfe: 'Die docker-compose.yml von v2.0 veröffentlicht Port 5432 mit Benutzer „user“ und Passwort „password“; neuere Versionen nicht. /admin und /docs sind in allen Versionen erreichbar, wenn der Reverse-Proxy sie nicht sperrt.' },
                { id: 'plattenverschluesselung', frage: 'Sind die Festplatten der Server verschlüsselt?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_verschluesselt', frage: 'Werden Datensicherungen verschlüsselt gespeichert?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_tage', frage: 'Wie viele Tage werden Datensicherungen aufbewahrt?', typ: 'zahl', standard: '30' },
                { id: 'purge_tage', frage: 'Nach wie vielen Tagen werden gesperrte oder abgelaufene Ausweise endgültig gelöscht?', typ: 'zahl', standard: '90',
                    wenn: (a) => a.dienst !== 'kortpress', hilfe: 'Einstellung PASS_PURGE_DAYS des WalletStudentID-Servers (Standard 90).' },
                { id: 'log_tage', frage: 'Wie viele Tage werden Server- und Anwendungsprotokolle aufbewahrt?', typ: 'zahl',
                    hilfe: 'Weder Portal noch WalletStudentID rotieren ihre Protokolle selbst.' },
                { id: 'portal_logging', frage: 'Ist im eigenständigen Portal das Protokoll eingeschaltet (logging=true)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'nein',
                    wenn: (a) => a.frontend_art === 'standalone',
                    hilfe: 'Die Datei extdeploy.log liegt im Webroot. In Portal 1.0 ist sie öffentlich abrufbar; ab 1.1.0 sperrt die mitgelieferte .htaccess *.log (nur unter Apache wirksam).' },
            ],
        },
    ];

    // ---------- Ableitungen ----------

    const ja = (a, id) => a[id] === 'ja';
    const kortpress = (a) => a.dienst === 'kortpress';
    const google = (a) => !kortpress(a) && a.google_nutzen !== 'nein';
    const lehrer = (a) => ja(a, 'lehrer_ausweis');
    /** Student-ID-portal 1.0: Prüfseite mit Geburtsdatum, kein Austritts-Check, keine Anmeldung internal↔external. */
    const portalAlt = (a) => a.portal_version === 'alt';
    /** WalletStudentID v2.0: Google nur INACTIVE, Port 5432 mit Standardpasswort, Token im Log, Google Fonts. */
    const walletAlt = (a) => !kortpress(a) && a.wallet_version === 'alt';
    const pruefseite = (a) => portalAlt(a) ? 'Ausweisnummer, Geburtsdatum, Initialen' : 'Ausweisnummer, Initialen';
    const stand = (a) => [portalAlt(a) ? STAND_ALT.portal : STAND_NEU.portal,
        ...(kortpress(a) ? [] : [walletAlt(a) ? STAND_ALT.wallet : STAND_NEU.wallet])].join(', ');
    const logOeffentlich = (a) => portalAlt(a) && a.frontend_art === 'standalone' && a.portal_logging === 'ja';

    function auftragsverarbeiter(a) {
        return DSV.standardAuftragsverarbeiter(a, {
            backend: 'Betrieb des internen Servers mit der Schülerliste (Student-ID-portal, internal)',
            backendUmfang: 'Schülerliste aus ASV-BW (Name, Klasse, Geburtsdatum, Austrittsdatum, ID)',
            web: `Betrieb des Webservers mit Registrierungs- und Prüfseite (${a.frontend_art === 'standalone' ? 'Student-ID-portal, external' : 'WordPress-Plugin'})`,
            webUmfang: 'Name und Geburtsdatum durchlaufen den Webserver bei Registrierung und Prüfung, werden dort aber nicht gespeichert; Zugriffsprotokolle mit IP-Adressen',
            wartung: 'Fernwartung der Server des digitalen Schülerausweises',
        }, (s) => {
            const aufgabe = 'Betrieb des WalletStudentID-Servers (Erzeugen, Aktualisieren und Sperren der Wallet-Ausweise, Datenbank, Datensicherung)';
            const umfang = 'Name, Geburtsdatum, Gültigkeit und ID der registrierten Personen bis zur endgültigen Löschung';
            if (kortpress(a)) {
                s.hinzu('kortpress', W(a, 'kortpress_anbieter', 'Kortpress-Anbieter (Firma, Sitz)'), '', 'km-adv',
                    'Erzeugen der Wallet- und PDF-Ausweise in der Kortpress-Cloud', 'Login, Name, Geburtsdatum, Gültigkeit und ID der registrierten Personen');
            } else if (a.wallet_betreiber === 'schultraeger') {
                s.traeger(aufgabe, umfang);
            } else if (a.wallet_betreiber === 'andere_schule' || a.wallet_betreiber === 'dienstleister') {
                s.hinzu('wallet', W(a, 'wallet_name', 'Betreiber des WalletStudentID-Servers'), W(a, 'wallet_anschrift', 'Anschrift des Betreibers'), 'km-adv', aufgabe, umfang);
            }
        });
    }

    const betroffene = (a) => DSV.aufzaehlung([
        'Schülerinnen und Schüler, die einen digitalen Ausweis beantragen',
        'Schülerinnen und Schüler in der Schülerliste des internen Servers (alle, auch ohne Ausweis)',
        lehrer(a) ? 'Lehrkräfte, die einen digitalen Dienstausweis beantragen' : '',
    ]);

    function datenkategorien(a) {
        return [
            ['Ausweisdaten', 'Vor- und Nachname, Geburtsdatum, Name und Homepage der Schule, Gültigkeitszeitraum, Ausweisnummer (letzte vier Zeichen der ID)', 2],
            ['Kennung', 'ID aus ASV-BW (im QR-Code des Serienbriefs und des Ausweises), Login', 1],
            ['Schülerliste (interner Server)', 'ID, Login, Name, Vorname, Klasse, Geburtsdatum, Austrittsdatum'
                + (a.export_reduziert === 'ja' ? '' : '; bei unveränderter Exportvorlage zusätzlich Anschrift, Geburtsort, private E-Mail-Adresse'), 2],
            ...(lehrer(a) ? [['Lehrkräfte', 'Vor- und Nachname, Geburtsdatum, dienstliche E-Mail-Adresse, ID', 2]] : []),
            ['Nutzungsdaten', `Zeitpunkt der Ausstellung, des Downloads${google(a) ? ', der Speicherung und Entfernung in Google Wallet' : ''}; Status (aktiv, gesperrt, abgelaufen)`, 1],
            ...(kortpress(a) ? [] : [['Gerätedaten (Apple Wallet)', 'Gerätekennung und Push-Token je Ausweis; Diagnosemeldungen des Geräts mit IP-Adresse (30 Tage)', 1]]),
            ['Technische Daten', 'Zugriffsprotokolle der Webserver (IP-Adresse, Zeitpunkt, aufgerufene Adresse mit ID)', 1],
        ];
    }

    const RECHTSGRUNDLAGE = `${DSV.RECHTSGRUNDLAGE_EINWILLIGUNG}. Der digitale Ausweis ist freiwillig; der Schülerausweis in Papierform bleibt erhältlich`;

    function loeschfristen(a) {
        return [
            ['Schülerliste auf dem internen Server', `Wird bei jedem Export aus ASV-BW (${a.export_rhythmus || L('Rhythmus')}) ersetzt; Ausgetretene entfallen mit dem nächsten Export.`],
            ['Ausweis auf dem Wallet-Server', kortpress(a)
                ? `Bei Austritt oder Widerruf löschen; ${L('Löschfristen bei Kortpress erfragen')}`
                : `Bei Austritt oder Widerruf gesperrt; gesperrte und abgelaufene Ausweise werden nach ${tage(a, 'purge_tage', 90)} Tagen automatisch endgültig gelöscht.`],
            ...(google(a) ? [['Ausweis bei Google', walletAlt(a)
                ? `Wird bei Sperrung oder Ablauf auf „inaktiv“ bzw. „abgelaufen“ gesetzt, aber bei Google nicht gelöscht. ${L('Löschung bei Google klären')}`
                : `Google bietet kein Löschen an. Bei Sperrung überschreibt der Wallet-Server Name, Angaben und QR-Code („Ungültig“); abgelaufene Ausweise bleiben mit ihren Daten als „abgelaufen“ gespeichert, bis die Inhaberin oder der Inhaber sie entfernt. ${L('Mit der/dem DSB klären')}`]] : []),
            ['Ausweis im Wallet des Geräts', 'Die Inhaberin oder der Inhaber entfernt ihn selbst; gesperrte Ausweise werden auf Apple-Geräten als ungültig angezeigt.'],
            ...(kortpress(a) ? [] : [['Gerätedaten und Diagnosemeldungen', 'Gerätekennung mit dem Ausweis; Diagnosemeldungen nach 30 Tagen; Auftragswarteschlange nach 7 bis 14 Tagen.']]),
            ['Einwilligungserklärungen', a.einwilligung === 'schriftlich' ? `Solange der Ausweis besteht; danach ${L('Frist')}` : L('Einwilligungen werden nicht dokumentiert – Verfahren festlegen')],
            ['Protokolle', a.log_tage ? `${a.log_tage} Tage.` : L('Log-Rotation einrichten und Frist eintragen')],
            ['Datensicherungen', `${tage(a, 'backup_tage', 30)} Tage.`],
        ];
    }

    function empfaenger(a) {
        const z = [
            ['Innerhalb der Schule', 'Sekretariat bzw. Verwaltung (Export der Schülerliste, Admin-Seite des internen Servers)'],
            ['Personen, die den Ausweis prüfen', `Wer den QR-Code des Ausweises scannt, sieht auf der Prüfseite der Schulhomepage: gültig oder ungültig, ${pruefseite(a)}, Schule.`],
        ];
        for (const av of auftragsverarbeiter(a)) z.push([`Auftragsverarbeiter: ${av.name}`, DSV.aufzaehlung(av.aufgaben) + '.']);
        if (google(a)) z.push(['Google (Google Wallet)', `Bei Wahl von Google Wallet: Name, Geburtsdatum, Ausweisnummer, Gültigkeit, Schule und Prüf-Link werden bei Google gespeichert. ${L('Rolle von Google (Auftragsverarbeiter oder eigener Verantwortlicher) mit der/dem DSB klären')}`]);
        if (!kortpress(a)) z.push(['Apple (Apple Wallet)', 'Keine Übermittlung von Ausweisdaten an Apple: Der Ausweis wird vom Server direkt auf das Gerät geladen; für Aktualisierungen geht eine leere Benachrichtigung über den Apple-Push-Dienst an das Gerät.']);
        z.push(['Weitere Empfänger', 'Keine.']);
        return z;
    }

    // ---------- Dokumente ----------

    function vvt(a) {
        const avs = auftragsverarbeiter(a);
        const zeilen = [
            ['1', 'Verantwortlicher, Datenschutzbeauftragte/r',
                `${DSV.verantwortlicher(a)}\nvertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}\n\n**Datenschutzbeauftragte/r:** ${a.dsb_name ? a.dsb_name + ', ' : ''}${W(a, 'dsb_kontakt', 'Kontakt DSB')}`],
            ['', 'Bezeichnung der Verarbeitung', `Ausgabe und Prüfung digitaler Schülerausweise${lehrer(a) ? ' und Dienstausweise' : ''} für Apple und Google Wallet (${kortpress(a) ? 'Student-ID-Kortpress' : 'WalletStudentID mit Student-ID-portal'})`],
            ['2', 'Zweck der Verarbeitung', 'Freiwilliger digitaler Ausweis als Nachweis der Schulzugehörigkeit im Smartphone-Wallet; Prüfung der Gültigkeit über die Schulhomepage.\n\n'
                + `**Rechtsgrundlage:** ${RECHTSGRUNDLAGE}. Einwilligung ab 16 Jahren durch die Schülerin oder den Schüler, darunter durch die Erziehungsberechtigten (VwV Nr. 2.1.2). Die Schülerliste auf dem internen Server: ${DSV.RECHTSGRUNDLAGE_SCHULE}.`],
            ['3', 'Kategorien betroffener Personen und personenbezogener Daten',
                `**Betroffene:** ${betroffene(a)}.\n\n` + datenkategorien(a).map(([k, d]) => `**${k}:** ${d}`).join('\n\n')],
            ['4', 'Kategorien von Empfängern', empfaenger(a).map(([w, t]) => `**${w}:** ${t}`).join('\n\n')],
            ['5', 'Übermittlung in Drittländer', google(a)
                ? `Möglich bei Google Wallet (Google LLC, USA). ${L('Rechtsgrundlage der Übermittlung (z. B. EU-US Data Privacy Framework) mit der/dem DSB prüfen')}`
                : (kortpress(a) ? L('Serverstandort von Kortpress prüfen') : 'Keine.')],
            ['6', 'Löschfristen', loeschfristen(a).map(([w, f]) => `**${w}:** ${f}`).join('\n\n')],
            ['7', 'Technische und organisatorische Maßnahmen (Art. 32 DSGVO)', 'Ausführlich in der Anlage „Technische und organisatorische Maßnahmen“. Kurzfassung: Schülerliste nur auf einem internen Server, Webserver ohne Schülerdaten, Ausweis erst nach Einwilligung und Geburtsdatum-Prüfung, kurzlebige Download-Links, automatische Sperre bei Ablauf und Löschung.'],
            ['8.1', 'Rechtmäßigkeit, Treu und Glauben, Transparenz', 'Einwilligung nach Information mit den Datenschutzhinweisen zum digitalen Schülerausweis.' + (a.einwilligung === 'schriftlich' ? ' Die Erklärungen bewahrt die Schule auf.' : ' ' + L('Einwilligung nachweisbar dokumentieren (VwV Nr. 1.1.2)'))],
            ['8.2', 'Zweckbindung', 'Die Ausweisdaten dienen nur dem Nachweis der Schulzugehörigkeit.'],
            ['8.3', 'Datenminimierung', 'An den Wallet-Server gehen nur Name, Geburtsdatum, Gültigkeit und ID; keine Fotos, keine Klasse. '
                + (a.export_reduziert === 'ja' ? 'Der ASV-Export enthält nur die nötigen Spalten.' : L('ASV-Export auf die nötigen Spalten beschränken'))],
            ['8.4', 'Richtigkeit', 'Die Daten stammen aus ASV-BW; Änderungen werden über die Admin-Seite an den Ausweis übertragen.'],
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
            ...DSV.kopf('Datenschutzhinweise zum digitalen Schülerausweis', 'Informationen nach Art. 13 DSGVO für Schülerinnen und Schüler und ihre Erziehungsberechtigten', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Auf der Homepage veröffentlichen und im Registrierungsportal statt der fest eingetragenen Links verlinken; mit dem Serienbrief verteilen.' },
            { t: 'h2', text: '1. Verantwortlich' },
            { t: 'p', text: DSV.verantwortlicher(a) },
            { t: 'p', text: 'Die Schule wird durch die Schulleitung vertreten.' },
            { t: 'h2', text: '2. Datenschutzbeauftragte/r der Schule' },
            { t: 'p', text: W(a, 'dsb_kontakt', 'Kontakt DSB') },
            { t: 'h2', text: '3. Zweck und Rechtsgrundlage' },
            { t: 'p', text: `Mit dem digitalen Schülerausweis${lehrer(a) ? ' bzw. Dienstausweis' : ''} können Sie Ihre Zugehörigkeit zu unserer Schule mit dem Smartphone nachweisen (Apple Wallet${google(a) ? ' oder Google Wallet' : ''}). Der Ausweis ist **freiwillig**; den Schülerausweis in Papierform erhalten Sie weiterhin.` },
            { t: 'p', text: `Rechtsgrundlage ist Ihre Einwilligung (${DSV.RECHTSGRUNDLAGE_EINWILLIGUNG}). Ab 16 Jahren willigen Sie selbst ein, darunter Ihre Erziehungsberechtigten.` },
            { t: 'h2', text: '4. Welche Daten verarbeitet werden' },
            { t: 'p', text: 'Auf dem Ausweis stehen: Vor- und Nachname, Geburtsdatum, Name der Schule, Gültigkeit, Ausweisnummer und ein QR-Code zur Prüfung. Ein Foto enthält der Ausweis nicht.' },
            { t: 'p', text: 'Zur Prüfung Ihrer Berechtigung gleicht ein Server im Schulnetz Ihre Angaben mit der Schülerliste aus der Schulverwaltung ab. Erst wenn Sie den Ausweis abrufen, werden Ihre Ausweisdaten an den Ausweisserver übermittelt.' },
            { t: 'h2', text: '5. Wer die Daten erhält' },
            { t: 'ul', items: [
                ...avs.map((x) => `${x.name} (Auftragsverarbeiter): ${DSV.aufzaehlung(x.aufgaben)}.`),
                ...(google(a) ? ['**Google Wallet:** Wenn Sie Google Wallet wählen, speichert Google Ihren Ausweis mit Name, Geburtsdatum, Ausweisnummer und Gültigkeit auf seinen Servern, möglicherweise auch in den USA. Für Google Wallet gelten zusätzlich die Bedingungen und die Datenschutzerklärung von Google.'] : []),
                ...(kortpress(a) ? [] : ['**Apple Wallet:** Der Ausweis wird direkt vom Server der Schule auf Ihr Gerät geladen; Apple erhält dabei keine Ausweisdaten. Ob Ihr Gerät den Ausweis in iCloud sichert, bestimmen Ihre Geräteeinstellungen.']),
                `**Wer Ihren Ausweis prüft**, scannt den QR-Code und sieht auf unserer Homepage: gültig oder ungültig, ${pruefseite(a)} und Schule.`,
            ] },
            { t: 'h2', text: '6. Speicherdauer' },
            { t: 'p', text: kortpress(a)
                ? `Verlassen Sie die Schule oder widerrufen Sie die Einwilligung, wird Ihr Ausweis gelöscht. ${L('Löschfrist bei Kortpress')}`
                : `Verlassen Sie die Schule oder widerrufen Sie die Einwilligung, wird Ihr Ausweis gesperrt. Gesperrte und abgelaufene Ausweise löscht der Ausweisserver nach ${tage(a, 'purge_tage', 90)} Tagen endgültig.${google(a) ? (walletAlt(a) ? ' Bei Google bleibt der Ausweis als ungültig gespeichert, bis Sie ihn aus Google Wallet entfernen.' : ' Google bietet kein Löschen an: Bei einer Sperre überschreiben wir Ihre Angaben bei Google; ein abgelaufener Ausweis bleibt dort gespeichert, bis Sie ihn aus Google Wallet entfernen.') : ''}` },
            { t: 'p', text: 'Den Ausweis auf Ihrem Gerät entfernen Sie selbst in der Wallet-App.' },
            { t: 'h2', text: '7. Ihre Rechte' },
            ...DSV.rechteBloecke(a, true),
            { t: 'p', text: 'Widerrufen Sie die Einwilligung, sperrt die Schule Ihren Ausweis; Nachteile entstehen Ihnen dadurch nicht.' },
        ];
    }

    function einwilligung(a) {
        return [
            ...DSV.kopf('Einwilligung in den digitalen Schülerausweis', `${W(a, 'schule_name', 'Name der Schule')} – Vorlage zum Ausdrucken oder für das Registrierungsportal`, a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Schule bewahrt die unterschriebene Erklärung auf (VwV Nr. 1.1.2), die Unterzeichnenden erhalten eine Kopie. Unter 16 Jahren unterschreiben die Erziehungsberechtigten (VwV Nr. 2.1.2).' },
            { t: 'p', text: `Name der Schülerin / des Schülers: ${L('Name')}     Klasse: ${L('Klasse')}` },
            { t: 'p', text: `Ich willige ein, dass die Schule für mich einen digitalen Schülerausweis für Apple Wallet${google(a) ? ' oder Google Wallet' : ''} ausstellt. Dazu werden mein Vor- und Nachname, mein Geburtsdatum, der Name der Schule, die Gültigkeit und eine Ausweisnummer an den Ausweisserver${auftragsverarbeiter(a).length ? ' des Auftragsverarbeiters' : ' der Schule'} übermittelt und dort gespeichert, solange der Ausweis gilt.` },
            ...(google(a) ? [{ t: 'p', text: 'Wenn ich Google Wallet wähle, werden diese Daten auch bei Google gespeichert, möglicherweise in den USA.' }] : []),
            { t: 'p', text: `Wer meinen Ausweis prüft, sieht auf der Homepage der Schule ${portalAlt(a) ? 'mein Geburtsdatum, ' : ''}meine Initialen, die Ausweisnummer und ob der Ausweis gültig ist.` },
            { t: 'p', text: 'Die Einwilligung ist freiwillig. Ohne sie erhalte ich weiterhin den Schülerausweis in Papierform. Ich kann sie jederzeit ohne Angabe von Gründen mit Wirkung für die Zukunft gegenüber der Schule widerrufen; dann wird mein digitaler Ausweis gesperrt. Die Datenschutzhinweise zum digitalen Schülerausweis habe ich erhalten.' },
            { t: 'p', text: '\n\n______________________________          ______________________________\nOrt, Datum                                              Unterschrift Schülerin / Schüler' },
            { t: 'p', text: '\n\n______________________________\nUnterschrift der Erziehungsberechtigten (bei Schülerinnen und Schülern unter 16 Jahren)' },
        ];
    }

    function homepageBaustein(a) {
        return [
            ...DSV.kopf('Baustein für die Datenschutzerklärung der Homepage', 'Abschnitt „Digitaler Schülerausweis“ zum Einfügen in die allgemeine Datenschutzerklärung (Muster des Kultusministeriums)', a),
            { t: 'note', text: 'Diesen Abschnitt in die allgemeine Datenschutzerklärung der Homepage einfügen und auf die ausführlichen Datenschutzhinweise zum digitalen Schülerausweis verlinken.' },
            { t: 'h2', text: 'Digitaler Schülerausweis' },
            { t: 'p', text: `Über unsere Homepage können Schülerinnen und Schüler einen digitalen Schülerausweis abrufen, und jeder kann die Gültigkeit eines Ausweises prüfen${a.frontend_art === 'wordpress' ? ' (Erweiterung dieser Website)' : ''}. Die Seiten speichern keine Schülerdaten; sie fragen beim Server der Schule nur ab, ob ein Ausweis gültig ist. Beim Abruf eines Ausweises geben Sie Ihr Geburtsdatum ein, das wir mit unseren Unterlagen abgleichen.` },
            { t: 'p', text: `Die Prüfseite zeigt ${pruefseite(a)} und Schule. Rechtsgrundlage für den Ausweis ist die Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO). Einzelheiten: ${L('Link auf die Datenschutzhinweise zum digitalen Schülerausweis')}.` },
            { t: 'p', text: (a.frontend_art === 'wordpress'
                ? 'Die Seiten setzen keine eigenen Cookies.'
                : 'Die Registrierungsseite setzt ein technisch notwendiges Sitzungscookie zum Schutz des Formulars, das beim Schließen des Browsers gelöscht wird (§ 25 Abs. 2 Nr. 2 TDDDG).')
                + ' Externe Dienste, Schriftarten oder Tracking setzen die Seiten nicht ein.'
                + (a.frontend_art === 'standalone' ? ' ' + L('Stylesheet und Logo in head.html von www.hhs.karlsruhe.de auf eigene Dateien umstellen') : '') },
            ...(!portalAlt(a) && a.geburtsdatum_abfrage !== 'nein' ? [{ t: 'p', text: 'Um Ausprobieren zu verhindern, zählt die Seite falsche Eingaben des Geburtsdatums je Ausweis für eine Stunde' + (a.frontend_art === 'wordpress' ? ' (in der Datenbank der Website).' : ' (in einer Datei auf dem Webserver, ohne Namen).') }] : []),
        ];
    }

    function tomDokument(a) {
        const unbekannt = (id) => !a[id] || a[id] === 'unbekannt';
        const abschnitt = (titel, punkte) => [{ t: 'h3', text: titel }, { t: 'ul', items: punkte.filter(Boolean) }];
        const avs = auftragsverarbeiter(a);
        return [
            ...DSV.kopf('Technische und organisatorische Maßnahmen', 'Digitaler Schülerausweis – Anlage zum Verzeichnis von Verarbeitungstätigkeiten (Nr. 7) und Anlage 2 zu Auftragsverarbeitungsverträgen', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ` Die Maßnahmen der Software sind belegt aus ${stand(a)}; Maßnahmen der Betreiber bitte abgleichen.` },
            { t: 'h2', text: 'Vertraulichkeit (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Zutrittskontrolle', [a.server_standort || L('Standort der Server und Sicherung der Räume')]),
            ...abschnitt('Zugangskontrolle', [
                'Schülerliste nur auf dem internen Server im Schulnetz; der Webserver der Homepage speichert keine Schülerdaten.',
                a.netzsegment === 'ja' ? 'Der interne Server ist per Firewall nur vom Webserver aus erreichbar; Verbindung über HTTPS.' : L('Erreichbarkeit des internen Servers auf den Webserver beschränken, HTTPS'),
                portalAlt(a) ? '' : (a.portal_key === 'ja' ? 'Webserver und interner Server teilen einen Schlüssel (PORTAL_KEY); Anfragen ohne Schlüssel lehnt der interne Server ab.' : L('PORTAL_KEY auf beiden Servern setzen')),
                a.admin_ip === 'ja' ? 'Admin-Seite des internen Servers nur von festgelegten IP-Adressen erreichbar.'
                    : (portalAlt(a) ? L('Admin-Seite per ADMIN_CIDR auf Verwaltungsrechner beschränken') : 'Admin-Seite des internen Servers ohne ADMIN_CIDR nur vom Server selbst erreichbar.'),
                portalAlt(a) ? '' : 'Aktionen der Admin-Seite nur über deren Schaltflächen (Schutz vor untergeschobenen Anfragen, CSRF).',
                kortpress(a) ? '' : 'Zugriff des internen Servers auf den Wallet-Server mit einem schuleigenen API-Schlüssel (gehasht gespeichert); Ausweisdaten der Schulen sind über die Mandantenkennung getrennt.',
                kortpress(a) ? '' : (a.wallet_haertung === 'ja' ? 'Wallet-Server gehärtet: Datenbank nicht von außen erreichbar, eigenes Datenbank-Passwort, Verwaltungsoberfläche und API-Dokumentation nur intern.'
                    : (walletAlt(a) ? L('Wallet-Server härten: Port 5432 nicht veröffentlichen, Datenbank-Passwort ändern, /admin und /docs nur intern')
                        : 'Wallet-Server: Datenbank ohne veröffentlichten Port, eigenes Datenbank-Passwort, Anwendung als unprivilegierter Benutzer. ' + L('/admin und /docs am Reverse-Proxy auf das Schulnetz beschränken'))),
            ]),
            ...abschnitt('Zugriffskontrolle', [
                a.geburtsdatum_abfrage !== 'nein' ? 'Abruf des Ausweises nur mit der persönlichen ID aus dem Serienbrief und dem Geburtsdatum' + (portalAlt(a) ? '.' : '; nach fünf falschen Eingaben ist die Registrierung für eine Stunde gesperrt.') : L('Geburtsdatum-Abfrage einschalten (require_birthday)'),
                'Download-Links für Apple Wallet sind 15 Minuten gültig und signiert.',
                `Die Prüfseite zeigt nur ${pruefseite(a)}, keinen vollständigen Namen und keine Klasse.`,
                portalAlt(a) ? '' : 'Ausgetretene gelten ab dem Austrittsdatum als ungültig und werden nicht verlängert.',
            ]),
            { t: 'h2', text: 'Integrität (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Weitergabekontrolle', [
                'Verschlüsselte Übertragung zwischen Browser, Webserver, internem Server und Wallet-Server (HTTPS) ' + (a.netzsegment === 'ja' ? '' : L('intern bestätigen')),
                'Apple-Ausweise werden auf dem Server signiert und direkt auf das Gerät geladen; an Apple gehen nur leere Benachrichtigungen.',
                google(a) ? 'An Google gehen nur die auf dem Ausweis sichtbaren Felder; keine Klasse, kein Foto.' + (walletAlt(a) ? '' : ' Beim Sperren überschreibt der Wallet-Server Name, Angaben und QR-Code bei Google.') : '',
            ]),
            ...abschnitt('Eingabekontrolle', ['Ausstellung, Sperrung und Löschung werden auf dem internen Server protokolliert (deploy.log, admin.log).',
                portalAlt(a) ? '' : 'Die Protokolle enthalten keine Download-Links; das Frontend protokolliert nur bei eingeschaltetem Debug-Modus.',
                kortpress(a) || walletAlt(a) ? '' : 'Das Request-Protokoll des Wallet-Servers enthält keine Download-Token.']),
            { t: 'h2', text: 'Verfügbarkeit und Belastbarkeit (Art. 32 Abs. 1 Buchst. b und c DSGVO)' },
            ...abschnitt('Verfügbarkeitskontrolle', [
                `Datensicherung, Aufbewahrung ${tage(a, 'backup_tage', 30)} Tage${a.backup_verschluesselt === 'ja' ? ', verschlüsselt' : ''}.`,
                unbekannt('backup_verschluesselt') ? L('Verschlüsselung der Datensicherungen beim Betreiber erfragen') : '',
                'Bei einem Ausfall bleibt der Schülerausweis in Papierform gültig.',
            ]),
            { t: 'h2', text: 'Überprüfung, Voreinstellungen, Auftragskontrolle, Verschlüsselung' },
            ...abschnitt('Datenschutz-Management', ['Verantwortlich ist die Schulleitung; Überprüfung zu jedem Schuljahr und nach Updates.']),
            ...abschnitt('Umgang mit Sicherheitsvorfällen', [
                'Datenpannen meldet die Schule möglichst innerhalb von 72 Stunden dem Landesbeauftragten für den Datenschutz, mit Kopie an die/den DSB und die Schulaufsicht (VwV Nr. 1.10).',
                'Bei Verdacht auf Missbrauch werden der API-Schlüssel erneuert und betroffene Ausweise gesperrt.',
            ]),
            ...abschnitt('Datenschutzfreundliche Voreinstellungen (Art. 25 Abs. 2 DSGVO)', [
                'Ausweise nur für Personen, die ihn selbst abrufen; kein Massenimport in den Wallet-Server.',
                kortpress(a) ? '' : `Automatische Sperre bei Ablauf und endgültige Löschung nach ${tage(a, 'purge_tage', 90)} Tagen.`,
                'Keine Fotos, keine Klasse auf dem Ausweis.',
            ]),
            ...abschnitt('Auftragskontrolle', [avs.length ? `Auftragsverarbeitungsverträge nach Art. 28 DSGVO mit: ${DSV.aufzaehlung(avs.map((x) => x.name))}.` : 'Keine Auftragsverarbeitung: Die Schule betreibt alle Server selbst.']),
            ...abschnitt('Verschlüsselung (Art. 32 Abs. 1 Buchst. a DSGVO)', [
                'Transportverschlüsselung (HTTPS); Zertifikate und Schlüssel der Schule für Apple und Google sind auf dem Wallet-Server verschlüsselt gespeichert.',
                a.plattenverschluesselung === 'ja' ? 'Festplatten der Server verschlüsselt.' : (unbekannt('plattenverschluesselung') ? L('Festplattenverschlüsselung beim Betreiber erfragen') : 'Ausweisdaten liegen unverschlüsselt in der Datenbank; Schutz durch Zutritts- und Zugangskontrolle.'),
            ]),
        ];
    }

    function avvDokument(a) {
        return DSV.avvDokument(a, {
            verfahren: VERFAHREN,
            avs: auftragsverarbeiter(a),
            betroffene: betroffene(a),
            zweck: 'Die Schule gibt mit WalletStudentID und dem Student-ID-portal freiwillige digitale Schülerausweise für Apple und Google Wallet aus.',
            ohneAv: [
                'Nach Ihren Angaben betreibt die Schule Wallet-Server, internen Server und Webserver selbst, und kein Dienstleister hat Wartungszugang. Für den digitalen Schülerausweis ist daher **kein Auftragsverarbeitungsvertrag** erforderlich.',
                ...(google(a) ? ['Offen bleibt die Rolle von Google (Google Wallet API): Ob Google als Auftragsverarbeiter oder eigener Verantwortlicher handelt, mit der/dem DSB anhand der Nutzungsbedingungen der Google Wallet API klären.'] : []),
            ],
            kategorien: (av) => {
                if (av.schluessel === 'hoster') {
                    return new Map([['Technische Daten', ['Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt, aufgerufene Adresse mit ID)']],
                        ['Personendaten', ['Name und Geburtsdatum durchlaufen den Webserver bei Registrierung und Prüfung']]]);
                }
                if (av.schluessel === 'backend') {
                    return new Map([['Personendaten', ['Name, Vorname, Geburtsdatum, Klasse, Austrittsdatum, ID, Login']], ['Technische Daten', ['Protokolle mit IDs']]]);
                }
                return new Map([
                    ['Personendaten', ['Vor- und Nachname, Geburtsdatum, ID, Ausweisnummer']],
                    ['Vertragsdaten', ['Gültigkeit und Status des Ausweises, Zeitpunkte von Ausstellung und Download']],
                    ...(av.schluessel === 'kortpress' ? [] : [['Technische Daten', ['Gerätekennung und Push-Token (Apple), Diagnosemeldungen mit IP-Adresse, Protokolle']]]),
                ]);
            },
        });
    }

    function risiken(a) {
        const r = [
            portalAlt(a) ? {
                ereignis: 'Kopie eines Ausweises: Wer einen Ausweis scannt, sieht auf der Prüfseite das Geburtsdatum und kann damit über den Registrierungslink derselben ID einen eigenen Ausweis abrufen',
                schaden: 'Missbrauch des Ausweises durch Dritte; Geburtsdatum für jeden sichtbar, der den Ausweis scannt',
                schwere: 2, w0: 4,
                massnahmen: ['Download-Links nur 15 Minuten gültig'],
                offen: ['Update auf Student-ID-portal 1.1.0 (Prüfseite ohne Geburtsdatum, Begrenzung der Fehlversuche)'],
                w1: 1,
            } : {
                ereignis: 'Kopie eines Ausweises: Wer einen Ausweis scannt, kennt die ID; ' + (a.geburtsdatum_abfrage === 'nein'
                    ? 'ohne Geburtsdatum-Abfrage genügt sie, um über den Registrierungslink einen eigenen Ausweis abzurufen'
                    : 'für einen eigenen Ausweis braucht er zusätzlich das Geburtsdatum (z. B. aus dem Bekanntenkreis)'),
                schaden: 'Missbrauch des Ausweises durch Dritte',
                schwere: 2, w0: a.geburtsdatum_abfrage === 'nein' ? 4 : 2,
                massnahmen: ['Prüfseite ohne Geburtsdatum', 'Download-Links nur 15 Minuten gültig',
                    a.geburtsdatum_abfrage !== 'nein' ? 'Nach fünf falschen Geburtsdaten ist die Registrierung für eine Stunde gesperrt' : ''].filter(Boolean),
                offen: a.geburtsdatum_abfrage === 'nein' ? ['Geburtsdatum-Abfrage einschalten (require_birthday)'] : [],
                w1: 1,
            },
            portalAlt(a) ? {
                ereignis: 'Ausweise ausgetretener Schülerinnen und Schüler bleiben gültig',
                schaden: 'Unberechtigte Nutzung von Ermäßigungen und Zugängen; Ausweis lässt sich nach Entfernen aus der Liste nicht mehr sperren',
                schwere: 2, w0: 3,
                massnahmen: [ja(a, 'austritt_verfahren') ? 'Ausweise werden bei Austritt gesperrt, bevor die Person aus der Liste entfernt wird' : '', 'Prüfseite zeigt ungültig, sobald die Person nicht mehr in der Liste steht'].filter(Boolean),
                offen: ja(a, 'austritt_verfahren') ? [] : ['Verfahren: Ausweise bei Austritt sperren; Update auf Student-ID-portal 1.1.0 (prüft das Austrittsdatum)'],
                w1: ja(a, 'austritt_verfahren') ? 1 : 3,
            } : {
                ereignis: 'Ausgetretene behalten den Ausweis im Wallet, bis er gesperrt wird',
                schaden: 'Unberechtigte Nutzung, wo der Ausweis nur angesehen und nicht geprüft wird',
                schwere: 2, w0: 2,
                massnahmen: ['Prüfseite zeigt ab dem Austrittsdatum ungültig; keine Verlängerung für Ausgetretene',
                    ja(a, 'austritt_verfahren') ? 'Ausweise Ausgetretener werden nach jedem Export gesperrt (Admin-Seite)' : ''].filter(Boolean),
                offen: ja(a, 'austritt_verfahren') ? [] : ['Nach jedem Export „Ausweise Ausgetretener sperren“ ausführen'],
                w1: 1,
            },
            ...(google(a) ? [{
                ereignis: 'Speicherung der Ausweisdaten bei Google, möglicherweise in den USA; Google bietet kein Löschen an'
                    + (walletAlt(a) ? ', gesperrte Ausweise behalten ihre Daten' : ', abgelaufene Ausweise behalten ihre Daten'),
                schaden: 'Name und Geburtsdatum dauerhaft bei einem Drittanbieter',
                schwere: 2, w0: 3,
                massnahmen: ['Nur die auf dem Ausweis sichtbaren Felder', 'Information in den Datenschutzhinweisen und der Einwilligung', 'Apple Wallet als Alternative ohne Speicherung bei Apple',
                    walletAlt(a) ? '' : 'Beim Sperren werden Name, Angaben und QR-Code bei Google überschrieben'].filter(Boolean),
                offen: ['Rolle von Google und Übermittlungsgrundlage mit der/dem DSB klären',
                    walletAlt(a) ? 'Update von WalletStudentID (überschreibt die Daten bei Google beim Sperren)' : 'Software-Änderung: Daten abgelaufener Ausweise bei Google ebenfalls überschreiben'],
                w1: 2,
            }] : []),
            portalAlt(a) ? {
                ereignis: 'Zugriff auf den internen Server mit der Schülerliste (keine Anmeldung zwischen Webserver und internem Server, Admin-Seite ohne Login, Abfragen per Login oder E-Mail möglich)',
                schaden: 'Liste aller Schülerinnen und Schüler mit Geburtsdatum' + (a.export_reduziert === 'ja' ? '' : ' und ggf. Anschrift'),
                schwere: 3, w0: 3,
                massnahmen: [a.netzsegment === 'ja' ? 'Firewall: nur der Webserver erreicht den internen Server' : '', a.admin_ip === 'ja' ? 'Admin-Seite auf Verwaltungsrechner beschränkt' : '', a.export_reduziert === 'ja' ? 'Export nur mit den nötigen Spalten' : ''].filter(Boolean),
                offen: [a.netzsegment === 'ja' ? '' : 'Internen Server per Firewall nur für den Webserver öffnen, HTTPS', a.admin_ip === 'ja' ? '' : 'ADMIN_CIDR setzen', a.export_reduziert === 'ja' ? '' : 'ASV-Exportvorlage auf die nötigen Spalten kürzen', 'Update auf Student-ID-portal 1.1.0 (Schlüssel zwischen den Servern, Admin-Seite standardmäßig nur lokal)'].filter(Boolean),
                w1: a.netzsegment === 'ja' && a.admin_ip === 'ja' ? 1 : 2,
            } : {
                ereignis: 'Zugriff auf den internen Server mit der Schülerliste (Admin-Seite ohne Login' + (a.portal_key === 'ja' ? '' : ', ohne PORTAL_KEY keine Anmeldung zwischen Webserver und internem Server') + ')',
                schaden: 'Liste aller Schülerinnen und Schüler mit Geburtsdatum' + (a.export_reduziert === 'ja' ? '' : ' und ggf. Anschrift'),
                schwere: 3, w0: a.portal_key === 'ja' ? 2 : 3,
                massnahmen: [a.portal_key === 'ja' ? 'Gemeinsamer Schlüssel zwischen Webserver und internem Server' : '', a.netzsegment === 'ja' ? 'Firewall: nur der Webserver erreicht den internen Server' : '',
                    a.admin_ip === 'ja' ? 'Admin-Seite auf Verwaltungsrechner beschränkt' : 'Admin-Seite ohne ADMIN_CIDR nur lokal erreichbar', 'Admin-Aktionen mit CSRF-Schutz',
                    'Der Webserver erhält vom internen Server nur Initialen und Geburtsdatum', a.export_reduziert === 'ja' ? 'Export nur mit den nötigen Spalten' : ''].filter(Boolean),
                offen: [a.portal_key === 'ja' ? '' : 'PORTAL_KEY auf beiden Servern setzen', a.netzsegment === 'ja' ? '' : 'Internen Server per Firewall nur für den Webserver öffnen, HTTPS', a.export_reduziert === 'ja' ? '' : 'ASV-Exportvorlage auf die nötigen Spalten kürzen'].filter(Boolean),
                w1: 1,
            },
            ...(kortpress(a) ? [] : [{
                ereignis: walletAlt(a) ? 'Angriff auf den Wallet-Server (Datenbank-Port mit Standardpasswort, Verwaltungsoberfläche und API-Dokumentation erreichbar)'
                    : 'Angriff auf den Wallet-Server (Verwaltungsoberfläche und API-Dokumentation erreichbar, wenn der Reverse-Proxy sie nicht sperrt)',
                schaden: 'Abfluss von Name und Geburtsdatum aller registrierten Personen' + (a.wallet_betreiber === 'andere_schule' ? ', auch anderer Schulen' : ''),
                schwere: 2, w0: walletAlt(a) ? 3 : 2,
                massnahmen: ['API-Schlüssel je Schule, gehasht gespeichert', 'Begrenzung der Anfragen',
                    walletAlt(a) ? '' : 'Datenbank ohne veröffentlichten Port, eigenes Passwort; Anwendung als unprivilegierter Benutzer',
                    a.wallet_haertung === 'ja' ? 'Server gehärtet (Datenbank nur intern, eigenes Passwort, /admin und /docs nur intern)' : ''].filter(Boolean),
                offen: a.wallet_haertung === 'ja' ? [] : [walletAlt(a) ? 'Wallet-Server härten (Port 5432, Datenbank-Passwort, /admin und /docs nur intern)' : '/admin und /docs am Reverse-Proxy auf das Schulnetz beschränken'],
                w1: a.wallet_haertung === 'ja' ? 1 : (walletAlt(a) ? 3 : 2),
            }]),
            ...(kortpress(a) ? [] : [{
                ereignis: 'Missbrauch des Verwaltungszugangs: Die Verwaltungsoberfläche meldet sich mit dem API-Schlüssel der Schule an (keine Personenkonten, keine Zwei-Faktor-Authentifizierung)',
                schaden: 'Einsicht in alle Ausweisdaten der Schule, Sperren oder Ändern von Ausweisen',
                schwere: 2, w0: 2,
                massnahmen: ['Schlüssel nur auf dem internen Server und bei der Verwaltung', 'Sitzung nach 8 Stunden beendet'],
                offen: ['Software-Änderung: Personenkonten mit Zwei-Faktor-Authentifizierung'],
                w1: 2,
            }]),
            {
                ereignis: 'Einwilligung nicht wirksam oder nicht nachweisbar (nur Klick, keine Altersregelung)',
                schaden: 'Verarbeitung ohne Rechtsgrundlage',
                schwere: 2, w0: a.einwilligung === 'schriftlich' && a.unter16 !== 'offen' ? 1 : 3,
                massnahmen: [a.einwilligung === 'schriftlich' ? 'Schriftliche Einwilligung, aufbewahrt' : '', a.unter16 === 'eltern' ? 'Unter 16 Jahren willigen die Erziehungsberechtigten ein' : (a.unter16 === 'ab16' ? 'Ausweis erst ab 16 Jahren' : '')].filter(Boolean),
                offen: [a.einwilligung === 'schriftlich' ? '' : 'Einwilligung nachweisbar einholen (Vorlage „Einwilligung“)', a.unter16 === 'offen' || !a.unter16 ? 'Regelung für unter 16-Jährige festlegen' : ''].filter(Boolean),
                w1: 1,
            },
            {
                ereignis: 'Protokolle enthalten IDs' + (portalAlt(a) || walletAlt(a) ? ', Download-Token' : '') + ' und Fehlerantworten' + (logOeffentlich(a) ? '; extdeploy.log ist im Webroot öffentlich abrufbar' : ''),
                schaden: 'Zuordnung von IDs zu Ausweisen' + (portalAlt(a) || walletAlt(a) ? ', Abruf fremder Ausweise innerhalb der Gültigkeit eines Links' : ''),
                schwere: 2, w0: logOeffentlich(a) ? 4 : 2,
                massnahmen: [a.log_tage ? `Log-Rotation (${a.log_tage} Tage)` : '',
                    portalAlt(a) ? '' : 'Portal protokolliert keine Download-Links; .htaccess sperrt *.log',
                    kortpress(a) || walletAlt(a) ? '' : 'Wallet-Server protokolliert keine Download-Token'].filter(Boolean),
                offen: [logOeffentlich(a) ? 'logging=false setzen oder Log außerhalb des Webroots' : '', a.log_tage ? '' : 'Log-Rotation einrichten'].filter(Boolean),
                w1: 1,
            },
            {
                ereignis: 'Weitergabe oder Abfangen des Download-Links',
                schaden: 'Dritte laden den Ausweis',
                schwere: 2, w0: 2,
                massnahmen: ['Link 15 Minuten gültig', a.geburtsdatum_abfrage !== 'nein' ? 'Link erst nach Eingabe des Geburtsdatums' : ''].filter(Boolean),
                offen: a.geburtsdatum_abfrage !== 'nein' ? [] : ['Geburtsdatum-Abfrage einschalten'],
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
            ...DSV.kopf('Datenschutz-Folgenabschätzung', `${VERFAHREN} – nach Art. 35 DSGVO, gegliedert nach der Handreichung des Kultusministeriums`, a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Bewertung ist ein begründeter Vorschlag aus Ihren Angaben; das DSFA-Team prüft und ändert sie.' },
            { t: 'h2', text: '1. Erforderlichkeit (Schwellwertanalyse)' },
            { t: 'p', text: 'Eine Datenschutz-Folgenabschätzung wird durchgeführt, weil' },
            { t: 'ul', items: [
                'Daten Minderjähriger automatisiert verarbeitet werden (VwV Nr. 1.9),',
                'eine neue Technik eingesetzt wird, an der Drittanbieter beteiligt sind (Apple, Google),',
                'die Prüfseite öffentlich erreichbar ist.',
            ] },
            { t: 'h2', text: '2. DSFA-Team und Beteiligte' },
            { t: 'table', head: ['Rolle', 'Person / Stelle'], widths: [4, 6], rows: [
                ['Verantwortlich (Schulleitung)', a.schulleitung || L('Name')],
                ['Datenschutzbeauftragte/r (berät, Art. 35 Abs. 2 DSGVO)', a.dsb_name || L('Name')],
                ['Sekretariat / Schulverwaltung', L('Namen')],
                ['Technik (Webserver, interner Server)', L('Namen')],
                ...avs.map((x) => [`Auftragsverarbeiter (${x.aufgaben[0]})`, x.name]),
                ['Vertretung der Schülerinnen und Schüler bzw. Eltern (Art. 35 Abs. 9 DSGVO)', L('angehört am …')],
            ] },
            { t: 'h2', text: '3. Systematische Beschreibung der Verarbeitung' },
            { t: 'p', text: `**Zweck und Rechtsgrundlage:** freiwilliger digitaler Ausweis; ${RECHTSGRUNDLAGE}.` },
            { t: 'p', text: `**Betroffene:** ${betroffene(a)}.` },
            { t: 'table', head: ['Daten', 'Inhalt', 'Schwere'], widths: [2.5, 6, 1.5], rows: datenkategorien(a).map(([k, d, sw]) => [k, d, st(sw)]) },
            { t: 'p', text: '**Ablauf:**' },
            { t: 'ul', items: [
                'Die Schule exportiert die Schülerliste aus ASV-BW auf den internen Server und verteilt per Serienbrief einen persönlichen QR-Code.',
                `Die Schülerin oder der Schüler öffnet den Link, ${a.geburtsdatum_abfrage !== 'nein' ? 'gibt das Geburtsdatum ein, ' : ''}willigt ein und wählt Apple${google(a) ? ' oder Google' : ''} Wallet.`,
                `Der interne Server legt den Ausweis auf dem ${kortpress(a) ? 'Kortpress-Server' : 'Wallet-Server'} an${google(a) ? '; für Google Wallet speichert der Wallet-Server den Ausweis zusätzlich bei Google' : ''}.`,
                'Wer den Ausweis prüft, scannt den QR-Code und sieht auf der Schulhomepage, ob der Ausweis gültig ist.',
                kortpress(a) ? 'Bei Austritt oder Widerruf löscht die Schule den Ausweis.' : `Bei Austritt oder Widerruf sperrt die Schule den Ausweis; der Wallet-Server löscht ihn nach ${tage(a, 'purge_tage', 90)} Tagen endgültig.`,
            ] },
            { t: 'h2', text: '4. Notwendigkeit und Verhältnismäßigkeit' },
            { t: 'ul', items: [
                '**Freiwilligkeit:** Der Papierausweis bleibt erhältlich; ein Widerruf hat keine Nachteile.',
                '**Datenminimierung:** keine Fotos, keine Klasse; nur Personen, die den Ausweis abrufen, gelangen auf den Wallet-Server.' + (a.export_reduziert === 'ja' ? '' : ' Der ASV-Export ist noch auf die nötigen Spalten zu kürzen.'),
                '**Speicherbegrenzung:** Sperre bei Ablauf, endgültige Löschung nach Frist.',
                '**Transparenz:** Datenschutzhinweise und Einwilligung.',
            ] },
            { t: 'h2', text: '5. Risikoquellen' },
            { t: 'ul', items: ['Personen, die einen Ausweis prüfen oder in die Hände bekommen', 'Angreifer aus dem Netz', 'Unbefugte im Schulnetz', 'Betreiber und Drittanbieter (Wallet-Server, Google, Webhoster)', 'Fehlbedienung (keine Sperre bei Austritt)'] },
            { t: 'p', text: `Stand der Software: ${stand(a)}.` },
            ...DSV.dsfaRisikoBloecke(liste, 'zu jedem Schuljahr sowie bei Updates, neuem Betreiber oder neuen Feldern auf dem Ausweis'),
        ];
    }

    function pruefliste(a) {
        const avs = auftragsverarbeiter(a);
        const offen = risiken(a).filter((x) => x.offen.length);
        const punkte = [
            '**Datenschutz-Folgenabschätzung:** Entwurf mit DSFA-Team und DSB prüfen und von der Schulleitung entscheiden lassen.' + (offen.length ? ` Offene Maßnahmen: ${offen.map((x) => x.nr).join(', ')}.` : ''),
            a.einwilligung === 'schriftlich' ? '' : '**Einwilligung** nachweisbar einholen und aufbewahren (Vorlage „Einwilligung“, VwV Nr. 1.1.2).',
            !a.unter16 || a.unter16 === 'offen' ? '**Unter 16 Jahren:** Einwilligung der Erziehungsberechtigten regeln oder den Ausweis erst ab 16 anbieten (VwV Nr. 2.1.2).' : '',
            portalAlt(a) ? '**Update** auf Student-ID-portal 1.1.0: Prüfseite ohne Geburtsdatum, Austrittsdatum wird geprüft, Schlüssel zwischen den Servern, Ausstellungsfehler zum Schuljahr behoben (siehe unten).' : '',
            walletAlt(a) ? '**Update** von WalletStudentID: Google-Daten beim Sperren überschreiben, keine Token im Protokoll, Datenbank nicht veröffentlicht; dabei `POSTGRES_PASSWORD` in `.env` setzen.' : '',
            portalAlt(a)
                ? '**Datenschutzhinweise** veröffentlichen und im Portal die fest eingetragenen Links auf Seiten der HHS durch eigene ersetzen (Registrierungsseite, Fußzeile).'
                : '**Datenschutzhinweise** veröffentlichen und verlinken: `PRIVACY_URL` bzw. Plugin-Einstellung „Link Datenschutzhinweise“' + (a.frontend_art === 'standalone' ? '; in foot.html die Links auf Seiten der HHS ersetzen.' : '.'),
            portalAlt(a) || a.portal_key === 'ja' ? '' : '**PORTAL_KEY** auf internem Server und Webserver setzen (gleicher Wert).',
            avs.length ? `**Verträge:** ${DSV.aufzaehlung(avs.map((x) => x.name))} – vor Inbetriebnahme abschließen.` : '',
            google(a) ? '**Google Wallet:** Rolle von Google und Übermittlung in die USA mit der/dem DSB klären.' : '',
            a.export_reduziert === 'ja' ? '' : '**ASV-Export** auf die nötigen Spalten kürzen; die mitgelieferte Vorlage exportiert Anschrift, Geburtsort und private E-Mail.',
            ja(a, 'austritt_verfahren') ? '' : (portalAlt(a)
                ? '**Austritt:** Ausweise sperren, bevor Ausgetretene aus der Liste entfernt werden; danach ist das über die Admin-Seite nicht mehr möglich.'
                : '**Austritt:** nach jedem Export auf der Admin-Seite „Ausweise Ausgetretener sperren“ ausführen.'),
            a.netzsegment === 'ja' ? '' : '**Netz:** internen Server per Firewall nur für den Webserver öffnen, HTTPS erzwingen.',
            a.admin_ip === 'ja' ? '' : (portalAlt(a) ? '**Admin-Seite** des internen Servers per ADMIN_CIDR beschränken (sonst ohne Login erreichbar).'
                : '**Admin-Seite:** ADMIN_CIDR auf die Verwaltungsrechner setzen (ohne Eintrag nur vom Server selbst erreichbar).'),
            kortpress(a) || a.wallet_haertung === 'ja' ? '' : (walletAlt(a) ? '**Wallet-Server härten:** Port 5432 nicht veröffentlichen, Datenbank-Passwort ändern, /admin und /docs nur intern.'
                : '**Wallet-Server:** /admin und /docs am Reverse-Proxy auf das Schulnetz beschränken.'),
            logOeffentlich(a) || (portalAlt(a) && a.frontend_art === 'standalone' && a.portal_logging !== 'nein') ? '**Protokoll des Portals:** logging=false oder extdeploy.log außerhalb des Webroots.' : '',
            a.frontend_art === 'standalone' ? '**head.html:** Stylesheet und Logo nicht von www.hhs.karlsruhe.de laden.' : '',
            !a.log_tage ? '**Log-Rotation** für Portal und Wallet-Server einrichten.' : '',
            portalAlt(a) ? '**Gültigkeit prüfen:** `validLong()` liefert vor Schuljahresbeginn fest den 30.04.2026 – zwischen Januar und Juli ausgestellte Ausweise wären sofort abgelaufen (in 1.1.0 behoben).' : '',
        ].filter(Boolean);
        const software = [
            ...(portalAlt(a) ? [
                'Prüfseite zeigt das vollständige Geburtsdatum, das zugleich einziges Registrierungsmerkmal ist (in 1.1.0 behoben).',
                'Austrittsdatum wird nicht geprüft (hasExited() ungenutzt), Verlängerung zum Schuljahr erfasst auch Ausgetretene; Ausweise nach Entfernen aus der CSV nicht mehr sperrbar (in 1.1.0 behoben).',
                'validLong(): fest eingetragenes Datum 2026-04-30 (in 1.1.0 behoben).',
                'Keine Anmeldung zwischen external und internal; Admin-Seite ohne CSRF-Schutz, ohne ADMIN_CIDR offen (in 1.1.0 behoben).',
                'extdeploy.log im Webroot abrufbar, mit Download-Links; WordPress-Plugin protokolliert immer ins PHP-Fehlerlog (in 1.1.0 behoben).',
            ] : []),
            'Admin-Seite des internen Servers ohne Login (Schutz nur über ADMIN_CIDR).',
            'Einwilligung nur als Hinweis, ohne Nachweis und Altersregelung.',
            'Mitgelieferte ASV-Exportvorlage enthält nicht benötigte Spalten (Anschrift, Geburtsort, private E-Mail).',
            ...(kortpress(a) ? ['Kortpress: Admin-Anmeldung auskommentiert, Bootstrap von cdn.jsdelivr.net, Fehlerlog mit Name und Geburtsdatum.'] : [
                walletAlt(a) ? 'WalletStudentID: Google-Objekte werden nie gelöscht, nur auf INACTIVE/EXPIRED gesetzt (neuere Version überschreibt beim Sperren die Daten).'
                    : 'WalletStudentID: Abgelaufene Google-Objekte behalten ihre Daten (Google kennt kein Löschen; nur beim Sperren werden sie überschrieben).',
                ...(walletAlt(a) ? [
                    'WalletStudentID: docker-compose veröffentlicht Postgres (5432, user/password) und App-Port; App läuft als root (in neuerer Version behoben).',
                    'WalletStudentID: Request-Log enthält Download-Token in der URL; Verwaltungsoberfläche lädt Google Fonts (in neuerer Version behoben).',
                ] : []),
                'WalletStudentID: Row-Level-Security durch Superuser-Verbindung wirkungslos.',
                'WalletStudentID: Verwaltungsoberfläche meldet sich mit dem API-Schlüssel an (keine Personenkonten, keine 2FA); /docs ohne Anmeldung lädt Schriften von fonts.scalar.com.',
                'WalletStudentID: keine eigene Log-Rotation.',
            ]),
        ];
        return [
            ...DSV.kopf('Prüfliste Datenschutz', `${VERFAHREN} – offene Punkte vor Inbetriebnahme`, a),
            { t: 'ul', items: punkte },
            { t: 'h2', text: `Hinweise zur Software (${stand(a)})` },
            { t: 'p', text: 'Diese Punkte kann die Schule nicht selbst beheben; sie betreffen die Entwicklung:' },
            { t: 'ul', items: software },
        ];
    }

    DSV.registriere({
        id: 'walletstudentid',
        name: 'WalletStudentID – digitaler Schülerausweis',
        formulare: false,
        fragen,
        auftragsverarbeiter,
        risiken,
        dokumente: (a) => [
            { id: 'vvt', titel: 'Verzeichnis von Verarbeitungstätigkeiten', datei: 'Schuelerausweis-VVT', bloecke: vvt(a) },
            { id: 'art13', titel: 'Datenschutzhinweise', datei: 'Schuelerausweis-Datenschutzhinweise', bloecke: hinweise(a) },
            { id: 'einwilligung', titel: 'Einwilligung', datei: 'Schuelerausweis-Einwilligung', bloecke: einwilligung(a) },
            { id: 'homepage', titel: 'Baustein Homepage-Datenschutzerklärung', datei: 'Schuelerausweis-Homepage-Baustein', bloecke: homepageBaustein(a) },
            { id: 'tom', titel: 'Technische und organisatorische Maßnahmen', datei: 'Schuelerausweis-TOM', bloecke: tomDokument(a) },
            { id: 'dsfa', titel: 'Folgenabschätzung', datei: 'Schuelerausweis-DSFA', bloecke: dsfa(a) },
            { id: 'avv', titel: 'Auftragsverarbeitung', datei: 'Schuelerausweis-Auftragsverarbeitung', bloecke: avvDokument(a) },
            { id: 'pruefliste', titel: 'Prüfliste', datei: 'Schuelerausweis-Pruefliste', bloecke: pruefliste(a) },
        ],
    });
})(typeof window !== 'undefined' ? window : globalThis);
