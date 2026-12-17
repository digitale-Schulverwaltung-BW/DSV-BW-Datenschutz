// VertretungsFlow: Abwesenheitsmeldungen von Lehrkräften mit WebUntis-Anbindung.
// Fakten: ../../tools/vertretungsflow/fakten.md (Release v1.1.0, Datenschutz-Änderungen v1.2.0)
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
            gruppe: 'Betrieb von VertretungsFlow',
            fragen: [
                { id: 'backend_betreiber', frage: 'Wer betreibt den VertretungsFlow-Server (Backend mit Datenbank)?', typ: 'auswahl', pflicht: true,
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
                { id: 'server_standort', frage: 'Wo steht der Server, und wie ist der Raum gesichert?', typ: 'textarea',
                    hilfe: 'Für die TOM (Zutrittskontrolle).' },
                { id: 'wordpress_art', frage: 'Auf welcher WordPress-Seite ist VertretungsFlow eingebunden?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'intern', text: 'Internes WordPress (Intranet, nur für Beschäftigte)' },
                        { wert: 'oeffentlich', text: 'Öffentliche Schulhomepage, Bereich nur nach Anmeldung' },
                    ] },
                { id: 'website_betreiber', frage: 'Wer betreibt diesen WordPress-Server?', typ: 'auswahl', pflicht: true,
                    optionen: [
                        { wert: 'schule', text: 'Die Schule selbst' },
                        { wert: 'schultraeger', text: 'Der Schulträger' },
                        { wert: 'dienstleister', text: 'Ein Webhoster oder Dienstleister' },
                    ] },
                { id: 'hoster_name', frage: 'Name des Webhosters', typ: 'text', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_anschrift', frage: 'Anschrift des Webhosters', typ: 'textarea', wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'hoster_eu', frage: 'Stehen die Server des Webhosters in der EU/im EWR?', typ: 'auswahl', optionen: JA_UNBEKANNT,
                    wenn: (a) => a.website_betreiber === 'dienstleister' },
                { id: 'mail_betreiber', frage: 'Über welchen Mailserver verschickt VertretungsFlow die Benachrichtigungen?', typ: 'auswahl', pflicht: true,
                    hilfe: 'Einstellung SMTP_HOST des Servers.',
                    optionen: [
                        { wert: 'schultraeger', text: 'Mailserver des Schulträgers' },
                        { wert: 'schule', text: 'Mailserver der Schule' },
                        { wert: 'dienstleister', text: 'Anderer E-Mail-Anbieter' },
                    ] },
                { id: 'mail_anbieter', frage: 'Name und Anschrift des E-Mail-Anbieters', typ: 'textarea', wenn: (a) => a.mail_betreiber === 'dienstleister' },
                { id: 'mail_tls', frage: 'Ist der Mailversand verschlüsselt (SMTP-Port 465 oder 587)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Port 25 überträgt ohne Verschlüsselung.' },
                { id: 'webuntis_av', frage: 'Besteht für WebUntis ein Auftragsverarbeitungsvertrag mit der Untis GmbH?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'VertretungsFlow liest den Stundenplan nur aus WebUntis; der Vertrag für WebUntis selbst besteht meist schon.' },
                { id: 'fernwartung', frage: 'Hat ein externer Dienstleister Fernwartungszugang zum Server?', typ: 'auswahl', optionen: JA, standard: 'nein' },
                { id: 'fernwartung_name', frage: 'Name und Anschrift des Wartungsdienstleisters', typ: 'textarea', wenn: (a) => a.fernwartung === 'ja' },
                { id: 'subunternehmer', frage: 'Bekannte Subunternehmer der Auftragsverarbeiter', typ: 'textarea' },
            ],
        },
        {
            gruppe: 'Nutzung in der Schule',
            fragen: [
                { id: 'vf_version', frage: 'Welche Version von VertretungsFlow ist installiert?', typ: 'auswahl', standard: 'aktuell',
                    optionen: [
                        { wert: 'aktuell', text: 'v1.2.0 oder neuer' },
                        { wert: 'alt', text: 'v1.1.0 oder älter' },
                    ],
                    hilfe: 'VertretungsFlow ist für geplante Abwesenheiten da; Krankmeldungen laufen über den Dienstweg. Ab v1.2.0 gibt es den Grund „Krank“ (ein Gesundheitsdatum, Art. 9 DSGVO) nicht mehr, das Plugin lädt nichts von unpkg.com, die E-Mails nennen keinen Grund, die Protokolle führen Personen nur als ID, inaktive Benutzer werden automatisch gelöscht, und die Proxy-Routen sind gegen CSRF geschützt. Die Version steht in WordPress unter Plugins.' },
                { id: 'atteste_erlaubt', frage: 'Dürfen Anhänge ärztliche Bescheinigungen enthalten?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    hilfe: 'Anhänge sind bei jedem Grund möglich. Atteste gehören in die Personalakte, nicht in VertretungsFlow.' },
                { id: 'rollen_personen', frage: 'Wer hat welche Rolle?', typ: 'textarea',
                    standard: 'Admin: Schulleitung und Stellvertretung. Planung: Vertretungsplanung. Abteilungsleitung: Abteilungsleiterinnen und Abteilungsleiter. Lehrkraft: alle übrigen Lehrkräfte.' },
                { id: 'abteilungsleitung_rolle', frage: 'Haben Abteilungsleitungen die Rolle „Abteilungsleitung“?', typ: 'auswahl', optionen: JA, standard: 'ja',
                    hilfe: 'Diese Rolle sieht bewusst alle Abwesenheiten der Schule mit Grund: Viele Lehrkräfte unterrichten in mehreren Abteilungen, und die Abteilungen koordinieren die Vertretung gemeinsam. Abteilungen kennt VertretungsFlow deshalb nicht.' },
                { id: 'zwei_faktor', frage: 'Ist für die WordPress-Anmeldung Zwei-Faktor-Authentifizierung eingerichtet?', typ: 'auswahl', standard: 'nein',
                    optionen: [{ wert: 'alle', text: 'Für alle Konten' }, { wert: 'admin', text: 'Nur für Administratoren und Leitungsrollen' }, { wert: 'nein', text: 'Nein' }] },
                { id: 'personalrat', frage: 'Ist der Personalrat beteiligt (Dienstvereinbarung)?', typ: 'auswahl', standard: 'nein',
                    optionen: [{ wert: 'ja', text: 'Ja, Dienstvereinbarung abgeschlossen' }, { wert: 'laeuft', text: 'Beteiligung läuft' }, { wert: 'nein', text: 'Nein' }],
                    hilfe: 'VertretungsFlow erlaubt die Auswertung von Abwesenheiten je Lehrkraft (technische Einrichtung zur Verhaltens- und Leistungskontrolle, Mitbestimmung nach LPVG).' },
            ],
        },
        {
            gruppe: 'Sicherheit, Aufbewahrung und Löschung',
            fragen: [
                { id: 'netzsegment', frage: 'Ist der VertretungsFlow-Server nur vom WordPress-Server aus erreichbar (Firewall, eigenes Netz)?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt',
                    hilfe: 'Das Backend spricht nur HTTP und öffnet seinen Port im Produktions-Setup auf allen Netzwerkschnittstellen.' },
                { id: 'plattenverschluesselung', frage: 'Sind die Festplatten des Servers verschlüsselt?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_verschluesselt', frage: 'Werden Datensicherungen verschlüsselt gespeichert?', typ: 'auswahl', optionen: JA_UNBEKANNT, standard: 'unbekannt' },
                { id: 'backup_rhythmus', frage: 'Wie oft wird die Datenbank gesichert?', typ: 'text', standard: 'täglich' },
                { id: 'backup_tage', frage: 'Wie viele Tage werden Datensicherungen aufbewahrt?', typ: 'zahl', standard: '30' },
                { id: 'loeschfrist_tage', frage: 'Nach wie vielen Tagen (ab Ende der Abwesenheit) werden Abwesenheiten gelöscht?', typ: 'zahl', standard: '90',
                    hilfe: 'Einstellung ABSENCE_RETENTION_DAYS (Standard 90); automatische Löschung täglich um 2 Uhr.' },
                { id: 'log_tage', frage: 'Wie viele Tage werden die Protokolle des Servers aufbewahrt?', typ: 'zahl',
                    hilfe: 'VertretungsFlow schreibt seine Protokolle in das Docker-Log; ohne Rotation wachsen sie unbegrenzt. Ab v1.2.0 erscheinen Personen dort nur als Benutzer-ID, bis v1.1.0 mit Namen, E-Mail-Adressen und Dateinamen.' },
                { id: 'benutzer_bereinigung', frage: 'Werden Benutzerkonten ausgeschiedener Lehrkräfte aus VertretungsFlow gelöscht?', typ: 'auswahl', optionen: JA, standard: 'nein',
                    wenn: (a) => a.vf_version === 'alt',
                    hilfe: 'Bis v1.1.0 löscht VertretungsFlow Benutzerdatensätze nicht selbst, auch nicht, wenn das WordPress-Konto gelöscht wird. Ab v1.2.0 geschieht das automatisch.' },
            ],
        },
    ];

    // ---------- Ableitungen ----------

    const ja = (a, id) => a[id] === 'ja';
    /** Bis v1.1.0: Grund „Krank“, unpkg.com, Grund in Mails, Protokolle mit E-Mail-Adressen, keine Benutzerlöschung. */
    const alt = (a) => a.vf_version === 'alt';
    const version = (a) => alt(a) ? 'v1.1.0' : 'v1.2.0';
    /** Ab v1.2.0 löscht VertretungsFlow inaktive Benutzer selbst. */
    const benutzerGeloescht = (a) => !alt(a) || ja(a, 'benutzer_bereinigung');
    const ABTEILUNG_BEGRUENDUNG = 'Viele Lehrkräfte unterrichten in mehreren Abteilungen, und die Abteilungen koordinieren die Vertretung gemeinsam';
    const krank = alt;
    /** v1.1.0 lädt React/ReactDOM von unpkg.com (IP-Adresse an Dritte). */
    const unpkg = alt;
    const gesundheit = (a) => krank(a) || ja(a, 'atteste_erlaubt');

    function auftragsverarbeiter(a) {
        return DSV.standardAuftragsverarbeiter(a, {
            backend: 'Betrieb des VertretungsFlow-Servers (Webanwendung, Datenbank, Anhänge, Datensicherung, Updates)',
            backendUmfang: 'speichert Abwesenheiten, Nachrichten, Anhänge und Benutzerdaten bis zur Löschung',
            web: 'Betrieb des WordPress-Servers, über den sich die Beschäftigten anmelden und VertretungsFlow nutzen',
            webUmfang: 'alle Anfragen laufen über den WordPress-Server; dort liegen Benutzerkonten, Rolle und WebUntis-Kürzel',
            mail: 'Zustellung der Benachrichtigungs-E-Mails',
            mailUmfang: `E-Mails mit Name${alt(a) ? ', Grund' : ''} und Zeitraum der Abwesenheit sowie Rückfragen im Wortlaut`,
            wartung: 'Fernwartung des VertretungsFlow-Servers',
        });
    }

    const BETROFFENE = 'Lehrkräfte und weitere Beschäftigte der Schule, die Abwesenheiten melden, genehmigen oder bearbeiten';

    function datenkategorien(a) {
        return [
            ['Stammdaten', 'Name, Benutzername, dienstliche E-Mail-Adresse, Rolle, WebUntis-Kürzel', 2],
            ['Abwesenheit', 'Zeitraum, Grund (Fortbildung, Prüfung, Exkursion, Privat, Dienstlich, Sonstiges' + (krank(a) ? ', Krank' : '') + '), Status, wer wann genehmigt oder eingetragen hat', krank(a) ? 4 : 3],
            ['Begründungen und Nachrichten', 'Freitext-Begründung (bei Privat/Sonstiges Pflicht), Bemerkungen an Schulleitung und Planung, Rückfragen und Antworten', 3],
            ['Betroffener Unterricht', 'Datum, Stunde, Fach, Klasse, Raum, Vertretungshinweis (keine Schülerdaten)', 1],
            ['Anhänge', 'z. B. Einladung zur Fortbildung, Programm einer Exkursion' + (ja(a, 'atteste_erlaubt') ? ', ärztliche Bescheinigungen' : ''), ja(a, 'atteste_erlaubt') ? 4 : 3],
            ['Technische Daten', alt(a)
                ? 'Protokolleinträge (Zeitpunkt, Benutzer, Aktion, Dateinamen von Anhängen), Empfänger und Betreff versandter E-Mails'
                : 'Protokolleinträge (Zeitpunkt, Benutzer-ID, Aktion); Audit-Log der Benutzerverwaltung mit Benutzername und Rollenänderung; Zeitpunkt der letzten Anmeldung', 2],
        ];
    }

    const datenSchwere = (a) => Math.max(...datenkategorien(a).map((k) => k[2]));

    function rechtsgrundlage(a) {
        return DSV.RECHTSGRUNDLAGE_BESCHAEFTIGTE + (gesundheit(a) ? `; für Angaben zur Gesundheit (Grund „Krank“${ja(a, 'atteste_erlaubt') ? ', Bescheinigungen' : ''}) ${DSV.RECHTSGRUNDLAGE_BESCHAEFTIGTE_GESUNDHEIT}` : '');
    }

    function loeschfristen(a) {
        return [
            ['Abwesenheiten mit betroffenen Stunden, Nachrichten und Anhängen', `${tage(a, 'loeschfrist_tage', 90)} Tage nach Ende der Abwesenheit, automatisch (täglich).`],
            ['Anhänge', 'Sofort, sobald die Vertretungsplanung die Abwesenheit als „eingetragen“ markiert; sonst mit der Abwesenheit.'],
            ['Benutzerdaten', !alt(a)
                ? `Automatisch ${tage(a, 'loeschfrist_tage', 90)} Tage nach der letzten Anmeldung, sobald keine Abwesenheit und keine Nachricht mehr auf die Person verweist. Das WordPress-Konto verwaltet die Schule gesondert.`
                : (ja(a, 'benutzer_bereinigung') ? 'Nach Ausscheiden der Lehrkraft, durch die Administration.' : L('Benutzerkonten ausgeschiedener Lehrkräfte werden nicht gelöscht – Verfahren festlegen'))],
            ['Benachrichtigungs-E-Mails', 'Bei den Empfängern löschen, sobald die Abwesenheit erledigt ist.'],
            ['Protokolle des Servers', a.log_tage ? `${a.log_tage} Tage.` : L('Log-Rotation einrichten und Frist eintragen')],
            ['Datensicherungen', `${tage(a, 'backup_tage', 30)} Tage.`],
        ];
    }

    function empfaenger(a) {
        const z = [
            ['Innerhalb der Schule', `Die gemeldete Abwesenheit sehen die Lehrkraft selbst sowie alle Personen mit den Rollen Admin, Planung${a.abteilungsleitung_rolle !== 'nein' ? ' und Abteilungsleitung' : ''}, jeweils schulweit${a.abteilungsleitung_rolle !== 'nein' ? ` (bewusst: ${ABTEILUNG_BEGRUENDUNG})` : ''}. ${W(a, 'rollen_personen', 'Rollenvergabe')}`],
            ['E-Mail-Benachrichtigungen', `Bei Einreichung an Planung und Admins${a.abteilungsleitung_rolle !== 'nein' ? ' (optional Abteilungsleitungen)' : ''} mit ${alt(a) ? 'Name, Grund und Zeitraum' : 'Name, Zeitraum und Link zur Meldung (ohne Grund)'}; Rückfragen und Antworten im Wortlaut an die Beteiligten.`],
        ];
        for (const av of auftragsverarbeiter(a)) z.push([`Auftragsverarbeiter: ${av.name}`, DSV.aufzaehlung(av.aufgaben) + '.']);
        z.push(['Untis GmbH (WebUntis)', 'Keine Übermittlung von Abwesenheiten: VertretungsFlow liest nur den Stundenplan der Lehrkraft aus WebUntis.']);
        if (unpkg(a)) z.push(['unpkg.com (Content-Delivery-Netz)', `Beim Aufruf von VertretungsFlow lädt der Browser Programmbibliotheken von unpkg.com; dabei wird die IP-Adresse der Lehrkraft übertragen (bis v1.1.0).`]);
        z.push(['Weitere Empfänger', 'Keine.']);
        return z;
    }

    // ---------- Dokumente ----------

    function vvt(a) {
        const avs = auftragsverarbeiter(a);
        const zeilen = [
            ['1', 'Verantwortlicher, Datenschutzbeauftragte/r',
                `${DSV.verantwortlicher(a)}\nvertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}\n\n**Datenschutzbeauftragte/r:** ${a.dsb_name ? a.dsb_name + ', ' : ''}${W(a, 'dsb_kontakt', 'Kontakt DSB')}`],
            ['', 'Bezeichnung der Verarbeitung', 'Meldung und Bearbeitung geplanter Abwesenheiten von Lehrkräften mit VertretungsFlow'],
            ['2', 'Zweck der Verarbeitung', 'Lehrkräfte melden geplante Abwesenheiten (z. B. Fortbildung, Exkursion, Prüfung); die betroffenen Unterrichtsstunden werden aus WebUntis ermittelt, die Lehrkraft ergänzt Vertretungshinweise; Genehmigung durch die Leitung und Übernahme in die Vertretungsplanung.\n\n'
                + `**Rechtsgrundlage:** ${rechtsgrundlage(a)}.`],
            ['3', 'Kategorien betroffener Personen und personenbezogener Daten',
                `**Betroffene:** ${BETROFFENE}.\n\n` + datenkategorien(a).map(([k, d]) => `**${k}:** ${d}`).join('\n\n')],
            ['4', 'Kategorien von Empfängern', empfaenger(a).map(([w, t]) => `**${w}:** ${t}`).join('\n\n')],
            ['5', 'Übermittlung in Drittländer', unpkg(a)
                ? `${L('Standort der Server von unpkg.com prüfen (Content-Delivery-Netz, ggf. außerhalb der EU); entfällt mit Update')}. Sonst keine.`
                : 'Keine.' + (a.website_betreiber === 'dienstleister' && a.hoster_eu !== 'ja' ? ' ' + L('Serverstandort des Webhosters prüfen') : '')],
            ['6', 'Löschfristen', loeschfristen(a).map(([w, f]) => `**${w}:** ${f}`).join('\n\n')],
            ['7', 'Technische und organisatorische Maßnahmen (Art. 32 DSGVO)', 'Ausführlich in der Anlage „Technische und organisatorische Maßnahmen“. Kurzfassung: Anmeldung über WordPress, Rollen mit abgestuften Rechten, signierte Verbindung zwischen WordPress und Server, verschlüsselte Übertragung (HTTPS), automatische Löschung, Datensicherung.'],
            ['8.1', 'Rechtmäßigkeit, Treu und Glauben, Transparenz', 'Rechtsgrundlage siehe Nr. 2. Die Beschäftigten werden mit dem Datenschutzhinweis für Beschäftigte informiert; ' + (a.personalrat === 'ja' ? 'Dienstvereinbarung mit dem Personalrat.' : L('Beteiligung des Personalrats'))],
            ['8.2', 'Zweckbindung', 'Die Daten dienen ausschließlich der Organisation von Vertretungen. Eine Auswertung zur Leistungs- oder Verhaltenskontrolle findet nicht statt.'],
            ['8.3', 'Datenminimierung', 'Aus WebUntis werden nur Fach, Klasse, Raum und Zeiten übernommen; keine Schülerdaten. '
                + (krank(a) ? L('Update einspielen: neuere Versionen kennen den Grund „Krank“ nicht mehr') : 'VertretungsFlow erfasst nur geplante Abwesenheiten; einen Grund „Krank“ gibt es nicht, Krankmeldungen laufen über den Dienstweg.')
                + (ja(a, 'atteste_erlaubt') ? '' : ' Ärztliche Bescheinigungen werden nicht hochgeladen.')],
            ['8.4', 'Richtigkeit', 'Die Lehrkraft erfasst ihre Angaben selbst und sieht den Bearbeitungsstand; Änderungen nach der Genehmigung werden den Beteiligten gemeldet.'],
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

    function hinweisBeschaeftigte(a) {
        const avs = auftragsverarbeiter(a);
        return [
            ...DSV.kopf('Datenschutzhinweise zu VertretungsFlow', 'Informationen nach Art. 13 DSGVO für Lehrkräfte und Beschäftigte', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Im Intranet bzw. auf der VertretungsFlow-Seite veröffentlichen und im Kollegium bekannt machen.' },
            { t: 'h2', text: '1. Verantwortlich' },
            { t: 'p', text: DSV.verantwortlicher(a) },
            { t: 'p', text: 'Die Schule wird durch die Schulleitung vertreten.' },
            { t: 'h2', text: '2. Datenschutzbeauftragte/r der Schule' },
            { t: 'p', text: W(a, 'dsb_kontakt', 'Kontakt DSB') },
            { t: 'h2', text: '3. Zweck und Rechtsgrundlage' },
            { t: 'p', text: 'Mit VertretungsFlow melden Sie geplante Abwesenheiten, damit die Schule Ihren Unterricht vertreten oder verlegen kann. Ihre Angaben werden nur dafür verwendet, nicht zur Leistungs- oder Verhaltenskontrolle.' },
            { t: 'p', text: `Rechtsgrundlage ist ${rechtsgrundlage(a)}.` },
            { t: 'p', text: '**Krankmeldungen gehören nicht in VertretungsFlow.** Melden Sie Erkrankungen wie bisher auf dem Dienstweg.' },
            { t: 'p', text: 'Bitte geben Sie in Begründungen, Nachrichten und Anhängen keine Angaben zu Ihrer Gesundheit oder zu Dritten an, die für die Vertretung nicht nötig sind.' + (ja(a, 'atteste_erlaubt') ? '' : ' Laden Sie keine ärztlichen Bescheinigungen hoch.') },
            { t: 'h2', text: '4. Welche Daten verarbeitet werden' },
            { t: 'ul', items: datenkategorien(a).map(([k, d]) => `**${k}:** ${d}`) },
            { t: 'p', text: 'Ihre Unterrichtsstunden im betroffenen Zeitraum liest VertretungsFlow aus WebUntis. An WebUntis werden keine Abwesenheiten übermittelt.' },
            { t: 'h2', text: '5. Wer die Daten sieht' },
            { t: 'ul', items: [
                'Sie selbst: Ihre eigenen Meldungen.',
                `Schulleitung, Vertretungsplanung${a.abteilungsleitung_rolle !== 'nein' ? ' und Abteilungsleitungen' : ''}: alle Meldungen der Schule mit Grund und Zeitraum${a.abteilungsleitung_rolle !== 'nein' ? ` (die Abteilungsleitungen bewusst schulweit, da viele Lehrkräfte in mehreren Abteilungen unterrichten)` : ''}.`,
                `Benachrichtigungen per E-Mail mit Ihrem Namen, ${alt(a) ? 'dem Grund und dem Zeitraum' : 'dem Zeitraum und einem Link (ohne Grund)'} gehen an die Vertretungsplanung und die Schulleitung` + (a.abteilungsleitung_rolle !== 'nein' ? ', ggf. an die Abteilungsleitungen' : '') + '.',
                ...avs.map((x) => `${x.name} (Auftragsverarbeiter): ${DSV.aufzaehlung(x.aufgaben)}.`),
                ...(unpkg(a) ? ['Beim Aufruf lädt Ihr Browser Programmbibliotheken vom Dienst unpkg.com; dieser erhält dabei Ihre IP-Adresse.'] : []),
            ] },
            { t: 'h2', text: '6. Speicherdauer' },
            { t: 'p', text: `Abwesenheiten werden ${tage(a, 'loeschfrist_tage', 90)} Tage nach ihrem Ende automatisch gelöscht, mit allen Nachrichten und Anhängen. Anhänge werden schon gelöscht, sobald die Vertretung eingetragen ist.${alt(a) ? '' : ` Ihr Benutzerdatensatz in VertretungsFlow wird ${tage(a, 'loeschfrist_tage', 90)} Tage nach Ihrer letzten Anmeldung gelöscht, sobald keine Meldung mehr auf Sie verweist.`} Aus Datensicherungen verschwinden die Daten nach höchstens ${tage(a, 'backup_tage', 30)} Tagen.` },
            { t: 'h2', text: '7. Ihre Rechte' },
            ...DSV.rechteBloecke(a, false),
            { t: 'p', text: 'Ihre Rechte gegenüber dem Personalrat und aus einer Dienstvereinbarung bleiben unberührt.' },
        ];
    }

    function tomDokument(a) {
        const zweiFaktor = { alle: 'für alle Konten', admin: 'für Administratoren und Leitungsrollen' }[a.zwei_faktor];
        const unbekannt = (id) => !a[id] || a[id] === 'unbekannt';
        const abschnitt = (titel, punkte) => [{ t: 'h3', text: titel }, { t: 'ul', items: punkte.filter(Boolean) }];
        const avs = auftragsverarbeiter(a);
        return [
            ...DSV.kopf('Technische und organisatorische Maßnahmen', 'VertretungsFlow – Anlage zum Verzeichnis von Verarbeitungstätigkeiten (Nr. 7) und Anlage 2 zu Auftragsverarbeitungsverträgen', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ` Die Maßnahmen der Software sind aus VertretungsFlow ${version(a)} belegt; Maßnahmen des Betreibers bitte mit ihm abgleichen.` },
            { t: 'h2', text: 'Vertraulichkeit (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Zutrittskontrolle', [a.server_standort || L('Standort des Servers und Sicherung des Raums')]),
            ...abschnitt('Zugangskontrolle', [
                'Anmeldung ausschließlich über das WordPress-Konto der Beschäftigten; VertretungsFlow speichert keine eigenen Passwörter.',
                zweiFaktor ? `Zwei-Faktor-Authentifizierung ${zweiFaktor}.` : '',
                'Der Server nimmt Anfragen nur vom WordPress-Server an, der sich mit einem geheimen Schlüssel ausweist; Begrenzung der Anfragen je Endpunkt.',
                alt(a) ? '' : 'Die Anfragen aus dem Browser an WordPress brauchen neben der Anmeldung ein gültiges Formular-Token (REST-Nonce, Schutz vor untergeschobenen Anfragen).',
                a.netzsegment === 'ja' ? 'Der Server ist per Firewall nur vom WordPress-Server erreichbar; die Datenbank ist nicht von außen erreichbar.' : L('Erreichbarkeit des Servers auf den WordPress-Server beschränken'),
            ]),
            ...abschnitt('Zugriffskontrolle', [
                'Rollen: Lehrkraft (nur eigene Meldungen), Abteilungsleitung (Genehmigung), Planung (Genehmigung und Eintragen), Admin. Rollen vergibt die WordPress-Administration.'
                    + (a.abteilungsleitung_rolle !== 'nein' ? ` Die Abteilungsleitungen sehen bewusst alle Meldungen der Schule: ${ABTEILUNG_BEGRUENDUNG}.` : ''),
                `Rollenvergabe: ${W(a, 'rollen_personen', 'Rollenvergabe')}`,
                'Anhänge werden unter zufälligen Dateinamen gespeichert und nur über die Anwendung an Berechtigte ausgeliefert; zugelassen sind PDF, JPG und PNG.',
            ]),
            { t: 'h2', text: 'Integrität (Art. 32 Abs. 1 Buchst. b DSGVO)' },
            ...abschnitt('Weitergabekontrolle', [
                'Verbindung zwischen Browser und WordPress verschlüsselt (HTTPS); zwischen WordPress und VertretungsFlow-Server über einen Reverse-Proxy mit HTTPS ' + L('bestätigen'),
                'Zugriff auf WebUntis nur lesend mit einem technischen Konto; Abwesenheiten werden nicht an WebUntis übermittelt.',
                a.mail_tls === 'ja' ? 'E-Mail-Versand verschlüsselt (SMTP mit TLS).' : L('E-Mail-Versand verschlüsselt einrichten (Port 465 oder 587)'),
            ]),
            ...abschnitt('Eingabekontrolle', [
                'Genehmigung, Ablehnung und Eintragung werden mit Person und Zeitpunkt gespeichert und protokolliert; Änderungen nach der Genehmigung werden den Beteiligten gemeldet.',
                'Hochladen und Löschen von Anhängen wird protokolliert.',
                alt(a) ? '' : 'Die Protokolle führen Personen nur als Benutzer-ID, ohne E-Mail-Adressen, Mail-Betreffzeilen und Dateinamen; bei geänderten Namen oder E-Mail-Adressen wird nur die Änderung festgehalten.',
            ]),
            { t: 'h2', text: 'Verfügbarkeit und Belastbarkeit (Art. 32 Abs. 1 Buchst. b und c DSGVO)' },
            ...abschnitt('Verfügbarkeitskontrolle', [
                `Datensicherung der Datenbank und der Anhänge ${a.backup_rhythmus || L('Rhythmus')}; Aufbewahrung ${tage(a, 'backup_tage', 30)} Tage${a.backup_verschluesselt === 'ja' ? ', verschlüsselt' : ''}.`,
                unbekannt('backup_verschluesselt') ? L('Verschlüsselung der Datensicherungen beim Betreiber erfragen') : '',
                'Container laufen ohne Administratorrechte; Updates durch den Betreiber.',
                'Bei einem Ausfall können Abwesenheiten weiterhin auf dem bisherigen Weg gemeldet werden.',
            ]),
            { t: 'h2', text: 'Überprüfung, Voreinstellungen, Auftragskontrolle, Verschlüsselung' },
            ...abschnitt('Datenschutz-Management', [
                'Verantwortlich ist die Schulleitung; die/der Datenschutzbeauftragte und der Personalrat werden bei Änderungen beteiligt.',
                'Jährliche Überprüfung der Rollenvergabe und dieser Maßnahmen sowie nach Updates.',
            ]),
            ...abschnitt('Umgang mit Sicherheitsvorfällen', [
                'Datenpannen meldet die Schule möglichst innerhalb von 72 Stunden dem Landesbeauftragten für den Datenschutz, mit Kopie an die/den DSB und die Schulaufsicht (VwV Nr. 1.10).',
                'Bei Verdacht auf Kompromittierung werden der geheime Schlüssel zwischen WordPress und Server sowie das WebUntis-Konto erneuert.',
            ]),
            ...abschnitt('Datenschutzfreundliche Voreinstellungen (Art. 25 Abs. 2 DSGVO)', [
                `Automatische Löschung von Abwesenheiten ${tage(a, 'loeschfrist_tage', 90)} Tage nach ihrem Ende; Anhänge schon beim Eintragen.`,
                'Aus WebUntis werden nur die für die Vertretung nötigen Stundenplandaten übernommen; keine Schülerdaten.',
                alt(a) ? 'Begründungen werden nicht per E-Mail versandt; Anhänge nie.' : 'E-Mails nennen weder Grund noch Begründung; Anhänge werden nie verschickt.',
                alt(a) ? '' : `Benutzerdatensätze werden ${tage(a, 'loeschfrist_tage', 90)} Tage nach der letzten Anmeldung automatisch gelöscht.`,
                alt(a) ? '' : 'Freitext- und Upload-Felder weisen darauf hin, dass Gesundheitsangaben und Atteste nicht hineingehören.',
            ]),
            ...abschnitt('Auftragskontrolle', [
                avs.length ? `Auftragsverarbeitungsverträge nach Art. 28 DSGVO mit: ${DSV.aufzaehlung(avs.map((x) => x.name))}.` : 'Keine Auftragsverarbeitung: Die Schule betreibt alle Komponenten selbst.',
            ]),
            ...abschnitt('Verschlüsselung (Art. 32 Abs. 1 Buchst. a DSGVO)', [
                'Transportverschlüsselung (HTTPS).',
                a.plattenverschluesselung === 'ja' ? 'Festplatten des Servers verschlüsselt.' : (unbekannt('plattenverschluesselung') ? L('Festplattenverschlüsselung beim Betreiber erfragen') : 'Datenbank und Anhänge liegen unverschlüsselt auf den Datenträgern; Schutz durch Zutritts- und Zugangskontrolle.'),
            ]),
        ];
    }

    function avvDokument(a) {
        return DSV.avvDokument(a, {
            verfahren: 'Abwesenheitsmeldungen mit VertretungsFlow',
            avs: auftragsverarbeiter(a),
            betroffene: BETROFFENE,
            zweck: 'Die Lehrkräfte der Schule melden mit der Software VertretungsFlow geplante Abwesenheiten; die Schule organisiert damit die Vertretung.',
            ohneAv: ['Nach Ihren Angaben betreibt die Schule Server, WordPress und Mailserver selbst, und kein Dienstleister hat Wartungszugang. Für VertretungsFlow ist daher **kein Auftragsverarbeitungsvertrag** erforderlich.'],
            kategorien: (av) => {
                const m = new Map([['Personendaten', ['Name, Rolle, WebUntis-Kürzel']], ['Kommunikationsdaten', ['dienstliche E-Mail-Adresse']]]);
                if (av.schluessel === 'mail') {
                    m.set('Inhaltsdaten', [(alt(a) ? 'Grund und Zeitraum' : 'Zeitraum') + ' der Abwesenheit, Rückfragen und Antworten im Wortlaut']);
                } else if (av.schluessel !== 'hoster') {
                    m.set('Arbeitszeitdaten', ['Abwesenheiten mit Zeitraum, Grund und Status; betroffene Unterrichtsstunden']);
                    m.set('Inhaltsdaten', ['Begründungen, Bemerkungen, Nachrichten, Anhänge']);
                    if (gesundheit(a)) m.set('Besondere Kategorien personenbezogener Daten nach Art. 9 Abs. 1 DSGVO', ['Gesundheit: Grund „Krank“' + (ja(a, 'atteste_erlaubt') ? ', ärztliche Bescheinigungen' : '')]);
                    m.set('Technische Daten', [alt(a) ? 'Protokolle (Zeitpunkt, Benutzer, Aktion)' : 'Protokolle (Zeitpunkt, Benutzer-ID, Aktion), letzte Anmeldung']);
                } else {
                    m.set('Zugangsdaten', ['WordPress-Benutzerkonten der Beschäftigten']);
                    m.set('Technische Daten', ['Zugriffsprotokolle des Webservers (IP-Adresse, Zeitpunkt)']);
                }
                return m;
            },
        });
    }

    function risiken(a) {
        const s = datenSchwere(a);
        const zweiFaktor = a.zwei_faktor || 'nein';
        const r = [
            {
                ereignis: 'Unbefugte Anmeldung mit einem fremden WordPress-Konto (erratenes oder abgegriffenes Passwort)',
                schaden: 'Einsicht in Abwesenheiten und Gründe der Kolleginnen und Kollegen (bei Leitungsrollen schulweit)',
                schwere: s, w0: 3,
                massnahmen: ['Persönliche Konten', zweiFaktor === 'alle' ? 'Zwei-Faktor-Authentifizierung für alle Konten' : (zweiFaktor === 'admin' ? 'Zwei-Faktor-Authentifizierung für Leitungsrollen' : '')].filter(Boolean),
                offen: zweiFaktor === 'alle' ? [] : ['Zwei-Faktor-Authentifizierung in WordPress für alle Konten (mindestens für Admin, Planung, Abteilungsleitung)'],
                w1: zweiFaktor === 'alle' ? 1 : (zweiFaktor === 'admin' ? 2 : 3),
            },
            {
                ereignis: `Einsicht ohne Zuständigkeit: ${a.abteilungsleitung_rolle !== 'nein' ? 'Abteilungsleitungen, ' : ''}Planung und Admins sehen alle Abwesenheiten der Schule mit Grund`,
                schaden: 'Gründe von Abwesenheiten werden mehr Personen bekannt als nötig',
                schwere: s, w0: a.abteilungsleitung_rolle !== 'nein' ? 4 : 3,
                massnahmen: ['Leitungsrollen nur an die zuständigen Personen vergeben', 'Verpflichtung auf Vertraulichkeit',
                    a.abteilungsleitung_rolle !== 'nein' ? `Schulweite Sicht der Abteilungsleitungen begründet: ${ABTEILUNG_BEGRUENDUNG}` : ''].filter(Boolean),
                offen: [a.abteilungsleitung_rolle !== 'nein' ? 'Rolle „Abteilungsleitung“ nur an Personen vergeben, die Vertretungen koordinieren' : '',
                    krank(a) ? 'Update auf v1.2.0 (Grund „Krank“ entfällt)' : ''].filter(Boolean),
                // bis v1.1.0 sehen die Leitungsrollen schulweit auch den Grund „Krank“
                w1: krank(a) && a.abteilungsleitung_rolle !== 'nein' ? 3 : 2,
            },
            alt(a) ? {
                ereignis: `Grund der Abwesenheit (z. B. „${krank(a) ? 'Krankheit' : 'Privat'}“) in E-Mails an mehrere Empfänger`,
                schaden: 'Offenlegung über Postfächer, Weiterleitungen, unverschlüsselten Versand',
                schwere: s, w0: 3,
                massnahmen: ['Nur dienstliche Adressen als Empfänger', 'Keine Begründungen und keine Anhänge in den Mails', a.mail_tls === 'ja' ? 'Verschlüsselter Versand (TLS)' : ''].filter(Boolean),
                offen: [a.mail_tls === 'ja' ? '' : 'Verschlüsselten Mailversand einrichten (Port 465/587)', 'Update auf v1.2.0 (E-Mails ohne Grund, Grund „Krank“ entfällt)'].filter(Boolean),
                w1: a.mail_tls === 'ja' ? 2 : 3,
            } : {
                ereignis: 'Name und Zeitraum der Abwesenheit sowie Rückfragen im Wortlaut in E-Mails an mehrere Empfänger',
                schaden: 'Offenlegung über Postfächer, Weiterleitungen, unverschlüsselten Versand',
                schwere: 2, w0: 2,
                massnahmen: ['Nur dienstliche Adressen als Empfänger', 'Kein Grund, keine Begründung und keine Anhänge in den Mails', 'Hinweis am Nachrichtenfeld: keine Gesundheitsangaben', a.mail_tls === 'ja' ? 'Verschlüsselter Versand (TLS)' : ''].filter(Boolean),
                offen: a.mail_tls === 'ja' ? [] : ['Verschlüsselten Mailversand einrichten (Port 465/587)'],
                w1: 1,
            },
            {
                ereignis: 'Angriff auf den VertretungsFlow-Server über das Netz (Schnittstelle ohne HTTPS, Port auf allen Netzwerkschnittstellen)',
                schaden: 'Abfluss aller gespeicherten Abwesenheiten und Anhänge',
                schwere: s, w0: 3,
                massnahmen: ['Anfragen nur mit geheimem Schlüssel des WordPress-Servers', 'Begrenzung der Anfragen', a.netzsegment === 'ja' ? 'Server per Firewall nur vom WordPress-Server erreichbar' : ''].filter(Boolean),
                offen: a.netzsegment === 'ja' ? [] : ['Server-Port per Firewall auf den WordPress-Server beschränken; Verbindung über HTTPS'],
                w1: a.netzsegment === 'ja' ? 2 : 3,
            },
            {
                ereignis: 'Auswertung von Abwesenheiten je Lehrkraft zur Leistungs- oder Verhaltenskontrolle',
                schaden: 'Unzulässige Kontrolle, Nachteile für Beschäftigte',
                schwere: 3, w0: 3,
                massnahmen: ['Keine Auswertungsfunktion je Lehrkraft in der Oberfläche', `Löschung nach ${tage(a, 'loeschfrist_tage', 90)} Tagen`, a.personalrat === 'ja' ? 'Dienstvereinbarung mit dem Personalrat' : ''].filter(Boolean),
                offen: a.personalrat === 'ja' ? [] : ['Personalrat beteiligen, Dienstvereinbarung (Zweck, Auswertungsverbot, Rollen)'],
                w1: a.personalrat === 'ja' ? 1 : 2,
            },
            {
                ereignis: 'Daten werden länger gespeichert als nötig (' + (alt(a) ? 'Benutzerkonten, ' : '') + 'Server-Protokolle ohne Rotation, Datensicherungen)',
                schaden: 'Unzulässige Speicherung; größere Datenmenge bei einem Vorfall',
                schwere: 2, w0: 3,
                massnahmen: [`Automatische Löschung der Abwesenheiten nach ${tage(a, 'loeschfrist_tage', 90)} Tagen`, a.log_tage ? `Log-Rotation (${a.log_tage} Tage)` : '',
                    alt(a) ? (ja(a, 'benutzer_bereinigung') ? 'Löschung der Konten ausgeschiedener Lehrkräfte' : '') : 'Automatische Löschung inaktiver Benutzer',
                    alt(a) ? '' : 'Protokolle ohne E-Mail-Adressen und Dateinamen'].filter(Boolean),
                offen: [a.log_tage ? '' : 'Log-Rotation des Docker-Logs einrichten', benutzerGeloescht(a) ? '' : 'Verfahren zum Löschen der Konten ausgeschiedener Lehrkräfte'].filter(Boolean),
                w1: a.log_tage && benutzerGeloescht(a) ? 1 : 2,
            },
            {
                ereignis: 'Lehrkräfte laden ärztliche Bescheinigungen oder Gesundheitsangaben hoch bzw. schreiben sie in Freitexte',
                schaden: 'Gesundheitsdaten im Werkzeug, für Leitungsrollen sichtbar',
                schwere: 4, w0: 3,
                massnahmen: ['Hinweis im Datenschutzhinweis für Beschäftigte', 'Anhänge werden beim Eintragen gelöscht', alt(a) ? '' : 'Hinweis an allen Freitext- und Upload-Feldern'].filter(Boolean),
                offen: alt(a) ? ['Kollegium informieren; Update auf v1.2.0 (Hinweis an Freitext- und Upload-Feldern)'] : ['Kollegium informieren'],
                w1: ja(a, 'atteste_erlaubt') ? 3 : 2,
            },
            ...(unpkg(a) ? [{
                ereignis: 'Übertragung der IP-Adresse an unpkg.com beim Laden der Programmbibliotheken',
                schaden: 'Dritter erfährt, wann eine Lehrkraft VertretungsFlow nutzt',
                schwere: 2, w0: 4,
                massnahmen: [],
                offen: ['Update einspielen: neuere Versionen liefern alle Programmteile selbst aus'],
                w1: 1,
            }] : []),
            {
                ereignis: 'Verlust oder Diebstahl von Festplatten oder Datensicherungen',
                schaden: 'Offenlegung aller gespeicherten Abwesenheiten',
                schwere: s, w0: 2,
                massnahmen: ['Zutrittsschutz des Serverraums', ja(a, 'plattenverschluesselung') ? 'Festplattenverschlüsselung' : '', ja(a, 'backup_verschluesselt') ? 'Verschlüsselte Datensicherungen' : ''].filter(Boolean),
                offen: [ja(a, 'plattenverschluesselung') ? '' : 'Festplatten verschlüsseln', ja(a, 'backup_verschluesselt') ? '' : 'Datensicherungen verschlüsseln'].filter(Boolean),
                w1: ja(a, 'plattenverschluesselung') && ja(a, 'backup_verschluesselt') ? 1 : 2,
            },
            {
                ereignis: 'Die Beschäftigten wissen nicht, wer ihre Angaben sieht',
                schaden: 'Mehr Angaben als nötig; Rechte werden nicht wahrgenommen',
                schwere: 2, w0: 3,
                massnahmen: ['Datenschutzhinweis für Beschäftigte'],
                offen: ['Datenschutzhinweis veröffentlichen und im Kollegium bekannt machen'],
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
            ...DSV.kopf('Datenschutz-Folgenabschätzung', 'Abwesenheitsmeldungen mit VertretungsFlow – nach Art. 35 DSGVO, gegliedert nach der Handreichung des Kultusministeriums', a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS + ' Die Bewertung ist ein begründeter Vorschlag aus Ihren Angaben; das DSFA-Team prüft und ändert sie.' },
            { t: 'h2', text: '1. Erforderlichkeit (Schwellwertanalyse)' },
            { t: 'p', text: 'Eine Datenschutz-Folgenabschätzung wird durchgeführt, weil' },
            { t: 'ul', items: [
                gesundheit(a) ? 'Gesundheitsdaten von Beschäftigten verarbeitet werden können (Grund „Krank“, Anhänge, Freitexte; Art. 9 DSGVO),' : 'in Freitexten und Anhängen Gesundheitsangaben nicht ausgeschlossen sind,',
                'Abwesenheiten je Lehrkraft gespeichert werden und damit eine Verhaltens- und Leistungskontrolle technisch möglich ist,',
                'mehrere Systeme beteiligt sind (WordPress, VertretungsFlow-Server, WebUntis, E-Mail).',
            ] },
            { t: 'h2', text: '2. DSFA-Team und Beteiligte' },
            { t: 'table', head: ['Rolle', 'Person / Stelle'], widths: [4, 6], rows: [
                ['Verantwortlich (Schulleitung)', a.schulleitung || L('Name')],
                ['Datenschutzbeauftragte/r (berät, Art. 35 Abs. 2 DSGVO)', a.dsb_name || L('Name')],
                ['Vertretungsplanung', L('Namen')],
                ['Technik (WordPress, Server)', L('Namen')],
                ...avs.map((x) => [`Auftragsverarbeiter (${x.aufgaben[0]})`, x.name]),
                ['Personalrat (Art. 35 Abs. 9 DSGVO, LPVG)', a.personalrat === 'ja' ? 'Dienstvereinbarung vom ' + L('Datum') : L('beteiligt am …')],
            ] },
            { t: 'h2', text: '3. Systematische Beschreibung der Verarbeitung' },
            { t: 'p', text: `**Zweck und Rechtsgrundlage:** Organisation von Vertretungen bei geplanten Abwesenheiten; ${rechtsgrundlage(a)}.` },
            { t: 'p', text: `**Betroffene:** ${BETROFFENE}.` },
            { t: 'table', head: ['Daten', 'Inhalt', 'Schwere'], widths: [2.5, 6, 1.5], rows: datenkategorien(a).map(([k, d, sw]) => [k, d, st(sw)]) },
            { t: 'p', text: '**Ablauf:**' },
            { t: 'ul', items: [
                'Die Lehrkraft meldet sich an WordPress an und erfasst die Abwesenheit; VertretungsFlow liest ihre Stunden aus WebUntis.',
                'Planung und Admins' + (a.abteilungsleitung_rolle !== 'nein' ? ' sowie optional die Abteilungsleitungen' : '') + ' erhalten eine E-Mail; eine berechtigte Person genehmigt oder lehnt ab.',
                'Die Vertretungsplanung trägt die Vertretung in WebUntis ein und markiert die Meldung als „eingetragen“; Anhänge werden gelöscht.',
                `${tage(a, 'loeschfrist_tage', 90)} Tage nach Ende der Abwesenheit wird die Meldung automatisch gelöscht.`,
            ] },
            { t: 'h2', text: '4. Notwendigkeit und Verhältnismäßigkeit' },
            { t: 'ul', items: [
                '**Erforderlichkeit:** Die Schule muss Vertretungen planen; die digitale Meldung ersetzt Papier und E-Mail und zeigt die betroffenen Stunden automatisch.',
                '**Datenminimierung:** ' + (krank(a) ? 'Die installierte Version bietet noch den Grund „Krank“ an; für die Vertretung genügt der Zeitraum. Update einspielen.' : 'Krankmeldungen laufen nicht über VertretungsFlow; die Software kennt keinen Grund „Krank“.') + ' Aus WebUntis werden keine Schülerdaten übernommen.',
                '**Zweckbindung:** keine Auswertung zur Leistungs- oder Verhaltenskontrolle' + (a.personalrat === 'ja' ? ' (Dienstvereinbarung).' : '.'),
                `**Speicherbegrenzung:** automatische Löschung nach ${tage(a, 'loeschfrist_tage', 90)} Tagen; Anhänge beim Eintragen.`,
                '**Transparenz:** Datenschutzhinweis für Beschäftigte.',
            ] },
            { t: 'h2', text: '5. Risikoquellen' },
            { t: 'ul', items: ['Angreifer aus dem Netz', 'Unbefugte Personen mit fremden Zugangsdaten', 'Berechtigte mit zu weiten Rechten', unpkg(a) ? 'Dienstleister und Drittanbieter (Webhoster, Mail, unpkg.com)' : 'Dienstleister (Webhoster, Mail)', 'Fehlbedienung und zu lange Aufbewahrung'] },
            ...DSV.dsfaRisikoBloecke(liste, 'jährlich zum Schuljahresbeginn sowie bei Updates von VertretungsFlow, neuen Rollen oder neuem Betreiber'),
        ];
    }

    function pruefliste(a) {
        const avs = auftragsverarbeiter(a);
        const offen = risiken(a).filter((x) => x.offen.length);
        const punkte = [
            `**Personalrat:** ${a.personalrat === 'ja' ? 'Dienstvereinbarung liegt vor.' : 'Vor Inbetriebnahme beteiligen (Mitbestimmung bei technischen Einrichtungen zur Verhaltens- und Leistungskontrolle, LPVG); Dienstvereinbarung mit Zweck, Rollen, Auswertungsverbot und Löschfrist.'}`,
            '**Datenschutz-Folgenabschätzung:** Entwurf im Dokument „Folgenabschätzung“ mit DSFA-Team, DSB und Personalrat prüfen und von der Schulleitung entscheiden lassen.' + (offen.length ? ` Offene Maßnahmen: ${offen.map((x) => x.nr).join(', ')}.` : ''),
            krank(a)
                ? '**Update:** Die installierte Version bietet noch den Grund „Krank“ an (Gesundheitsdatum, schulweit für Leitungsrollen sichtbar, in den E-Mails) und lädt Programmteile von unpkg.com (IP-Adresse an Dritte). Auf v1.2.0 aktualisieren (dort auch: E-Mails ohne Grund, Protokolle ohne E-Mail-Adressen, automatische Benutzerlöschung, CSRF-Schutz); bis dahin „Krank“ per Dienstanweisung untersagen.'
                : '**Kollegium informieren:** Krankmeldungen laufen weiter über den Dienstweg, nicht über VertretungsFlow. Ältere Einträge mit „Krank“ (aus v1.1.0) verschwinden mit der automatischen Löschung.',
            '**Datenschutzhinweis für Beschäftigte** veröffentlichen.',
            avs.length ? `**Verträge:** ${DSV.aufzaehlung(avs.map((x) => x.name))} – vor Inbetriebnahme abschließen.` : '',
            a.webuntis_av !== 'ja' ? '**WebUntis:** Prüfen, ob ein Auftragsverarbeitungsvertrag mit der Untis GmbH besteht (für WebUntis selbst; VertretungsFlow liest nur).' : '',
            a.zwei_faktor !== 'alle' ? '**Zwei-Faktor-Authentifizierung** in WordPress einrichten, mindestens für Leitungsrollen.' : '',
            a.netzsegment !== 'ja' ? '**Netz:** VertretungsFlow-Port per Firewall auf den WordPress-Server beschränken; Verbindung über HTTPS (Reverse-Proxy).' : '',
            a.mail_tls !== 'ja' ? '**Mailversand** verschlüsselt einrichten (SMTP-Port 465 oder 587).' : '',
            !a.log_tage ? '**Log-Rotation** für das Docker-Log einrichten (z. B. `max-size`/`max-file` im Logtreiber)' + (alt(a) ? '; die Protokolle enthalten Namen und E-Mail-Adressen.' : '.') : '',
            benutzerGeloescht(a) ? '' : '**Benutzerkonten** ausgeschiedener Lehrkräfte regelmäßig löschen; VertretungsFlow tut das bis v1.1.0 nicht selbst.',
            a.abteilungsleitung_rolle !== 'nein' ? '**Abteilungsleitungen** sehen alle Abwesenheiten der Schule. Das ist so gewollt (abteilungsübergreifende Koordination); im Kollegium und gegenüber dem Personalrat offenlegen.' : '',
        ].filter(Boolean);
        const software = alt(a) ? [
            'Grund „Krank“ (Gesundheitsdatum) und Laden von unpkg.com (in v1.2.0 behoben).',
            'Der Grund (z. B. „Privat“) steht in den Benachrichtigungs-Mails (in v1.2.0 behoben).',
            'Kein Hinweis an Freitext- und Upload-Feldern gegen Gesundheitsangaben (in v1.2.0 behoben).',
            'Protokolle enthalten E-Mail-Adressen, Betreffzeilen mit Namen und Dateinamen von Anhängen (in v1.2.0 behoben).',
            'Benutzerdatensätze werden nie gelöscht (in v1.2.0: automatisch nach Inaktivität).',
            'CSRF-Schwäche im WordPress-Proxy: Cookie-Anmeldung ohne REST-Nonce (in v1.2.0 behoben).',
        ] : [
            'Keine offenen Befunde aus dem Datenschutz-Audit. Die schulweite Sicht der Abteilungsleitungen ist eine dokumentierte Entscheidung (docs/DATENSCHUTZ.md im Repository); eine Beschränkung auf Abteilungen wäre ein neues, konfigurierbares Feature.',
        ];
        return [
            ...DSV.kopf('Prüfliste Datenschutz', 'VertretungsFlow – offene Punkte vor Inbetriebnahme', a),
            { t: 'ul', items: punkte },
            { t: 'h2', text: `Hinweise zur Software (VertretungsFlow ${version(a)})` },
            { t: 'p', text: alt(a) ? 'Diese Punkte kann die Schule nicht selbst beheben; sie betreffen die Entwicklung von VertretungsFlow:' : 'Stand der Entwicklung von VertretungsFlow:' },
            { t: 'ul', items: software },
        ];
    }

    DSV.registriere({
        id: 'vertretungsflow',
        name: 'VertretungsFlow – Abwesenheitsmeldungen',
        formulare: false,
        fragen,
        auftragsverarbeiter,
        risiken,
        dokumente: (a) => [
            { id: 'vvt', titel: 'Verzeichnis von Verarbeitungstätigkeiten', datei: 'VertretungsFlow-VVT', bloecke: vvt(a) },
            { id: 'art13', titel: 'Datenschutzhinweise für Beschäftigte', datei: 'VertretungsFlow-Datenschutzhinweise', bloecke: hinweisBeschaeftigte(a) },
            { id: 'tom', titel: 'Technische und organisatorische Maßnahmen', datei: 'VertretungsFlow-TOM', bloecke: tomDokument(a) },
            { id: 'dsfa', titel: 'Folgenabschätzung', datei: 'VertretungsFlow-DSFA', bloecke: dsfa(a) },
            { id: 'avv', titel: 'Auftragsverarbeitung', datei: 'VertretungsFlow-Auftragsverarbeitung', bloecke: avvDokument(a) },
            { id: 'pruefliste', titel: 'Prüfliste', datei: 'VertretungsFlow-Pruefliste', bloecke: pruefliste(a) },
        ],
    });
})(typeof window !== 'undefined' ? window : globalThis);
