// Fragen und Textbausteine, die für alle Werkzeuge der Suite gleich sind:
// Schule, Datenschutzbeauftragter, Schulträger, Rechtsgrundlagen nach VwV, Betroffenenrechte, Aufsichtsbehörde.
//
// Fragenschema: { id, frage, typ: 'text'|'textarea'|'zahl'|'ja-nein'|'auswahl', optionen?: [{wert, text}],
//                 hilfe?, standard?, wenn?: (antworten) => bool, pflicht? }
(function (root) {
    'use strict';

    const DSV = root.DSV = root.DSV || {};

    DSV.gemeinsameFragen = [
        {
            gruppe: 'Schule (Verantwortlicher)',
            fragen: [
                { id: 'schule_name', frage: 'Name der Schule', typ: 'text', pflicht: true },
                { id: 'schule_anschrift', frage: 'Anschrift', typ: 'textarea', pflicht: true, hilfe: 'Straße, PLZ Ort' },
                { id: 'schule_telefon', frage: 'Telefon', typ: 'text' },
                { id: 'schule_email', frage: 'E-Mail-Adresse der Schule', typ: 'text', pflicht: true },
                { id: 'schule_web', frage: 'Adresse der Homepage', typ: 'text', hilfe: 'z. B. https://www.meine-schule.de' },
                { id: 'schulleitung', frage: 'Schulleitung (Name, Amtsbezeichnung)', typ: 'text',
                    hilfe: 'Nur für Unterschriftszeilen und das interne Verzeichnis, nicht für die Homepage.' },
            ],
        },
        {
            gruppe: 'Datenschutzbeauftragte/r',
            fragen: [
                { id: 'dsb_kontakt', frage: 'Kontaktdaten der/des Datenschutzbeauftragten', typ: 'textarea', pflicht: true,
                    hilfe: 'VwV Nr. 1.11: Veröffentlicht werden die Kontaktdaten, nicht der Name. Am besten eine Funktionsadresse, z. B. datenschutz@meine-schule.de, und die Postanschrift.' },
                { id: 'dsb_name', frage: 'Name der/des Datenschutzbeauftragten (nur intern)', typ: 'text',
                    hilfe: 'Erscheint nur im Verzeichnis der Verarbeitungstätigkeiten und in Verträgen.' },
            ],
        },
        {
            gruppe: 'Schulträger',
            fragen: [
                { id: 'traeger_name', frage: 'Schulträger', typ: 'text', hilfe: 'z. B. Stadt Karlsruhe, Schul- und Sportamt' },
                { id: 'traeger_anschrift', frage: 'Anschrift des Schulträgers', typ: 'textarea' },
                { id: 'traeger_dsb', frage: 'Kontakt Datenschutzbeauftragte/r des Schulträgers', typ: 'text',
                    hilfe: 'Nur nötig, wenn der Schulträger etwas für die Schule betreibt (Auftragsverarbeitung).' },
            ],
        },
    ];

    // Anschrift seit 22.12.2025 (Umzug). Telefonnummer bewusst weggelassen, bis die neue bestätigt ist.
    DSV.LFDI = 'Der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Baden-Württemberg, '
        + 'Heilbronner Straße 35, 70191 Stuttgart, E-Mail poststelle@lfdi.bwl.de';

    DSV.RECHTSGRUNDLAGE_SCHULE = 'Art. 6 Abs. 1 Unterabs. 1 Buchst. e, Abs. 3 DSGVO in Verbindung mit § 4 LDSG und §§ 1, 115 Schulgesetz '
        + 'Baden-Württemberg (SchG) sowie der Verwaltungsvorschrift „Datenschutz an öffentlichen Schulen“ vom 4. Juli 2019';

    DSV.RECHTSGRUNDLAGE_EINWILLIGUNG = 'Art. 6 Abs. 1 Unterabs. 1 Buchst. a, Art. 7 DSGVO (Einwilligung; jederzeit mit Wirkung für die Zukunft widerrufbar)';

    /** Verantwortlicher als Textzeilen. */
    DSV.verantwortlicher = (a) => [
        DSV.wert(a, 'schule_name', 'Name der Schule'),
        DSV.wert(a, 'schule_anschrift', 'Anschrift der Schule'),
        [a.schule_telefon ? 'Telefon ' + a.schule_telefon : '', 'E-Mail ' + DSV.wert(a, 'schule_email', 'E-Mail der Schule')]
            .filter(Boolean).join(', '),
    ].join('\n');

    /** Abschnitt „Ihre Rechte“ (Art. 13 Abs. 2 Buchst. b–d DSGVO). */
    DSV.rechteBloecke = (a, mitEinwilligung) => [
        { t: 'p', text: 'Sie haben gegenüber der Schule das Recht auf' },
        {
            t: 'ul', items: [
                'Auskunft über die zu Ihnen gespeicherten Daten (Art. 15 DSGVO),',
                'Berichtigung unrichtiger Daten (Art. 16 DSGVO),',
                'Löschung (Art. 17 DSGVO) und Einschränkung der Verarbeitung (Art. 18 DSGVO), soweit keine Aufbewahrungspflicht entgegensteht,',
                'Widerspruch gegen die Verarbeitung aus Gründen, die sich aus Ihrer besonderen Situation ergeben (Art. 21 DSGVO).',
            ],
        },
        ...(mitEinwilligung ? [{
            t: 'p', text: 'Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3 DSGVO). '
                + 'Die Rechtmäßigkeit der bis dahin erfolgten Verarbeitung bleibt unberührt.',
        }] : []),
        { t: 'p', text: 'Wenden Sie sich dazu an die Schule oder an die Datenschutzbeauftragte bzw. den Datenschutzbeauftragten der Schule. '
            + 'Sie haben außerdem das Recht, sich bei der Aufsichtsbehörde zu beschweren (Art. 77 DSGVO):' },
        { t: 'p', text: DSV.LFDI },
    ];

    /** Kopf jedes Dokuments mit Stand und Hinweis auf Entwurf. */
    DSV.kopf = (titel, untertitel, a) => [
        { t: 'h1', text: titel },
        ...(untertitel ? [{ t: 'p', text: untertitel }] : []),
        { t: 'small', text: `${DSV.wert(a, 'schule_name', 'Name der Schule')} · Stand ${a._stand || DSV.datum(new Date())}` },
    ];

    DSV.ENTWURF_HINWEIS = 'Entwurf, erzeugt mit DSV-BW-Datenschutz. Gelb markierte Stellen ergänzen, orange Hinweise vor Gebrauch '
        + 'löschen. Die Schulleitung verantwortet den Inhalt; bitte mit der/dem Datenschutzbeauftragten abstimmen.';
})(typeof window !== 'undefined' ? window : globalThis);
