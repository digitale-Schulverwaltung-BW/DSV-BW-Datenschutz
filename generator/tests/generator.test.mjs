// node --test "generator/tests/*.test.mjs"   (Node 22+, keine Pakete)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { inflateRawSync } from 'node:zlib';

const require = createRequire(import.meta.url);
for (const f of ['core', 'docx', 'survey-analyse', 'gemeinsam', 'bausteine', 'werkzeuge/ondisos', 'werkzeuge/vertretungsflow']) require(`../js/${f}.js`);
const DSV = globalThis.DSV;
const ondisos = DSV.werkzeuge.ondisos;

const survey = (elemente) => JSON.stringify({ pages: [{ name: 'p1', elements: elemente }] });
const text = (bloecke) => DSV.alsText(bloecke);
const dok = (a, analyse, id) => ondisos.dokumente(a, analyse).find((d) => d.id === id).bloecke;

/** Liest die Einträge eines unkomprimierten ZIP (nur für die Tests). */
function entpacke(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const out = {};
    let p = 0;
    while (dv.getUint32(p, true) === 0x04034b50) {
        const methode = dv.getUint16(p + 8, true);
        const crc = dv.getUint32(p + 14, true);
        const groesse = dv.getUint32(p + 18, true);
        const nl = dv.getUint16(p + 26, true);
        const el = dv.getUint16(p + 28, true);
        const name = new TextDecoder().decode(bytes.subarray(p + 30, p + 30 + nl));
        let daten = bytes.subarray(p + 30 + nl + el, p + 30 + nl + el + groesse);
        if (methode === 8) daten = inflateRawSync(daten);
        out[name] = { text: new TextDecoder().decode(daten), crc, crcIst: DSV._intern.crc32(daten) };
        p += 30 + nl + el + groesse;
    }
    return out;
}

test('crc32 stimmt mit dem Referenzwert überein', () => {
    assert.equal(DSV._intern.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
});

test('docx enthält alle Pflichtteile mit korrekten Prüfsummen', () => {
    const z = entpacke(DSV.docx([{ t: 'p', text: 'Hallo' }], { titel: 'T', fusszeile: 'F' }));
    for (const teil of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'word/numbering.xml', 'word/footer1.xml']) {
        assert.ok(z[teil], teil);
        assert.equal(z[teil].crc, z[teil].crcIst, teil);
    }
});

test('docx maskiert Sonderzeichen aus Antworten', () => {
    const z = entpacke(DSV.docx([{ t: 'p', text: 'A & B <script>' }]));
    assert.match(z['word/document.xml'].text, /A &amp; B &lt;script&gt;/);
});

test('Lücken werden im Word-Dokument gelb markiert', () => {
    const z = entpacke(DSV.docx([{ t: 'p', text: DSV.LUECKE('fehlt') }]));
    assert.match(z['word/document.xml'].text, /<w:highlight w:val="yellow"\/><\/w:rPr><w:t xml:space="preserve">\[fehlt\]/);
});

test('HTML-Vorschau maskiert Eingaben', () => {
    assert.equal(DSV.alsHtml([{ t: 'p', text: '<img onerror=x>' }]), '<p>&lt;img onerror=x&gt;</p>');
});

test('Analyse ordnet Religion zu und warnt nach VwV Nr. 1.4', () => {
    const a = DSV.analysiereFormulare([{ bezeichnung: 'GS', json: survey([{ type: 'dropdown', name: 'Religion', title: 'Konfession', isRequired: true }]) }]);
    assert.ok(a.hat('religion'));
    assert.ok(a.warnungen.some((w) => w.art === 'vwv-1.4' && /Pflichtfeld/.test(w.text)));
});

test('Analyse ordnet Uploads vor Zeugnis-Namen den Dokumenten zu', () => {
    const a = DSV.analysiereFormulare([{ bezeichnung: 'M', json: survey([{ type: 'file', name: 'Upload_Berufsschulzeugnis' }]) }]);
    assert.ok(a.hat('datei'));
    assert.ok(!a.hat('leistung'));
});

test('Analyse findet Felder in Panels und dynamischen Panels', () => {
    const a = DSV.analysiereFormulare([{ bezeichnung: 'X', json: survey([
        { type: 'panel', name: 'p', elements: [{ type: 'text', name: 'Erz1Name' }] },
        { type: 'paneldynamic', name: 'd', templateElements: [{ type: 'text', name: 'Beruf_als' }] },
    ]) }]);
    assert.ok(a.hat('erziehungsberechtigte'));
    assert.ok(a.hat('beruf'));
});

test('Analyse meldet fehlenden Datenschutzhinweis', () => {
    const a = DSV.analysiereFormulare([{ bezeichnung: 'X', json: survey([{ type: 'text', name: 'Name' }]) }]);
    assert.ok(a.warnungen.some((w) => w.art === 'hinweis-fehlt'));
});

test('Analyse akzeptiert eine Hülle mit survey_json als Text', () => {
    const a = DSV.analysiereFormulare([{ bezeichnung: 'X', json: JSON.stringify({ survey_json: survey([{ type: 'text', name: 'Name' }]) }) }]);
    assert.ok(a.hat('person'));
});

test('Analyse lehnt Nicht-Formulare ab', () => {
    assert.throws(() => DSV.analysiereFormulare([{ bezeichnung: 'X', json: '{"a":1}' }]), /pages/);
});

test('Schule betreibt alles selbst: keine Auftragsverarbeitung', () => {
    const avs = ondisos.auftragsverarbeiter({ backend_betreiber: 'schule', website_betreiber: 'schule', mail_betreiber: 'webserver', fernwartung: 'nein' });
    assert.equal(avs.length, 0);
});

test('Schulträger mit Server und Website ergibt einen Vertrag mit beiden Aufgaben', () => {
    const avs = ondisos.auftragsverarbeiter({ backend_betreiber: 'schultraeger', website_betreiber: 'schultraeger', mail_betreiber: 'webserver', traeger_name: 'Stadt X' });
    assert.equal(avs.length, 1);
    assert.equal(avs[0].vorlage, 'km-schultraeger');
    assert.equal(avs[0].aufgaben.length, 3);
});

test('Mail über den Webhoster landet beim Vertrag mit dem Hoster', () => {
    const avs = ondisos.auftragsverarbeiter({ backend_betreiber: 'schule', website_betreiber: 'dienstleister', hoster_name: 'H GmbH', mail_betreiber: 'webserver' });
    assert.equal(avs.length, 1);
    assert.equal(avs[0].vorlage, 'km-adv');
    assert.match(avs[0].aufgaben.join(' '), /Benachrichtigungs-E-Mails/);
});

test('Fernwartung ist eine eigene Auftragsverarbeitung', () => {
    const avs = ondisos.auftragsverarbeiter({ backend_betreiber: 'schule', website_betreiber: 'schule', mail_betreiber: 'schule', fernwartung: 'ja', fernwartung_name: 'IT M' });
    assert.deepEqual(avs.map((x) => x.name), ['IT M']);
});

test('Nominatim erscheint als Drittlandübermittlung im Verzeichnis', () => {
    assert.match(text(dok({ nominatim: 'ja' }, null, 'vvt')), /Vereinigtes Königreich/);
    assert.doesNotMatch(text(dok({ nominatim: 'nein' }, null, 'vvt')), /Vereinigtes Königreich/);
});

test('Löschfrist im Hinweis folgt der Einstellung AUTO_EXPUNGE_DAYS', () => {
    assert.match(text(dok({ auto_expunge_tage: '30' }, null, 'art13')), /spätestens 30 Tage danach/);
});

test('WordPress-Variante nennt kein Sitzungscookie', () => {
    assert.doesNotMatch(text(dok({ frontend_art: 'wordpress' }, null, 'homepage')), /Sitzungscookie/);
    assert.match(text(dok({ frontend_art: 'standalone' }, null, 'homepage')), /Sitzungscookie/);
});

test('Fehlende Angaben bleiben als Lücke sichtbar', () => {
    assert.match(text(dok({}, null, 'art13')), /\[Name der Schule\]/);
});

test('Prüfliste übernimmt die Warnungen der Formularanalyse', () => {
    const analyse = DSV.analysiereFormulare([{ bezeichnung: 'GS', json: survey([{ type: 'dropdown', name: 'Muttersprache' }]) }]);
    assert.match(text(dok({}, analyse, 'pruefliste')), /VwV Nr\. 1\.4/);
});

test('Ohne Formulare weist die Prüfliste auf die Standardannahme hin', () => {
    assert.match(text(dok({}, null, 'pruefliste')), /Formulare nicht ausgewertet/);
});

test('Alle Dokumente lassen sich als docx erzeugen', () => {
    for (const d of ondisos.dokumente({ backend_betreiber: 'dienstleister', website_betreiber: 'dienstleister', mail_betreiber: 'dienstleister', fernwartung: 'ja' }, null)) {
        assert.ok(DSV.docx(d.bloecke, { titel: d.titel }).length > 1000, d.id);
    }
});

test('Beschwerderecht nennt die aktuelle Anschrift des LfDI', () => {
    assert.match(text(dok({}, null, 'art13')), /Heilbronner Straße 35, 70191 Stuttgart/);
});

const SICHER = {
    backend_betreiber: 'schule', website_betreiber: 'schule', mail_betreiber: 'schule', login: 'ja', zwei_faktor: 'alle',
    netzsegment: 'ja', mail_tls: 'ja', plattenverschluesselung: 'ja', backup_verschluesselt: 'ja', virenscan: 'ja', loeschroutine: 'ja',
};

test('Risikomatrix entspricht den KM-Hinweisen zur Risikoanalyse', () => {
    assert.equal(DSV.risiko(1, 1), 1);
    assert.equal(DSV.risiko(2, 1), 1);
    assert.equal(DSV.risiko(2, 2), 2);
    assert.equal(DSV.risiko(3, 4), 3);
    assert.equal(DSV.risiko(4, 3), 3);
    assert.equal(DSV.risiko(4, 2), 2);
});

test('Religion im Formular ergibt ein hohes Risiko mit offener Maßnahme', () => {
    const analyse = DSV.analysiereFormulare([{ bezeichnung: 'GS', json: survey([{ type: 'checkbox', name: 'consent_DatenschutzOk' }, { type: 'dropdown', name: 'Religion' }]) }]);
    const r = ondisos.risiken(SICHER, analyse).find((x) => /VwV Nr\. 1\.4/.test(x.ereignis));
    assert.equal(r.r0, 3);
    assert.equal(r.offen.length, 1);
});

test('Religion im Formular hebt die Schwere aller Vertraulichkeitsrisiken auf maximal', () => {
    const analyse = DSV.analysiereFormulare([{ bezeichnung: 'GS', json: survey([{ type: 'dropdown', name: 'Religion' }]) }]);
    assert.equal(ondisos.risiken(SICHER, analyse)[0].schwere, 4);
});

test('Ohne Login bleibt der Zugriff auf die Oberfläche ein offenes Risiko', () => {
    const r = ondisos.risiken({ ...SICHER, login: 'nein' }, null)[1];
    assert.equal(r.w1, 3);
    assert.match(r.offen.join(), /Login/);
});

test('Gut abgesicherter Betrieb braucht keine Konsultation der Aufsichtsbehörde', () => {
    const t = text(dok(SICHER, null, 'dsfa'));
    assert.match(t, /Konsultation der Aufsichtsbehörde nach Art\. 36 DSGVO ist nicht erforderlich/);
});

test('Offene Maßnahmen verschieben die Inbetriebnahme', () => {
    assert.match(text(dok({ ...SICHER, mail_tls: 'nein' }, null, 'dsfa')), /erst in Betrieb gehen, wenn die offenen Maßnahmen umgesetzt sind/);
});

test('DSFA enthält die Risikomatrix als Anhang', () => {
    assert.match(text(dok(SICHER, null, 'dsfa')), /Anhang: Methode der Risikobewertung/);
});
