// Liest Formulare im SurveyJS-JSON-Format (wie sie der ondisos-Editor als JSON-Text zeigt) und ordnet
// die Felder Datenkategorien zu. Ergebnis fließt in VVT (Nr. 3), Art.-13-Hinweis und AVV (Nr. 4).
//
// Die Zuordnung ist heuristisch (Feldname und Titel). Sie ist ein Vorschlag: Die Schule prüft die Liste.
(function (root) {
    'use strict';

    const DSV = root.DSV = root.DSV || {};

    // Reihenfolge zählt: erste passende Regel gewinnt. `feld` prüft den Namen, `titel` den Titeltext.
    // avv: Kategorie im KM-Muster-AVV (Nr. 4), in die das Feld fällt.
    const KATEGORIEN = [
        { id: 'einwilligung', name: 'Einwilligungen und Bestätigungen', avv: 'Inhaltsdaten',
            feld: /^(consent_|confirm_|bestaetigung)|austausch|einwillig/i },
        { id: 'datei', name: 'Hochgeladene Dokumente (z. B. Zeugnisse, Verträge)', avv: 'Inhaltsdaten', typ: /^file$/ },
        { id: 'unterschrift', name: 'Unterschrift (Bild), Ort und Datum', avv: 'Bilddaten / Fotos',
            typ: /^signaturepad$/, feld: /unterschrift/i },
        { id: 'zeitpunkt', name: 'Zeitpunkt der Anmeldung', avv: 'Technische Daten', feld: /^anmeldung.?am$|^eingang/i },
        { id: 'religion', name: 'Religionszugehörigkeit, Teilnahme am Religionsunterricht', avv: 'Besondere Kategorien',
            feld: /relig|konfession/i, titel: /relig|konfession/i, art9: true, nachAufnahme: true },
        { id: 'sprache', name: 'Muttersprache, Verkehrssprache in der Familie', avv: 'Personendaten',
            feld: /muttersprache|verkehrssprache|familiensprache/i, titel: /muttersprache|verkehrssprache/i, nachAufnahme: true },
        { id: 'gesundheit', name: 'Gesundheitsangaben (z. B. Allergien, Behinderung, Förderbedarf)', avv: 'Besondere Kategorien',
            feld: /gesund|allerg|krank|behinder|medikament|foerder|förder|inklusion|sbbz/i,
            titel: /gesund|allerg|krank|behinder|medikament|förderbedarf|inklusion/i, art9: true },
        { id: 'herkunft', name: 'Staatsangehörigkeit, Geburtsland, Aufenthalt', avv: 'Personendaten',
            feld: /^land\d*$|staatsang|geburtsland|aufenthalt|laenger_als|vkl|herkunft|zuzug/i, titel: /staatsangeh|geburtsland/i },
        { id: 'sorgerecht', name: 'Sorgerecht und Aufenthalt des Kindes', avv: 'Personendaten',
            feld: /sorgerecht/i, titel: /sorgerecht/i },
        { id: 'erziehungsberechtigte', name: 'Erziehungsberechtigte: Name, Anschrift, Kontakt', avv: 'Personendaten',
            feld: /^erz\d|erziehungsber|eltern|mutter|vater/i },
        { id: 'betrieb', name: 'Ausbildungsbetrieb und Ausbildungsverhältnis', avv: 'Personendaten',
            feld: /^ausb|ausbildung|betrieb|umschulung|kammer/i },
        { id: 'leistung', name: 'Vorbildung, Zeugnisse, Noten, Prüfungen', avv: 'Leistungsdaten / Bewertungen',
            feld: /vorbildung|abschluss|zeugnis|note|pruefung|prüfung|schule$|^an_schule|abgebende|kindergarten|fremdsprach|ranking|gesellen|meister/i,
            titel: /zeugnis|abschluss|note|prüfung/i },
        { id: 'beruf', name: 'Berufstätigkeit und Werdegang', avv: 'Personendaten',
            feld: /beruf|taetigkeit|tätigkeit|fruehere|sonstige\d?_|^aktuell_/i },
        { id: 'kontakt', name: 'Kontaktdaten (Telefon, E-Mail)', avv: 'Kommunikationsdaten',
            feld: /mail|telefon|handy|mobil|^tel/i },
        { id: 'anschrift', name: 'Anschrift', avv: 'Personendaten',
            feld: /strasse|straße|hausn|^plz|^ort$|teilort|wohnort|anschrift/i },
        { id: 'person', name: 'Name, Vorname, Geschlecht, Geburtsdatum, Geburtsort', avv: 'Personendaten',
            feld: /^(name|vorname|rufname|nachname|geschlecht|anrede|geburt)/i },
        { id: 'freitext', name: 'Freitext (Anmerkungen)', avv: 'Inhaltsdaten', typ: /^comment$/, feld: /anmerk|bemerk|hinweis/i },
        { id: 'bildungsgang', name: 'Gewünschter Bildungsgang, Klasse, Kurs, Betreuung', avv: 'Planungs- und Steuerungsdaten',
            feld: /klasse|kurs|fachrichtung|beruf$|schulart|unterricht|betreuung|warteliste|teile|schwerpunkt|^_?ausbildungsberuf/i },
    ];

    // Ohne Inhalt: Layout, Berechnungen, Container.
    const OHNE_DATEN = new Set(['html', 'image', 'expression', 'panel', 'paneldynamic', 'page', 'flowpanel']);

    const titelText = (t) => {
        if (t === undefined || t === null) return '';
        if (typeof t === 'string') return t;
        return t.de || t.default || Object.values(t)[0] || '';
    };

    /** Alle Felder (rekursiv) einer Survey. */
    function felder(survey) {
        const out = [];
        const walk = (elemente, inDynamik) => {
            for (const e of elemente || []) {
                if (!e || typeof e !== 'object') continue;
                if (!OHNE_DATEN.has(e.type) && e.name) {
                    out.push({
                        name: String(e.name),
                        titel: titelText(e.title).replace(/<[^>]+>/g, '').trim(),
                        typ: String(e.type || ''),
                        pflicht: !!e.isRequired,
                        wiederholt: !!inDynamik,
                        sichtbar: e.visible !== false,
                    });
                }
                walk(e.elements, inDynamik);
                walk(e.templateElements, true);
            }
        };
        for (const p of survey.pages || []) walk(p.elements, false);
        walk(survey.elements, false);
        return out;
    }

    function kategorie(feld) {
        for (const k of KATEGORIEN) {
            const typTrifft = k.typ && k.typ.test(feld.typ);
            const feldTrifft = k.feld && k.feld.test(feld.name);
            const titelTrifft = k.titel && k.titel.test(feld.titel);
            if (typTrifft || feldTrifft || titelTrifft) return k;
        }
        return null;
    }

    /** Akzeptiert reines SurveyJS-JSON oder Hüllen wie {survey: …} / {survey_json: "…"}. */
    function lese(eingabe) {
        let j = typeof eingabe === 'string' ? JSON.parse(eingabe) : eingabe;
        for (const schluessel of ['survey', 'survey_json', 'json']) {
            if (j && j[schluessel] && !j.pages && !j.elements) {
                j = typeof j[schluessel] === 'string' ? JSON.parse(j[schluessel]) : j[schluessel];
            }
        }
        if (!j || (!Array.isArray(j.pages) && !Array.isArray(j.elements))) {
            throw new Error('Kein SurveyJS-Formular: „pages“ oder „elements“ fehlt.');
        }
        return j;
    }

    /**
     * Analysiert ein oder mehrere Formulare.
     * @param {Array<{bezeichnung: string, json: object|string}>} formulare
     */
    DSV.analysiereFormulare = (formulare) => {
        const kategorien = new Map();
        const unzugeordnet = [];
        const warnungen = [];
        const proFormular = [];

        for (const f of formulare) {
            const survey = lese(f.json);
            const titel = f.bezeichnung || titelText(survey.title) || 'Formular';
            const liste = felder(survey);
            proFormular.push({ titel, anzahl: liste.length });

            for (const feld of liste) {
                const k = kategorie(feld);
                if (!k) {
                    unzugeordnet.push({ formular: titel, ...feld });
                    continue;
                }
                if (!kategorien.has(k.id)) kategorien.set(k.id, { ...k, felder: [] });
                kategorien.get(k.id).felder.push({ formular: titel, ...feld });

                if (k.nachAufnahme) {
                    warnungen.push({
                        art: 'vwv-1.4',
                        formular: titel,
                        feld: feld.name,
                        text: `„${feld.titel || feld.name}“ (${titel}${feld.pflicht ? ', Pflichtfeld' : ''}): Religion und Verkehrssprache `
                            + 'dürfen nach VwV Nr. 1.4 erst nach der tatsächlichen Aufnahme erhoben werden. Feld aus der Anmeldung entfernen '
                            + 'oder in den Aufnahmebogen nach der Zusage verschieben.',
                    });
                } else if (k.art9) {
                    warnungen.push({
                        art: 'art9',
                        formular: titel,
                        feld: feld.name,
                        text: `„${feld.titel || feld.name}“ (${titel}): besondere Kategorie nach Art. 9 DSGVO. Nur erheben, wenn für `
                            + 'die Aufnahmeentscheidung erforderlich oder mit ausdrücklicher Einwilligung; Datenschutz-Folgenabschätzung beachten.',
                    });
                }
            }
            if (/ranking|anmeldenote|punkte/i.test(JSON.stringify(survey))) {
                warnungen.push({
                    art: 'art22',
                    formular: titel,
                    text: `${titel}: Das Formular berechnet eine Rangfolge oder Note. Die Aufnahmeentscheidung muss eine Person treffen `
                        + '(Art. 22 DSGVO); im Datenschutzhinweis erwähnen, dass die Berechnung nur der Vorsortierung dient.',
                });
            }
            if (!liste.some((x) => /^consent_/i.test(x.name))) {
                warnungen.push({
                    art: 'hinweis-fehlt',
                    formular: titel,
                    text: `${titel}: Kein Feld „consent_…“ gefunden. Der Datenschutzhinweis muss vor dem Absenden verlinkt sein (VwV Nr. 1.2).`,
                });
            }
        }

        return {
            formulare: proFormular,
            kategorien: [...kategorien.values()].sort((a, b) => KATEGORIEN.indexOf(KATEGORIEN.find((k) => k.id === a.id))
                - KATEGORIEN.indexOf(KATEGORIEN.find((k) => k.id === b.id))),
            unzugeordnet,
            warnungen,
            hat: (id) => kategorien.has(id),
        };
    };

    /** Annahme ohne hochgeladene Formulare: Felder der ondisos-Standardvorlage „schueleranmeldung“. */
    DSV.standardKategorien = ['person', 'anschrift', 'kontakt', 'erziehungsberechtigte', 'leistung', 'bildungsgang', 'freitext', 'einwilligung'];

    DSV.KATEGORIEN = KATEGORIEN;
    DSV._intern = Object.assign(DSV._intern || {}, { felder, kategorie, lese });
})(typeof window !== 'undefined' ? window : globalThis);
