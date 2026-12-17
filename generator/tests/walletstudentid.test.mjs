// node --test "generator/tests/*.test.mjs"   (Node 22+, keine Pakete)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
for (const f of ['core', 'docx', 'survey-analyse', 'gemeinsam', 'bausteine', 'werkzeuge/walletstudentid']) require(`../js/${f}.js`);
const DSV = globalThis.DSV;
const ws = DSV.werkzeuge.walletstudentid;

const SICHER = {
    schule_name: 'Musterschule', wallet_betreiber: 'schule', website_betreiber: 'schule', backend_betreiber: 'schule',
    einwilligung: 'schriftlich', unter16: 'eltern', export_reduziert: 'ja', austritt_verfahren: 'ja', netzsegment: 'ja',
    admin_ip: 'ja', wallet_haertung: 'ja', plattenverschluesselung: 'ja', backup_verschluesselt: 'ja', log_tage: '30', portal_key: 'ja',
};
const ALT = { ...SICHER, portal_version: 'alt', wallet_version: 'alt' };
const text = (a, id) => DSV.alsText(ws.dokumente(a).find((d) => d.id === id).bloecke);

test('WalletStudentID liefert alle Dokumente einschließlich Einwilligung', () => {
    assert.deepEqual(ws.dokumente(SICHER).map((d) => d.id), ['vvt', 'art13', 'einwilligung', 'homepage', 'tom', 'dsfa', 'avv', 'pruefliste']);
});

test('Rechtsgrundlage ist die Einwilligung mit Altersgrenze 16', () => {
    const t = text(SICHER, 'vvt');
    assert.match(t, /Art\. 6 Abs\. 1 Unterabs\. 1 Buchst\. a/);
    assert.match(t, /VwV Nr\. 2\.1\.2/);
});

test('Instanz einer anderen Schule ist Auftragsverarbeiter mit KM-Vorlage ADV', () => {
    const avs = ws.auftragsverarbeiter({ ...SICHER, wallet_betreiber: 'andere_schule', wallet_name: 'HHS Karlsruhe' });
    assert.deepEqual(avs.map((x) => [x.name, x.vorlage]), [['HHS Karlsruhe', 'km-adv']]);
});

test('Schulträger betreibt Wallet-Server und Webserver: ein Vertrag mit zwei Aufgaben', () => {
    const avs = ws.auftragsverarbeiter({ ...SICHER, wallet_betreiber: 'schultraeger', website_betreiber: 'schultraeger', traeger_name: 'Stadt' });
    assert.equal(avs.length, 1);
    assert.equal(avs[0].aufgaben.length, 2);
});

test('Google Wallet: Drittland als Lücke, Google in Hinweisen und Risiken', () => {
    assert.match(text(SICHER, 'vvt'), /Google LLC, USA/);
    assert.match(text(SICHER, 'art13'), /speichert Google/);
    assert.ok(ws.risiken(SICHER).some((r) => /Google/.test(r.ereignis)));
});

test('Ohne Google Wallet: keine Drittlandübermittlung', () => {
    const a = { ...SICHER, google_nutzen: 'nein' };
    assert.match(text(a, 'vvt'), /Übermittlung in Drittländer \| Keine\./);
    assert.ok(!ws.risiken(a).some((r) => /Google/.test(r.ereignis)));
});

test('Portal 1.0: Kopie über die Prüfseite bleibt bis zum Update offen', () => {
    const r = ws.risiken(ALT)[0];
    assert.match(r.ereignis, /Prüfseite das Geburtsdatum/);
    assert.match(r.offen.join(), /Student-ID-portal 1\.1\.0/);
});

test('Portal 1.1: Prüfseite ohne Geburtsdatum in allen Texten', () => {
    for (const id of ['vvt', 'art13', 'einwilligung', 'homepage', 'tom']) {
        assert.doesNotMatch(text(SICHER, id), /(Prüfseite|sieht)[^.]*Geburtsdatum/, id);
    }
    assert.match(text(ALT, 'art13'), /Ausweisnummer, Geburtsdatum, Initialen/);
    assert.match(text(ALT, 'einwilligung'), /mein Geburtsdatum, meine Initialen/);
});

test('Portal 1.1: Kopie nur mit Geburtsdatum, ohne Abfrage hohes Ausgangsrisiko', () => {
    assert.equal(ws.risiken(SICHER)[0].offen.length, 0);
    const ohne = ws.risiken({ ...SICHER, geburtsdatum_abfrage: 'nein' })[0];
    assert.equal(ohne.w0, 4);
    assert.match(ohne.offen.join(), /require_birthday/);
});

test('Portal 1.0 ohne Austrittsverfahren: Risiko bleibt, Prüflistenpunkt', () => {
    const a = { ...ALT, austritt_verfahren: 'nein' };
    assert.equal(ws.risiken(a).find((r) => /ausgetretener/.test(r.ereignis)).w1, 3);
    assert.match(text(a, 'pruefliste'), /Austritt: Ausweise sperren, bevor/);
});

test('Portal 1.1 ohne Austrittsverfahren: Prüfseite sperrt, Aktion empfohlen', () => {
    const a = { ...SICHER, austritt_verfahren: 'nein' };
    const r = ws.risiken(a).find((x) => /Ausgetretene/.test(x.ereignis));
    assert.equal(r.w1, 1);
    assert.match(text(a, 'pruefliste'), /Ausweise Ausgetretener sperren/);
});

test('Portal 1.1 ohne PORTAL_KEY: Lücke in TOM und Prüflistenpunkt', () => {
    const a = { ...SICHER, portal_key: 'unbekannt' };
    assert.match(text(a, 'tom'), /\[PORTAL_KEY auf beiden Servern setzen\]/);
    assert.match(text(a, 'pruefliste'), /\*\*PORTAL_KEY\*\*|PORTAL_KEY:?\*\*|PORTAL_KEY/);
    assert.doesNotMatch(text(SICHER, 'pruefliste'), /PORTAL_KEY/);
});

test('validLong-Fehler und Update-Hinweis nur bei Portal 1.0', () => {
    assert.match(text(ALT, 'pruefliste'), /validLong/);
    assert.doesNotMatch(text(SICHER, 'pruefliste'), /validLong|Update/);
});

test('WalletStudentID neu: Google-Daten beim Sperren überschrieben, abgelaufene offen', () => {
    assert.match(text(SICHER, 'art13'), /überschreiben wir Ihre Angaben bei Google/);
    const g = ws.risiken(SICHER).find((r) => /Google/.test(r.ereignis));
    assert.match(g.ereignis, /abgelaufene Ausweise/);
    assert.match(text(ALT, 'vvt'), /\[Löschung bei Google klären\]/);
});

test('WalletStudentID v2.0: Härtung des Datenbank-Ports bleibt Prüflistenpunkt', () => {
    const a = { ...ALT, wallet_haertung: 'unbekannt' };
    assert.match(text(a, 'pruefliste'), /Port 5432/);
    assert.doesNotMatch(text({ ...SICHER, wallet_haertung: 'unbekannt' }, 'pruefliste'), /5432/);
});

test('Öffentliches extdeploy.log nur bei Portal 1.0', () => {
    const neu = { ...SICHER, frontend_art: 'standalone', portal_logging: 'ja' };
    assert.equal(ws.risiken({ ...neu, portal_version: 'alt' }).find((r) => /Protokolle/.test(r.ereignis)).w0, 4);
    assert.equal(ws.risiken(neu).find((r) => /Protokolle/.test(r.ereignis)).w0, 2);
});

test('Softwarestand erscheint in TOM und Prüfliste', () => {
    assert.match(text(SICHER, 'tom'), /Student-ID-portal 1\.1\.0, WalletStudentID ab Dezember 2026/);
    assert.match(text(ALT, 'pruefliste'), /Student-ID-portal 1\.0\.0, WalletStudentID v2\.0/);
});

test('Nur Klick-Einwilligung: Nachweis als Lücke im Verzeichnis', () => {
    assert.match(text({ ...SICHER, einwilligung: 'klick' }, 'vvt'), /\[Einwilligung nachweisbar dokumentieren/);
});

test('Nicht gekürzter Export erwähnt Anschrift in der Schülerliste', () => {
    assert.match(text({ ...SICHER, export_reduziert: 'unbekannt' }, 'vvt'), /Anschrift, Geburtsort/);
    assert.doesNotMatch(text(SICHER, 'vvt'), /Geburtsort/);
});

test('Eigenständiges Portal: Sitzungscookie und HHS-Stylesheet im Homepage-Baustein', () => {
    const t = text({ ...SICHER, frontend_art: 'standalone' }, 'homepage');
    assert.match(t, /Sitzungscookie/);
    assert.match(t, /www\.hhs\.karlsruhe\.de/);
    assert.match(text({ ...SICHER, frontend_art: 'wordpress' }, 'homepage'), /keine eigenen Cookies/);
});

test('Kortpress ersetzt den Wallet-Server als Auftragsverarbeiter', () => {
    const a = { ...SICHER, dienst: 'kortpress', kortpress_anbieter: 'Kortpress AB' };
    assert.deepEqual(ws.auftragsverarbeiter(a).map((x) => x.name), ['Kortpress AB']);
    assert.ok(!ws.risiken(a).some((r) => /Wallet-Server/.test(r.ereignis)));
});

test('Lehrkräfte-Ausweis erweitert die Betroffenen', () => {
    assert.match(text({ ...SICHER, lehrer_ausweis: 'ja' }, 'vvt'), /Lehrkräfte, die einen digitalen Dienstausweis/);
});

test('Gut abgesicherter Betrieb: kein hohes Restrisiko, auch mit alter Software', () => {
    assert.ok(!ws.risiken(SICHER).some((r) => r.r1 === 3));
    assert.ok(!ws.risiken(ALT).some((r) => r.r1 === 3));
});

test('Neue Fragen stehen im Fragebogen', () => {
    const ids = ws.fragen.flatMap((g) => g.fragen.map((f) => f.id));
    for (const id of ['portal_version', 'wallet_version', 'portal_key']) assert.ok(ids.includes(id), id);
});

test('Alle Dokumente lassen sich als DOCX erzeugen', () => {
    for (const v of ['neu', 'alt']) {
        for (const d of ws.dokumente({ wallet_betreiber: 'andere_schule', frontend_art: 'standalone', portal_version: v, wallet_version: v })) {
            assert.ok(DSV.docx(d.bloecke, { titel: d.titel }).length > 1000, d.id + ' ' + v);
        }
    }
});
