// Dokumentbausteine, die mehrere Werkzeuge gleich aufbauen: Auftragsverarbeiter sammeln, Ausfüllhilfe für
// AV-Verträge, Risikoteil der Folgenabschätzung. Werkzeuge liefern nur ihre Inhalte.
(function (root) {
    'use strict';

    const DSV = root.DSV;
    const W = DSV.wert;
    const L = DSV.LUECKE;

    /** Zahl aus den Antworten oder Standardwert. */
    DSV.tage = (a, id, standard) => {
        const v = parseInt(a[id], 10);
        return Number.isFinite(v) ? v : standard;
    };

    /**
     * Sammelt Auftragsverarbeiter; Einträge mit gleichem Schlüssel werden zusammengefasst.
     * Schlüssel: 'traeger', 'backend', 'hoster', 'mail', 'wartung' (bestimmt Kategorien im Vertrag).
     */
    DSV.avSammler = (a) => {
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
        const traeger = (aufgabe, umfang) => hinzu('traeger', W(a, 'traeger_name', 'Schulträger'),
            W(a, 'traeger_anschrift', 'Anschrift des Schulträgers'), 'km-schultraeger', aufgabe, umfang);
        return { liste, hinzu, traeger };
    };

    /**
     * Betrieb von Server, Webserver, Mail und Fernwartung → Auftragsverarbeiter (gleiches Fragenschema in allen
     * Werkzeugen: backend_betreiber, website_betreiber, mail_betreiber, fernwartung …).
     * `weitere(sammler)` trägt werkzeugeigene Auftragsverarbeiter zuerst ein.
     */
    DSV.standardAuftragsverarbeiter = (a, t, weitere) => {
        const s = DSV.avSammler(a);
        if (weitere) weitere(s);
        const backendName = () => [W(a, 'backend_name', 'Name des Betreibers'), W(a, 'backend_anschrift', 'Anschrift des Betreibers')];
        if (a.backend_betreiber === 'schultraeger') s.traeger(t.backend, t.backendUmfang);
        if (a.backend_betreiber === 'medienzentrum') s.hinzu('backend', ...backendName(), 'km-schultraeger', t.backend, t.backendUmfang);
        if (a.backend_betreiber === 'dienstleister') s.hinzu('backend', ...backendName(), 'km-adv', t.backend, t.backendUmfang);

        const hoster = () => [W(a, 'hoster_name', 'Name des Webhosters'), W(a, 'hoster_anschrift', 'Anschrift des Webhosters')];
        if (a.website_betreiber === 'schultraeger') s.traeger(t.web, t.webUmfang);
        if (a.website_betreiber === 'dienstleister') s.hinzu('hoster', ...hoster(), 'km-adv', t.web, t.webUmfang);

        const mail = a.mail_betreiber === 'webserver' ? a.website_betreiber : a.mail_betreiber;
        if (mail === 'schultraeger') s.traeger(t.mail, t.mailUmfang);
        if (mail === 'dienstleister') {
            if (a.mail_betreiber === 'webserver') s.hinzu('hoster', ...hoster(), 'km-adv', t.mail, t.mailUmfang);
            else s.hinzu('mail', W(a, 'mail_anbieter', 'E-Mail-Anbieter'), '', 'km-adv', t.mail, t.mailUmfang);
        }
        if (a.fernwartung === 'ja') {
            s.hinzu('wartung', W(a, 'fernwartung_name', 'Wartungsdienstleister'), '', 'km-adv', t.wartung,
                'möglicher Zugriff auf alle gespeicherten Daten während der Wartung');
        }
        return s.liste;
    };

    const VORLAGE_NAME = { 'km-schultraeger': 'KM-Muster Schule–Schulträger (2025)', 'km-adv': 'KM-Vorlage ADV (2021)' };

    /**
     * Dokument „Auftragsverarbeitung: Prüfergebnis und Ausfüllhilfe“.
     * @param {object} o { verfahren, avs, betroffene, zweck, kategorien: (av) => Map<AVV-Kategorie, string[]>, ohneAv: [Text] }
     */
    DSV.avvDokument = (a, o) => {
        const bloecke = [
            ...DSV.kopf('Auftragsverarbeitung: Prüfergebnis und Ausfüllhilfe', o.verfahren, a),
            { t: 'note', text: DSV.ENTWURF_HINWEIS },
        ];
        if (!o.avs.length) {
            for (const t of o.ohneAv) bloecke.push({ t: 'p', text: t });
            return bloecke;
        }
        bloecke.push({ t: 'p', text: `Für das Verfahren „${o.verfahren}“ ist mit ${o.avs.length === 1 ? 'folgender Stelle' : 'folgenden Stellen'} ein Vertrag nach Art. 28 DSGVO zu schließen (VwV Nr. 1.14). Die Schule bleibt Verantwortliche.` });
        bloecke.push({ t: 'table', head: ['Auftragsverarbeiter', 'Aufgabe', 'Vorlage'], widths: [3, 5, 3],
            rows: o.avs.map((x) => [x.name, DSV.aufzaehlung(x.aufgaben), VORLAGE_NAME[x.vorlage]]) });
        bloecke.push({ t: 'h2', text: 'Vorlagen' });
        bloecke.push({ t: 'ul', items: [
            '**KM-Muster Schule–Schulträger (30.07.2025)** mit Anlagen 1–3: it.kultus-bw.de → Datenschutz an Schulen → Auftragsverarbeitungsvertrag Schule–Schulträger. Für Schulträger, Kreismedienzentren und kommunale Rechenzentren. Besteht schon ein solcher Vertrag, genügt eine Ergänzung der Nummern 1, 2 und 4.',
            '**KM-Vorlage ADV mit Anlage 1 (02/2021)** und Hinweise zur Verwendung: it.kultus-bw.de → Datenschutz an Schulen → Formulare. Für private Dienstleister. Viele Webhoster bieten eigene Verträge an; diese sind zulässig, wenn sie Art. 28 Abs. 3 DSGVO erfüllen.',
        ] });

        for (const av of o.avs) {
            const extern = av.schluessel === 'hoster' || av.schluessel === 'mail';
            bloecke.push(
                { t: 'pagebreak' },
                { t: 'h2', text: `Vertrag mit ${av.name}` },
                { t: 'p', text: `**Vorlage:** ${VORLAGE_NAME[av.vorlage]}` },
                { t: 'h3', text: 'Vertragsparteien' },
                { t: 'p', text: `**Auftraggeber:** ${W(a, 'schule_name', 'Name der Schule')}, ${W(a, 'schule_anschrift', 'Anschrift').replace(/\n/g, ', ')}, vertreten durch die Schulleitung${a.schulleitung ? ' (' + a.schulleitung + ')' : ''}` },
                { t: 'p', text: `**Auftragsverarbeiter:** ${av.name}${av.anschrift ? ', ' + av.anschrift.replace(/\n/g, ', ') : ''}` },
                { t: 'p', text: `**Datenschutzbeauftragte:** Schule: ${W(a, 'dsb_kontakt', 'Kontakt DSB').replace(/\n/g, ', ')}; Auftragsverarbeiter: ${av.schluessel === 'traeger' && a.traeger_dsb ? a.traeger_dsb : L('Kontakt DSB des Auftragsverarbeiters')}` },
                { t: 'h3', text: 'Nr. 1 Gegenstand (Dienst ergänzen)' },
                { t: 'ul', items: av.aufgaben.map((x) => `${x} für das Verfahren „${o.verfahren}“`) },
                { t: 'h3', text: 'Nr. 2 Art und Zweck der Verarbeitung' },
                { t: 'p', text: `${o.zweck} Der Auftragsverarbeiter übernimmt: ${DSV.aufzaehlung(av.aufgaben)}. Umfang: ${DSV.aufzaehlung(av.umfang)}. Die Daten werden ausschließlich auf Weisung der Schule verarbeitet; eine Auswertung für eigene Zwecke findet nicht statt.` },
                { t: 'p', text: `**Betroffene Personen:** ${o.betroffene}.` },
                { t: 'h3', text: 'Nr. 4 Kategorien personenbezogener Daten (ankreuzen und eintragen)' },
                { t: 'table', head: ['☒ Kategorie', 'Daten'], widths: [3, 7],
                    rows: [...o.kategorien(av).entries()].map(([k, d]) => ['☒ ' + k, d.join('; ')]) },
                { t: 'h3', text: 'Anlage 2 (TOM)' },
                { t: 'p', text: extern
                    ? 'Die TOM des Dienstleisters (Rechenzentrum, Zugang, Datensicherung) liefert dieser. Zusätzlich die Maßnahmen der Software aus dem Dokument „Technische und organisatorische Maßnahmen“ beifügen.'
                    : 'Dokument „Technische und organisatorische Maßnahmen“ beifügen; Raum-, Netz- und Sicherungsmaßnahmen mit dem Betreiber abgleichen.' },
                { t: 'h3', text: 'Anlage 3 (Subunternehmer)' },
                { t: 'p', text: a.subunternehmer ? a.subunternehmer : L('Subunternehmer beim Auftragsverarbeiter erfragen, sonst „keine“') },
            );
        }
        return bloecke;
    };

    /** Nummeriert Risiken und berechnet Risikostufen vor und nach den Maßnahmen. */
    DSV.risikenBewerten = (liste) =>
        liste.map((x, i) => ({ ...x, nr: 'R' + (i + 1), r0: DSV.risiko(x.schwere, x.w0), r1: DSV.risiko(x.schwere, x.w1) }));

    /** Abschnitte 6–8 und Anhang einer Folgenabschätzung aus bewerteten Risiken. */
    DSV.dsfaRisikoBloecke = (liste, ueberpruefung) => {
        const offen = liste.filter((x) => x.offen.length);
        const hochNachher = liste.filter((x) => x.r1 === 3);
        const hochOhneOffene = hochNachher.filter((x) => !x.offen.length);
        const bloecke = [
            { t: 'h2', text: '6. Risikobeurteilung' },
            { t: 'p', text: 'Schwere und Eintrittswahrscheinlichkeit in den Stufen 1 (vernachlässigbar) bis 4 (maximal); Risikobereich nach der Matrix im Anhang. „Vorher“ ohne, „nachher“ mit den Maßnahmen aus Abschnitt 7.' },
            { t: 'table', head: ['Nr.', 'Ereignis und möglicher Schaden', 'Schwere', 'Wahrsch. vorher', 'Risiko vorher', 'Wahrsch. nachher', 'Restrisiko'],
                widths: [0.7, 5.3, 1.3, 1.3, 1.3, 1.3, 1.3],
                rows: liste.map((x) => [x.nr, `**${x.ereignis}**\n${x.schaden}`, String(x.schwere), String(x.w0), DSV.RISIKO_NAME[x.r0],
                    String(x.w1) + (x.offen.length ? ' *' : ''), DSV.RISIKO_NAME[x.r1] + (x.offen.length ? ' *' : '')]) },
            ...(offen.length ? [{ t: 'small', text: '* gilt erst, wenn die offenen Maßnahmen aus Abschnitt 7 umgesetzt sind.' }] : []),
            { t: 'h2', text: '7. Abhilfemaßnahmen' },
            { t: 'table', head: ['Nr.', 'Umgesetzt', 'Noch umzusetzen (verantwortlich, bis)'], widths: [0.7, 5, 4.3],
                rows: liste.map((x) => [x.nr, x.massnahmen.length ? x.massnahmen.map((m) => '• ' + m).join('\n') : '–',
                    x.offen.length ? x.offen.map((m) => `• ${m} (${L('wer, bis wann')})`).join('\n') : '–']) },
            { t: 'h2', text: '8. Restrisiken und Ergebnis' },
        ];
        if (hochOhneOffene.length) {
            bloecke.push({ t: 'p', text: `**Ergebnis:** Auch mit den Maßnahmen bleibt ein hohes Risiko (${hochOhneOffene.map((x) => x.nr).join(', ')}). Vor Beginn der Verarbeitung ist der Landesbeauftragte für den Datenschutz zu konsultieren (Art. 36 DSGVO).` });
        } else if (offen.length) {
            bloecke.push({ t: 'p', text: `**Ergebnis:** Mit den umgesetzten und den noch offenen Maßnahmen verbleibt kein hohes Risiko. Die Verarbeitung darf erst in Betrieb gehen, wenn die offenen Maßnahmen umgesetzt sind${hochNachher.length ? ` – insbesondere ${hochNachher.map((x) => x.nr).join(', ')}, sonst bleibt ein hohes Risiko und die Aufsichtsbehörde ist zu konsultieren (Art. 36 DSGVO)` : ''}.` });
        } else {
            bloecke.push({ t: 'p', text: '**Ergebnis:** Mit den umgesetzten Maßnahmen verbleibt kein hohes Risiko. Eine Konsultation der Aufsichtsbehörde nach Art. 36 DSGVO ist nicht erforderlich.' });
        }
        bloecke.push(
            { t: 'p', text: `Verbleibende Risiken: ${liste.filter((x) => x.r1 === 2).map((x) => x.nr).join(', ') || 'keine'} im Bereich „Risiko“, ${liste.filter((x) => x.r1 === 1).map((x) => x.nr).join(', ') || 'keine'} gering. Die Schule trägt diese Restrisiken.` },
            { t: 'p', text: `**Stellungnahme der/des Datenschutzbeauftragten:** ${L('Stellungnahme, Datum')}` },
            { t: 'p', text: `**Entscheidung der Schulleitung:** ${L('Die Verarbeitung wird wie beschrieben durchgeführt / nach Umsetzung der Maßnahmen durchgeführt / nicht durchgeführt')}` },
            { t: 'p', text: '\n\n______________________________          ______________________________\nOrt, Datum                                              Schulleitung' },
            { t: 'p', text: `**Überprüfung:** ${ueberpruefung}.` },
            { t: 'h2', text: 'Anhang: Methode der Risikobewertung' },
            ...DSV.risikoMethodeBloecke(),
        );
        return bloecke;
    };
})(typeof window !== 'undefined' ? window : globalThis);
