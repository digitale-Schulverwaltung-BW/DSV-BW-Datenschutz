// Gemeinsamer Namensraum und Dokumentmodell.
//
// Die Seite läuft ohne Server und ohne Build (Doppelklick auf index.html), deshalb klassische Skripte
// statt ES-Module: Jede Datei hängt ihren Teil an globalThis.DSV. Node-Tests laden die Dateien genauso.
//
// Dokumentmodell: Liste von Blöcken
//   { t: 'h1' | 'h2' | 'h3' | 'p' | 'small', text }
//   { t: 'ul', items: [text, ...] }
//   { t: 'table', head: [text, ...] | null, rows: [[text, ...], ...], widths?: [Anteil, ...] }
//   { t: 'note', text }            Hinweis an die Schule (wird hervorgehoben, vor Gebrauch löschen)
//   { t: 'pagebreak' }
// Text darf **fett** enthalten und Zeilenumbrüche (\n).
(function (root) {
    'use strict';

    const DSV = root.DSV = root.DSV || {};

    /** Platzhalter für fehlende Angaben: fällt in Vorschau und Word gelb auf. */
    DSV.LUECKE = (was) => `[[${was}]]`;

    /** Wert aus den Antworten oder sichtbarer Platzhalter. */
    DSV.wert = (antworten, schluessel, was) => {
        const v = antworten[schluessel];
        if (v === undefined || v === null || String(v).trim() === '') {
            return DSV.LUECKE(was || schluessel);
        }
        return String(v).trim();
    };

    /** Aufzählung in Fließtext: „a, b und c“. */
    DSV.aufzaehlung = (liste) => {
        const l = liste.filter((x) => x && String(x).trim() !== '');
        if (l.length <= 1) return l.join('');
        return l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
    };

    /** Datum als TT.MM.JJJJ. */
    DSV.datum = (d) => {
        const z = (n) => String(n).padStart(2, '0');
        return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}`;
    };

    /** Zerlegt Text in Läufe: [{ text, fett, luecke }]. */
    DSV.laeufe = (text) => {
        const out = [];
        const re = /\*\*(.+?)\*\*|\[\[(.+?)\]\]/g;
        let pos = 0;
        let m;
        const s = String(text);
        while ((m = re.exec(s)) !== null) {
            if (m.index > pos) out.push({ text: s.slice(pos, m.index), fett: false, luecke: false });
            if (m[1] !== undefined) out.push({ text: m[1], fett: true, luecke: false });
            else out.push({ text: '[' + m[2] + ']', fett: false, luecke: true });
            pos = re.lastIndex;
        }
        if (pos < s.length) out.push({ text: s.slice(pos), fett: false, luecke: false });
        return out;
    };

    /** HTML-Vorschau eines Dokuments. */
    DSV.alsHtml = (bloecke) => {
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const inline = (text) => DSV.laeufe(text).map((l) => {
            const t = esc(l.text).replace(/\n/g, '<br>');
            if (l.luecke) return `<mark>${t}</mark>`;
            return l.fett ? `<strong>${t}</strong>` : t;
        }).join('');
        return bloecke.map((b) => {
            switch (b.t) {
                case 'h1': case 'h2': case 'h3': return `<${b.t}>${inline(b.text)}</${b.t}>`;
                case 'p': return `<p>${inline(b.text)}</p>`;
                case 'small': return `<p class="klein">${inline(b.text)}</p>`;
                case 'note': return `<p class="hinweis">${inline(b.text)}</p>`;
                case 'ul': return '<ul>' + b.items.map((i) => `<li>${inline(i)}</li>`).join('') + '</ul>';
                case 'pagebreak': return '<hr class="seitenumbruch">';
                case 'table': {
                    const kopf = b.head ? '<thead><tr>' + b.head.map((h) => `<th>${inline(h)}</th>`).join('') + '</tr></thead>' : '';
                    const zeilen = b.rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('');
                    return `<table>${kopf}<tbody>${zeilen}</tbody></table>`;
                }
                default: throw new Error('Unbekannter Block: ' + b.t);
            }
        }).join('\n');
    };

    /** Einfacher Text (für Kopieren in vvbw-online oder WordPress). */
    DSV.alsText = (bloecke) => {
        const plain = (t) => DSV.laeufe(t).map((l) => l.text).join('');
        return bloecke.map((b) => {
            switch (b.t) {
                case 'h1': case 'h2': case 'h3': return plain(b.text).toUpperCase() === plain(b.text) ? plain(b.text) : plain(b.text) + '\n' + '-'.repeat(Math.min(60, plain(b.text).length));
                case 'p': case 'small': return plain(b.text);
                case 'note': return 'HINWEIS: ' + plain(b.text);
                case 'ul': return b.items.map((i) => '- ' + plain(i)).join('\n');
                case 'pagebreak': return '';
                case 'table': return [b.head, ...b.rows].filter(Boolean).map((r) => r.map(plain).join(' | ')).join('\n');
                default: return '';
            }
        }).join('\n\n');
    };

    /** Werkzeug-Registry: Jedes Werkzeug meldet sich mit DSV.registriere({...}) an. */
    DSV.werkzeuge = DSV.werkzeuge || {};
    DSV.registriere = (werkzeug) => {
        DSV.werkzeuge[werkzeug.id] = werkzeug;
    };
})(typeof window !== 'undefined' ? window : globalThis);
