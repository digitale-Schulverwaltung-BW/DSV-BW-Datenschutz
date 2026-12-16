// node --test "generator/tests/*.test.mjs"   (Node 22+, keine Pakete)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
for (const f of ['core', 'docx', 'survey-analyse', 'gemeinsam', 'bausteine', 'werkzeuge/vertretungsflow']) require(`../js/${f}.js`);
const DSV = globalThis.DSV;
const vf = DSV.werkzeuge.vertretungsflow;

const SICHER = {
    schule_name: 'Musterschule', backend_betreiber: 'schule', website_betreiber: 'schule', mail_betreiber: 'schule',
    mail_tls: 'ja', atteste_erlaubt: 'nein', abteilungsleitung_rolle: 'nein', zwei_faktor: 'alle',
    personalrat: 'ja', netzsegment: 'ja', plattenverschluesselung: 'ja', backup_verschluesselt: 'ja', log_tage: '30',
    benutzer_bereinigung: 'ja', webuntis_av: 'ja',
};
const text = (a, id) => DSV.alsText(vf.dokumente(a).find((d) => d.id === id).bloecke);

test('VertretungsFlow liefert alle Dokumente und braucht keine Formulare', () => {
    assert.equal(vf.formulare, false);
    assert.deepEqual(vf.dokumente(SICHER).map((d) => d.id), ['vvt', 'art13', 'tom', 'dsfa', 'avv', 'pruefliste']);
});

test('Grund „Krank“ führt zu Art. 9 als Rechtsgrundlage', () => {
    assert.match(text({ ...SICHER, vf_version: 'alt' }, 'vvt'), /Art\. 9 Abs\. 2 Buchst\. b/);
    assert.doesNotMatch(text(SICHER, 'vvt'), /Art\. 9 Abs\. 2/);
});

test('Aktuelle Version: kein Grund „Krank“, Beschäftigtenhinweis verweist auf den Dienstweg', () => {
    assert.doesNotMatch(text(SICHER, 'vvt'), /Sonstiges, Krank/);
    assert.match(text(SICHER, 'art13'), /Krankmeldungen gehören nicht in VertretungsFlow/);
});

test('Server beim Schulträger und Mail beim Anbieter ergeben zwei Verträge', () => {
    const avs = vf.auftragsverarbeiter({ ...SICHER, backend_betreiber: 'schultraeger', traeger_name: 'Stadt', mail_betreiber: 'dienstleister', mail_anbieter: 'Mail GmbH' });
    assert.deepEqual(avs.map((x) => [x.name, x.vorlage]), [['Stadt', 'km-schultraeger'], ['Mail GmbH', 'km-adv']]);
});

test('Mailanbieter erhält im Vertrag Inhaltsdaten, aber keine Gesundheitskategorie', () => {
    const t = text({ ...SICHER, vf_version: 'alt', mail_betreiber: 'dienstleister', mail_anbieter: 'Mail GmbH' }, 'avv');
    assert.match(t, /Grund und Zeitraum der Abwesenheit/);
    assert.doesNotMatch(t, /Art\. 9 Abs\. 1/);
});

test('Server beim Dienstleister mit „Krank“: Gesundheitsdaten im Vertrag', () => {
    const t = text({ ...SICHER, vf_version: 'alt', backend_betreiber: 'dienstleister', backend_name: 'IT GmbH' }, 'avv');
    assert.match(t, /Besondere Kategorien.*Art\. 9 Abs\. 1 DSGVO/);
});

test('Ohne Auftragsverarbeiter: kein Vertrag nötig', () => {
    assert.match(text(SICHER, 'avv'), /kein Auftragsverarbeitungsvertrag/);
});

test('Gut abgesicherter Betrieb: kein hohes Restrisiko, Inbetriebnahme nach Information des Kollegiums', () => {
    const t = text(SICHER, 'dsfa');
    assert.match(t, /verbleibt kein hohes Risiko/);
    assert.doesNotMatch(t, /Auch mit den Maßnahmen bleibt ein hohes Risiko/);
});

test('Alte Version mit „Krank“ und schulweiter Sicht bleibt ohne Software-Änderung hoch', () => {
    const r = vf.risiken({ vf_version: 'alt' });
    const sicht = r.find((x) => /Einsicht ohne Zuständigkeit/.test(x.ereignis));
    assert.equal(sicht.schwere, 4);
    assert.equal(sicht.r1, 3);
    assert.ok(sicht.offen.length);
});

test('Aktuelle Version: kein unpkg.com, keine Drittlandübermittlung', () => {
    for (const id of ['vvt', 'art13', 'dsfa', 'pruefliste']) assert.doesNotMatch(text(SICHER, id), /unpkg/, id);
    assert.match(text(SICHER, 'vvt'), /Übermittlung in Drittländer \| Keine\./);
});

test('v1.1.0: unpkg.com als Empfänger, Risiko und Update-Punkt', () => {
    const alt = { ...SICHER, vf_version: 'alt' };
    assert.match(text(alt, 'vvt'), /unpkg\.com \(Content-Delivery-Netz\)/);
    assert.ok(vf.risiken(alt).some((x) => /unpkg/.test(x.ereignis)));
    assert.match(text(alt, 'pruefliste'), /Update:.*unpkg\.com/);
});

test('Ohne Personalrat steht die Beteiligung in der Prüfliste', () => {
    assert.match(text({ ...SICHER, personalrat: 'nein' }, 'pruefliste'), /Vor Inbetriebnahme beteiligen/);
});

test('Löschfrist folgt ABSENCE_RETENTION_DAYS', () => {
    assert.match(text({ ...SICHER, loeschfrist_tage: '60' }, 'art13'), /60 Tage nach ihrem Ende/);
    assert.match(text(SICHER, 'art13'), /90 Tage nach ihrem Ende/);
});

test('Fehlende Log-Rotation bleibt als Lücke im Verzeichnis', () => {
    assert.match(text({ ...SICHER, log_tage: '' }, 'vvt'), /\[Log-Rotation einrichten/);
});

test('Alle Dokumente lassen sich als DOCX erzeugen', () => {
    for (const d of vf.dokumente({ vf_version: 'alt', backend_betreiber: 'dienstleister' })) {
        const bytes = DSV.docx(d.bloecke, { titel: d.titel });
        assert.ok(bytes.length > 1000, d.id);
    }
});

test('Alte Version mit „Krank“: Update steht in der Prüfliste', () => {
    assert.match(text({ ...SICHER, vf_version: 'alt' }, 'pruefliste'), /\*\*Update:\*\*|Update:/);
    assert.doesNotMatch(text(SICHER, 'pruefliste'), /Update:/);
});
