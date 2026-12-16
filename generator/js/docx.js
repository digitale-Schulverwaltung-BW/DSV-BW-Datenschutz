// Minimaler DOCX-Schreiber ohne Abhängigkeiten.
//
// Ein DOCX ist ein ZIP mit WordprocessingML. Wir schreiben die Einträge unkomprimiert (Methode „stored“);
// Word, LibreOffice und Pages lesen das. Unterstützt genau das Dokumentmodell aus core.js.
(function (root) {
    'use strict';

    const DSV = root.DSV = root.DSV || {};

    // ---------- ZIP ----------

    const CRC_TABELLE = (() => {
        const t = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
            t[n] = c >>> 0;
        }
        return t;
    })();

    function crc32(bytes) {
        let c = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) c = CRC_TABELLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
        return (c ^ 0xFFFFFFFF) >>> 0;
    }

    /** @param {Array<{name: string, daten: Uint8Array}>} dateien */
    function zip(dateien, jetzt) {
        const d = jetzt || new Date();
        const dosZeit = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
        const dosDatum = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
        const enc = new TextEncoder();
        const teile = [];
        const zentral = [];
        let offset = 0;

        for (const f of dateien) {
            const name = enc.encode(f.name);
            const crc = crc32(f.daten);
            const kopf = new DataView(new ArrayBuffer(30));
            kopf.setUint32(0, 0x04034b50, true);
            kopf.setUint16(4, 20, true);
            kopf.setUint16(6, 0x0800, true); // UTF-8-Namen
            kopf.setUint16(8, 0, true);      // stored
            kopf.setUint16(10, dosZeit, true);
            kopf.setUint16(12, dosDatum, true);
            kopf.setUint32(14, crc, true);
            kopf.setUint32(18, f.daten.length, true);
            kopf.setUint32(22, f.daten.length, true);
            kopf.setUint16(26, name.length, true);
            kopf.setUint16(28, 0, true);
            teile.push(new Uint8Array(kopf.buffer), name, f.daten);

            const z = new DataView(new ArrayBuffer(46));
            z.setUint32(0, 0x02014b50, true);
            z.setUint16(4, 20, true);
            z.setUint16(6, 20, true);
            z.setUint16(8, 0x0800, true);
            z.setUint16(10, 0, true);
            z.setUint16(12, dosZeit, true);
            z.setUint16(14, dosDatum, true);
            z.setUint32(16, crc, true);
            z.setUint32(20, f.daten.length, true);
            z.setUint32(24, f.daten.length, true);
            z.setUint16(28, name.length, true);
            z.setUint32(42, offset, true);
            zentral.push(new Uint8Array(z.buffer), name);

            offset += 30 + name.length + f.daten.length;
        }

        const zentralLaenge = zentral.reduce((s, b) => s + b.length, 0);
        const ende = new DataView(new ArrayBuffer(22));
        ende.setUint32(0, 0x06054b50, true);
        ende.setUint16(8, dateien.length, true);
        ende.setUint16(10, dateien.length, true);
        ende.setUint32(12, zentralLaenge, true);
        ende.setUint32(16, offset, true);

        const alle = [...teile, ...zentral, new Uint8Array(ende.buffer)];
        const out = new Uint8Array(alle.reduce((s, b) => s + b.length, 0));
        let p = 0;
        for (const b of alle) { out.set(b, p); p += b.length; }
        return out;
    }

    // ---------- WordprocessingML ----------

    const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function laeufe(text, extra) {
        return DSV.laeufe(text).map((l) => {
            const props = [];
            if (l.fett || (extra && extra.fett)) props.push('<w:b/>');
            if (l.luecke) props.push('<w:highlight w:val="yellow"/>');
            if (extra && extra.klein) props.push('<w:sz w:val="18"/>');
            const rPr = props.length ? `<w:rPr>${props.join('')}</w:rPr>` : '';
            return l.text.split('\n').map((zeile, i) =>
                (i > 0 ? `<w:r>${rPr}<w:br/></w:r>` : '') + `<w:r>${rPr}<w:t xml:space="preserve">${xml(zeile)}</w:t></w:r>`
            ).join('');
        }).join('');
    }

    const absatz = (text, stil, extra) =>
        `<w:p>${stil ? `<w:pPr><w:pStyle w:val="${stil}"/></w:pPr>` : ''}${laeufe(text, extra)}</w:p>`;

    function tabelle(b) {
        const spalten = (b.head || b.rows[0]).length;
        const gesamt = 9638; // A4 mit 2 cm Rand, in Twips
        const anteile = b.widths || Array(spalten).fill(1);
        const summe = anteile.reduce((s, x) => s + x, 0);
        const breiten = anteile.map((a) => Math.round(gesamt * a / summe));
        const zelle = (text, i, kopf) =>
            `<w:tc><w:tcPr><w:tcW w:w="${breiten[i]}" w:type="dxa"/>${kopf ? '<w:shd w:val="clear" w:color="auto" w:fill="E7E6E6"/>' : ''}</w:tcPr>` +
            String(text).split('\n\n').map((t) => absatz(t, 'Tabelle', { fett: kopf })).join('') + '</w:tc>';
        const zeile = (r, kopf) => `<w:tr>${kopf ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${r.map((c, i) => zelle(c, i, kopf)).join('')}</w:tr>`;
        return '<w:tbl><w:tblPr><w:tblStyle w:val="Tabellengitter"/><w:tblW w:w="' + gesamt + '" w:type="dxa"/></w:tblPr>' +
            '<w:tblGrid>' + breiten.map((w) => `<w:gridCol w:w="${w}"/>`).join('') + '</w:tblGrid>' +
            (b.head ? zeile(b.head, true) : '') + b.rows.map((r) => zeile(r, false)).join('') + '</w:tbl>' +
            '<w:p/>';
    }

    function koerper(bloecke) {
        return bloecke.map((b) => {
            switch (b.t) {
                case 'h1': return absatz(b.text, 'berschrift1');
                case 'h2': return absatz(b.text, 'berschrift2');
                case 'h3': return absatz(b.text, 'berschrift3');
                case 'p': return absatz(b.text);
                case 'small': return absatz(b.text, null, { klein: true });
                case 'note': return absatz(b.text, 'Hinweis');
                case 'ul': return b.items.map((i) =>
                    `<w:p><w:pPr><w:pStyle w:val="Listenabsatz"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>${laeufe(i)}</w:p>`).join('');
                case 'table': return tabelle(b);
                case 'pagebreak': return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
                default: throw new Error('Unbekannter Block: ' + b.t);
            }
        }).join('');
    }

    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

    const STILE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="21"/><w:lang w:val="de-DE"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Standard"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="berschrift1"><w:name w:val="heading 1"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="160"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="berschrift2"><w:name w:val="heading 2"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="berschrift3"><w:name w:val="heading 3"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Listenabsatz"><w:name w:val="List Paragraph"/><w:basedOn w:val="Standard"/><w:pPr><w:spacing w:after="60"/><w:ind w:left="567" w:hanging="283"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Tabelle"><w:name w:val="Tabelleninhalt"/><w:basedOn w:val="Standard"/><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Hinweis"><w:name w:val="Hinweis an die Schule"/><w:basedOn w:val="Standard"/><w:pPr><w:pBdr><w:left w:val="single" w:sz="18" w:space="6" w:color="C55A11"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FBE5D6"/><w:ind w:left="170"/></w:pPr><w:rPr><w:i/><w:sz w:val="19"/></w:rPr></w:style>
<w:style w:type="table" w:styleId="Tabellengitter"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="808080"/><w:left w:val="single" w:sz="4" w:color="808080"/><w:bottom w:val="single" w:sz="4" w:color="808080"/><w:right w:val="single" w:sz="4" w:color="808080"/><w:insideH w:val="single" w:sz="4" w:color="808080"/><w:insideV w:val="single" w:sz="4" w:color="808080"/></w:tblBorders><w:tblCellMar><w:left w:w="85" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>`;

    const NUMMERIERUNG = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering ${NS}>
<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="567" w:hanging="283"/></w:pPr></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>`;

    /**
     * Erzeugt ein DOCX.
     * @param {Array} bloecke Dokumentmodell
     * @param {{titel?: string, fusszeile?: string}} meta
     * @returns {Uint8Array}
     */
    DSV.docx = (bloecke, meta) => {
        const m = meta || {};
        const enc = new TextEncoder();
        const fuss = m.fusszeile
            ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:jc w:val="left"/></w:pPr><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="7F7F7F"/></w:rPr><w:t xml:space="preserve">${xml(m.fusszeile)} – Seite </w:t></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="7F7F7F"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="7F7F7F"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="7F7F7F"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`
            : null;

        const dokument = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${NS}><w:body>${koerper(bloecke)}<w:sectPr>${fuss ? '<w:footerReference w:type="default" r:id="rIdFuss"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;

        const dateien = [
            ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
${fuss ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''}
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`],
            ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`],
            ['docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(m.titel || '')}</dc:title><dc:creator>DSV-BW-Datenschutz</dc:creator></cp:coreProperties>`],
            ['word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rIdStile" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
${fuss ? '<Relationship Id="rIdFuss" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ''}
</Relationships>`],
            ['word/document.xml', dokument],
            ['word/styles.xml', STILE],
            ['word/numbering.xml', NUMMERIERUNG],
        ];
        if (fuss) dateien.push(['word/footer1.xml', fuss]);

        return zip(dateien.map(([name, text]) => ({ name, daten: enc.encode(text) })));
    };

    DSV._intern = Object.assign(DSV._intern || {}, { crc32, zip });
})(typeof window !== 'undefined' ? window : globalThis);
