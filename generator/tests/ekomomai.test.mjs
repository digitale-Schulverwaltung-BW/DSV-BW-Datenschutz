// node --test "generator/tests/*.test.mjs"   (Node 22+, keine Pakete)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
for (const f of ['core', 'docx', 'survey-analyse', 'gemeinsam', 'bausteine', 'werkzeuge/ekomomai']) require(`../js/${f}.js`);
const DSV = globalThis.DSV;
const ek = DSV.werkzeuge.ekomomai;

const SICHER = {
    schule_name: 'Musterschule', website_betreiber: 'schule', backend_betreiber: 'schule', gleicher_server: 'ja',
    netzsegment: 'ja', personenkreis: 'neu', csv_minimal: 'ja', loeschung_tage: '7', log_tage: '7',
    backup_csv: 'nein', qr_lokal: 'ja', hinweis_ort: 'Aushang neben dem QR-Code',
};
const text = (a, id) => DSV.alsText(ek.dokumente(a).find((d) => d.id === id).bloecke);

test('E-komo-mai liefert alle Dokumente und braucht keine Formulare', () => {
    assert.equal(ek.formulare, false);
    assert.deepEqual(ek.dokumente(SICHER).map((d) => d.id), ['vvt', 'art13', 'tom', 'dsfa', 'avv', 'pruefliste']);
});

test('Rechtsgrundlage ist Art. 6 Abs. 1 Buchst. e, keine Einwilligung', () => {
    assert.match(text(SICHER, 'vvt'), /Buchst\. e/);
    assert.doesNotMatch(text(SICHER, 'art13'), /Einwilligung/);
});

test('DSFA wegen Minderjähriger, ohne hohes Risiko', () => {
    const t = text(SICHER, 'dsfa');
    assert.match(t, /Minderjähriger.*VwV Nr\. 1\.9\.1/);
    assert.ok(ek.risiken({}).every((r) => r.r1 < 3));
    assert.doesNotMatch(t, /Auch mit den Maßnahmen bleibt ein hohes Risiko/);
});

test('Alles selbst betrieben: kein Vertrag', () => {
    assert.match(text(SICHER, 'avv'), /kein Auftragsverarbeitungsvertrag/);
});

test('Webhoster und Backend beim Schulträger ergeben zwei Verträge', () => {
    const avs = ek.auftragsverarbeiter({ ...SICHER, website_betreiber: 'dienstleister', hoster_name: 'Host GmbH', backend_betreiber: 'schultraeger', traeger_name: 'Stadt' });
    assert.deepEqual(avs.map((x) => [x.name, x.vorlage]), [['Stadt', 'km-schultraeger'], ['Host GmbH', 'km-adv']]);
});

test('Offener Port und unverschlüsselte Verbindung: Netzrisiko bleibt, Prüfliste nennt beides', () => {
    const a = { ...SICHER, ekomo_version: 'alt', gleicher_server: 'nein', verbindung_tls: 'nein', netzsegment: 'unbekannt' };
    const netz = ek.risiken(a).find((r) => /Angriff auf das Backend/.test(r.ereignis));
    assert.equal(netz.w1, 2);
    assert.equal(netz.offen.length, 2);
    const p = text(a, 'pruefliste');
    assert.match(p, /127\.0\.0\.1:8002:8000/);
    assert.match(p, /^- Verbindung zwischen/m);
    assert.match(text(a, 'tom'), /\[Verbindung zwischen Webserver und Backend verschlüsseln/);
});

test('Gleicher Server: Frage nach Verschlüsselung entfällt, Verbindung gilt als sicher', () => {
    const frage = ek.fragen.flatMap((g) => g.fragen).find((f) => f.id === 'verbindung_tls');
    assert.equal(frage.wenn({ gleicher_server: 'ja' }), false);
    assert.doesNotMatch(text(SICHER, 'pruefliste'), /^- Verbindung zwischen/m);
});

test('Export mit zusätzlichen Spalten bleibt als Lücke und in der Prüfliste', () => {
    const a = { ...SICHER, csv_minimal: 'unbekannt' };
    assert.match(text(a, 'vvt'), /\[weitere Spalten des Exports prüfen/);
    assert.match(text(a, 'pruefliste'), /^- Export aus/m);
    assert.doesNotMatch(text(SICHER, 'pruefliste'), /^- Export aus/m);
});

test('Löschfrist folgt der Antwort', () => {
    assert.match(text({ ...SICHER, loeschung_tage: '3' }, 'art13'), /spätestens 3 Tage nach dem Einführungstag/);
    assert.match(text({}, 'art13'), /spätestens 7 Tage/);
});

test('Datenschutzhinweis: keine Cookies, Eingaben nicht gespeichert', () => {
    const t = text(SICHER, 'art13');
    assert.match(t, /keine Cookies/);
    assert.match(t, /weder gespeichert noch protokolliert/);
});

test('Alter Stand: Softwarehinweise nennen die Befunde als behoben, Prüfliste verlangt das Update', () => {
    const t = text({ ...SICHER, ekomo_version: 'alt' }, 'pruefliste');
    assert.match(t, /E-komo-mai, Stand e256efd/);
    assert.match(t, /allen Netzwerkschnittstellen/);
    assert.match(t, /Durchprobieren von Geburtsdaten/);
    assert.match(t, /keine Datenschutzhinweise/);
    assert.equal((t.match(/im Stand 35fb9a4 behoben/g) || []).length, 7);
    assert.match(t, /^- Update auf den Stand 35fb9a4/m);
    assert.doesNotMatch(t, /Vorschlag/);
});

test('Neuer Stand: keine offenen Befunde, kein Update, Rate-Limit senkt das Risiko', () => {
    const t = text(SICHER, 'pruefliste');
    assert.match(t, /E-komo-mai, Stand 35fb9a4/);
    assert.match(t, /Keine offenen Befunde/);
    assert.doesNotMatch(t, /^- Update/m);
    const probe = (a) => ek.risiken(a).find((r) => /Durchprobieren/.test(r.ereignis));
    assert.equal(probe(SICHER).w1, 1);
    assert.equal(probe(SICHER).offen.length, 0);
    assert.equal(probe({ ...SICHER, ekomo_version: 'alt' }).w1, 2);
    assert.match(text(SICHER, 'tom'), /je Nachname \(30 je Stunde\)/);
    assert.match(text(SICHER, 'tom'), /ohne root-Rechte/);
    assert.doesNotMatch(text({ ...SICHER, ekomo_version: 'alt' }, 'tom'), /ohne root-Rechte/);
});

test('Datenschutzlink: nur im neuen Stand, sonst Eintrag in der Prüfliste', () => {
    const frage = ek.fragen.flatMap((g) => g.fragen).find((f) => f.id === 'datenschutz_url');
    assert.equal(frage.wenn({ ekomo_version: 'alt' }), false);
    assert.match(text(SICHER, 'pruefliste'), /DATENSCHUTZ_URL.*eintragen/);
    const mitLink = { ...SICHER, datenschutz_url: 'ja' };
    assert.match(text(mitLink, 'pruefliste'), /das Formular verlinkt sie\./);
    assert.match(text(mitLink, 'art13'), /Das Formular verlinkt diese Seite/);
    assert.ok(!/DATENSCHUTZ_URL/.test(ek.risiken(mitLink).at(-1).offen.join()));
});

test('Neuer Stand mit offenem Port: Hinweis auf BACKEND_BIND statt docker-compose-Änderung', () => {
    const t = text({ ...SICHER, netzsegment: 'unbekannt' }, 'pruefliste');
    assert.match(t, /BACKEND_BIND/);
    assert.doesNotMatch(t, /127\.0\.0\.1:8002:8000/);
});

test('Alle Dokumente lassen sich als DOCX erzeugen', () => {
    for (const d of ek.dokumente({ website_betreiber: 'dienstleister', backend_betreiber: 'dienstleister', fernwartung: 'ja' })) {
        const bytes = DSV.docx(d.bloecke, { titel: d.titel });
        assert.ok(bytes.length > 1000, d.id);
    }
});
