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

    // Beschäftigtendaten (Lehrkräfte, Verwaltung). Vor Veröffentlichung mit DSB prüfen (README).
    DSV.RECHTSGRUNDLAGE_BESCHAEFTIGTE = 'Art. 6 Abs. 1 Unterabs. 1 Buchst. c und e, Art. 88 DSGVO in Verbindung mit § 15 LDSG '
        + '(Datenverarbeitung bei Dienst- und Arbeitsverhältnissen), soweit dies für die Organisation des Unterrichts und der Vertretungen erforderlich ist';

    DSV.RECHTSGRUNDLAGE_BESCHAEFTIGTE_GESUNDHEIT = 'Art. 9 Abs. 2 Buchst. b DSGVO in Verbindung mit § 15 LDSG';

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

    // ---------- Risikobewertung nach „Hinweise zur Risikoanalyse“ des KM (04/2019) ----------
    // Stufen 1–4 für Schwere und Eintrittswahrscheinlichkeit; Matrix aus der Grafik S. 3 (nach BayLDA/ISO 29134).

    DSV.STUFEN = ['', 'vernachlässigbar', 'begrenzt', 'wesentlich', 'maximal'];
    DSV.SCHWERE_TEXT = ['', 'kleine Unannehmlichkeiten', 'größere Unannehmlichkeiten', 'wesentliche Folgen', 'wesentliche und/oder irreversible Folgen'];
    DSV.WAHRSCHEINLICHKEIT_TEXT = ['', 'fast unmöglich', 'mit gewissem Aufwand machbar', 'mit geringem Aufwand machbar', 'einfach'];
    DSV.RISIKO_NAME = ['', 'gering', 'Risiko', 'hoch'];

    // MATRIX[schwere][wahrscheinlichkeit] → 1 gering, 2 Risiko, 3 hoch
    const MATRIX = [
        [],
        [0, 1, 1, 2, 2],
        [0, 1, 2, 2, 2],
        [0, 2, 2, 2, 3],
        [0, 2, 2, 3, 3],
    ];

    /** Risikostufe (1 gering, 2 Risiko, 3 hoch) aus Schwere und Eintrittswahrscheinlichkeit (je 1–4). */
    DSV.risiko = (schwere, wahrscheinlichkeit) => {
        const s = Math.min(4, Math.max(1, schwere));
        const w = Math.min(4, Math.max(1, wahrscheinlichkeit));
        return MATRIX[s][w];
    };

    /** Schwere nach Datenart, wie sie die KM-Hinweise vorbelegen. */
    DSV.SCHWERE_NACH_KATEGORIE = {
        religion: 4, gesundheit: 4, sprache: 4, herkunft: 4,
        leistung: 3, beruf: 3, sorgerecht: 3, datei: 3,
        anschrift: 2, kontakt: 2, erziehungsberechtigte: 2, betrieb: 2, unterschrift: 2, freitext: 2,
        person: 1, bildungsgang: 1, einwilligung: 1, zeitpunkt: 1,
    };

    /** Methode als Dokumentblöcke (Anhang jeder DSFA). */
    DSV.risikoMethodeBloecke = () => [
        { t: 'p', text: 'Die Bewertung folgt den „Hinweisen zur Risikoanalyse“ des Kultusministeriums (Stand 04/2019): Für jedes Ereignis werden die Schwere des möglichen Schadens und die Eintrittswahrscheinlichkeit in vier Stufen geschätzt und über die Matrix einem Risikobereich zugeordnet. Die Schwere richtet sich nach der Datenart, wie sie die Hinweise vorbelegen (z. B. Name: vernachlässigbar; Anschrift, Kontaktdaten: begrenzt; Noten und Leistungsdaten: wesentlich; Religionszugehörigkeit, Herkunftsland, Verkehrssprache, Gesundheit: maximal).' },
        { t: 'table', head: ['Stufe', 'Schwere des Schadens', 'Eintrittswahrscheinlichkeit'], widths: [2, 4, 4],
            rows: [1, 2, 3, 4].map((i) => [`${i} ${DSV.STUFEN[i]}`, DSV.SCHWERE_TEXT[i], DSV.WAHRSCHEINLICHKEIT_TEXT[i]]) },
        { t: 'table', head: ['Schwere \\ Wahrscheinlichkeit', '1', '2', '3', '4'], widths: [3, 1.5, 1.5, 1.5, 1.5],
            rows: [4, 3, 2, 1].map((s) => [`${s} ${DSV.STUFEN[s]}`, ...[1, 2, 3, 4].map((w) => DSV.RISIKO_NAME[DSV.risiko(s, w)])]) },
        { t: 'p', text: 'Bleibt nach den Maßnahmen ein hohes Risiko, muss die Schule vor Beginn der Verarbeitung die Aufsichtsbehörde konsultieren (Art. 36 DSGVO, VwV Nr. 1.9).' },
    ];

    DSV.ENTWURF_HINWEIS = 'Entwurf, erzeugt mit DSV-BW-Datenschutz. Gelb markierte Stellen ergänzen, orange Hinweise vor Gebrauch '
        + 'löschen. Die Schulleitung verantwortet den Inhalt; bitte mit der/dem Datenschutzbeauftragten abstimmen.';
})(typeof window !== 'undefined' ? window : globalThis);
