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
    admin_ip: 'ja', wallet_haertung: 'ja', plattenverschluesselung: 'ja', backup_verschluesselt: 'ja', log_tage: '30',
};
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

test('Kopie über die Prüfseite bleibt ohne Software-Änderung offen', () => {
    const r = ws.risiken(SICHER)[0];
    assert.match(r.ereignis, /Prüfseite/);
    assert.ok(r.offen.length);
});

test('Ohne Austrittsverfahren bleibt ein Risiko und ein Prüflistenpunkt', () => {
    const a = { ...SICHER, austritt_verfahren: 'nein' };
    assert.equal(ws.risiken(a).find((r) => /ausgetretener/.test(r.ereignis)).w1, 3);
    assert.match(text(a, 'pruefliste'), /\*\*Austritt:\*\*|Austritt:/);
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

test('Gut abgesicherter Betrieb: kein hohes Restrisiko', () => {
    assert.ok(!ws.risiken(SICHER).some((r) => r.r1 === 3));
});

test('Alle Dokumente lassen sich als DOCX erzeugen', () => {
    for (const d of ws.dokumente({ wallet_betreiber: 'andere_schule', frontend_art: 'standalone' })) {
        assert.ok(DSV.docx(d.bloecke, { titel: d.titel }).length > 1000, d.id);
    }
});
