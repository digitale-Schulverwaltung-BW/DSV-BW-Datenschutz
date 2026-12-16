// Oberfläche: Interview aufbauen, Antworten sammeln, Vorschau und Download.
(function () {
    'use strict';

    const DSV = window.DSV;
    const SPEICHER = 'dsv-bw-datenschutz.antworten.v1';
    const $ = (id) => document.getElementById(id);

    const zustand = {
        werkzeug: Object.keys(DSV.werkzeuge)[0],
        gemeinsam: {},   // Antworten zu Schule, DSB, Schulträger – für alle Werkzeuge
        jeWerkzeug: {},  // { werkzeugId: { frageId: wert } }
        formulare: [],   // [{bezeichnung, json}] – nur im Speicher, nicht in localStorage
        dokument: null,
    };

    // ---------- Antworten ----------

    function alleFragen() {
        const w = DSV.werkzeuge[zustand.werkzeug];
        return [...DSV.gemeinsameFragen, ...w.fragen];
    }

    const gemeinsameIds = new Set(DSV.gemeinsameFragen.flatMap((g) => g.fragen.map((f) => f.id)));

    /** Antworten des aktuellen Werkzeugs samt gemeinsamer Angaben. */
    function antworten() {
        return { ...zustand.gemeinsam, ...(zustand.jeWerkzeug[zustand.werkzeug] || {}) };
    }

    function setzeAntwort(id, wert) {
        if (gemeinsameIds.has(id)) zustand.gemeinsam[id] = wert;
        else (zustand.jeWerkzeug[zustand.werkzeug] = zustand.jeWerkzeug[zustand.werkzeug] || {})[id] = wert;
    }

    /** Übernimmt gespeicherte Antworten; Format 1 (flach, nur ondisos) wird aufgeteilt. */
    function uebernehme(s) {
        zustand.gemeinsam = {};
        zustand.jeWerkzeug = {};
        if (s.gemeinsam || s.jeWerkzeug) {
            zustand.gemeinsam = s.gemeinsam || {};
            zustand.jeWerkzeug = s.jeWerkzeug || {};
        } else if (s.antworten) {
            const werkzeug = s.werkzeug || 'ondisos';
            for (const [id, wert] of Object.entries(s.antworten)) {
                if (gemeinsameIds.has(id)) zustand.gemeinsam[id] = wert;
                else (zustand.jeWerkzeug[werkzeug] = zustand.jeWerkzeug[werkzeug] || {})[id] = wert;
            }
        }
        if (s.werkzeug && DSV.werkzeuge[s.werkzeug]) zustand.werkzeug = s.werkzeug;
    }

    const alsSpeicher = () => ({ version: 2, werkzeug: zustand.werkzeug, gemeinsam: zustand.gemeinsam, jeWerkzeug: zustand.jeWerkzeug });

    function mitStandardwerten() {
        const a = antworten();
        for (const g of alleFragen()) {
            for (const f of g.fragen) {
                if (a[f.id] === undefined && f.standard !== undefined) a[f.id] = f.standard;
            }
        }
        return a;
    }

    function speichernLokal() {
        try {
            localStorage.setItem(SPEICHER, JSON.stringify(alsSpeicher()));
        } catch (e) { /* privater Modus: dann eben nicht */ }
    }

    function ladenLokal() {
        try {
            const s = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
            if (s) uebernehme(s);
        } catch (e) { /* ignorieren */ }
    }

    // ---------- Interview ----------

    function feld(f, a) {
        const wrap = document.createElement('div');
        wrap.className = 'frage';
        wrap.dataset.id = f.id;
        const id = 'f_' + f.id;
        const label = document.createElement('label');
        label.textContent = f.frage;
        if (f.pflicht) {
            const stern = document.createElement('span');
            stern.className = 'pflicht';
            stern.textContent = ' *';
            label.append(stern);
        }

        let eingabe;
        if (f.typ === 'auswahl') {
            if (f.optionen.length <= 4) {
                eingabe = document.createElement('div');
                eingabe.className = 'optionen';
                eingabe.setAttribute('role', 'radiogroup');
                eingabe.setAttribute('aria-labelledby', id + '_l');
                label.id = id + '_l';
                for (const o of f.optionen) {
                    const l = document.createElement('label');
                    const r = document.createElement('input');
                    r.type = 'radio';
                    r.name = f.id;
                    r.value = o.wert;
                    r.checked = a[f.id] === o.wert;
                    l.append(r, document.createTextNode(o.text));
                    eingabe.append(l);
                }
            } else {
                eingabe = document.createElement('select');
                eingabe.name = f.id;
                eingabe.id = id;
                eingabe.append(new Option('– bitte wählen –', ''));
                for (const o of f.optionen) eingabe.append(new Option(o.text, o.wert, false, a[f.id] === o.wert));
            }
        } else {
            eingabe = document.createElement(f.typ === 'textarea' ? 'textarea' : 'input');
            if (f.typ === 'textarea') eingabe.rows = 3;
            else eingabe.type = f.typ === 'zahl' ? 'number' : 'text';
            if (f.typ === 'zahl') eingabe.min = '0';
            eingabe.name = f.id;
            eingabe.id = id;
            eingabe.value = a[f.id] !== undefined ? a[f.id] : '';
        }
        if (eingabe.id) label.htmlFor = eingabe.id;
        wrap.append(label, eingabe);
        if (f.hilfe) {
            const h = document.createElement('p');
            h.className = 'hilfe';
            h.textContent = f.hilfe;
            wrap.append(h);
        }
        return wrap;
    }

    function baueInterview() {
        const form = $('fragen');
        form.textContent = '';
        const a = mitStandardwerten();
        for (const g of alleFragen()) {
            const fs = document.createElement('fieldset');
            fs.className = 'gruppe';
            const lg = document.createElement('legend');
            lg.textContent = g.gruppe;
            fs.append(lg);
            for (const f of g.fragen) fs.append(feld(f, a));
            form.append(fs);
        }
        $('formulare-bereich').hidden = !DSV.werkzeuge[zustand.werkzeug].formulare;
        sichtbarkeit();
    }

    function sichtbarkeit() {
        const a = mitStandardwerten();
        for (const g of alleFragen()) {
            for (const f of g.fragen) {
                const el = document.querySelector(`.frage[data-id="${f.id}"]`);
                if (el) el.hidden = f.wenn ? !f.wenn(a) : false;
            }
        }
    }

    function eingabeGeaendert(e) {
        const t = e.target;
        if (!t.name) return;
        setzeAntwort(t.name, t.value);
        speichernLokal();
        sichtbarkeit();
        neuBerechnenVerzoegert();
    }

    // ---------- Formulare ----------

    function analyse() {
        if (!zustand.formulare.length) return null;
        return DSV.analysiereFormulare(zustand.formulare);
    }

    function formularHinzu(bezeichnung, text) {
        $('formular-fehler').textContent = '';
        try {
            DSV.analysiereFormulare([{ bezeichnung: bezeichnung || 'Formular', json: text }]);
        } catch (e) {
            $('formular-fehler').textContent = `${bezeichnung || 'Formular'}: ${e.message}`;
            return false;
        }
        let name = (bezeichnung || '').trim();
        if (!name) {
            try { const j = JSON.parse(text); name = (typeof j.title === 'string' ? j.title : (j.title && (j.title.de || j.title.default))) || ''; } catch (e) { /* schon geprüft */ }
        }
        zustand.formulare.push({ bezeichnung: name || `Formular ${zustand.formulare.length + 1}`, json: text });
        zeigeFormulare();
        neuBerechnen();
        return true;
    }

    function zeigeFormulare() {
        const ul = $('formular-liste');
        ul.textContent = '';
        const an = analyse();
        zustand.formulare.forEach((f, i) => {
            const li = document.createElement('li');
            const info = an ? an.formulare[i] : null;
            const warn = an ? an.warnungen.filter((w) => w.formular === f.bezeichnung).length : 0;
            li.append(document.createTextNode(`${f.bezeichnung}${info ? ` – ${info.anzahl} Felder` : ''}${warn ? `, ${warn} Hinweis${warn > 1 ? 'e' : ''} (siehe Prüfliste)` : ''}`));
            const weg = document.createElement('button');
            weg.type = 'button';
            weg.className = 'zweitrangig';
            weg.textContent = 'Entfernen';
            weg.addEventListener('click', () => { zustand.formulare.splice(i, 1); zeigeFormulare(); neuBerechnen(); });
            li.append(weg);
            ul.append(li);
        });
    }

    // ---------- Dokumente ----------

    let dokumente = [];

    function neuBerechnen() {
        const a = mitStandardwerten();
        a._stand = DSV.datum(new Date());
        dokumente = DSV.werkzeuge[zustand.werkzeug].dokumente(a, analyse());
        if (!dokumente.some((d) => d.id === zustand.dokument)) zustand.dokument = dokumente[0].id;
        zeigeReiter();
        zeigeVorschau();
    }

    let timer = null;
    function neuBerechnenVerzoegert() {
        clearTimeout(timer);
        timer = setTimeout(neuBerechnen, 250);
    }

    const lueckenAnzahl = (d) => (JSON.stringify(d.bloecke).match(/\[\[/g) || []).length;

    function zeigeReiter() {
        const r = $('reiter');
        r.textContent = '';
        for (const d of dokumente) {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', String(d.id === zustand.dokument));
            b.textContent = d.titel;
            const n = lueckenAnzahl(d);
            if (n) {
                const z = document.createElement('span');
                z.className = 'zaehler';
                z.title = `${n} offene Angabe${n > 1 ? 'n' : ''}`;
                z.textContent = String(n);
                b.append(z);
            }
            b.addEventListener('click', () => { zustand.dokument = d.id; zeigeReiter(); zeigeVorschau(); });
            r.append(b);
        }
    }

    const aktuelles = () => dokumente.find((d) => d.id === zustand.dokument);

    function zeigeVorschau() {
        // alsHtml maskiert alle Texte; Eingaben der Nutzer landen nie ungeprüft im DOM.
        $('vorschau').innerHTML = DSV.alsHtml(aktuelles().bloecke);
    }

    function dateiname(d) {
        const schule = (zustand.gemeinsam.schule_name || '').replace(/[^A-Za-z0-9ÄÖÜäöüß-]+/g, '-').replace(/^-|-$/g, '');
        return `${d.datei}${schule ? '-' + schule : ''}.docx`;
    }

    function herunterladen(name, daten, typ) {
        const url = URL.createObjectURL(new Blob([daten], { type: typ }));
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const DOCX_TYP = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const fusszeile = (d) => `${d.titel} – ${zustand.gemeinsam.schule_name || ''}`.replace(/ – $/, '');

    // ---------- Start ----------

    function start() {
        ladenLokal();
        const sel = $('werkzeug');
        for (const w of Object.values(DSV.werkzeuge)) sel.append(new Option(w.name, w.id, false, w.id === zustand.werkzeug));
        sel.addEventListener('change', () => { zustand.werkzeug = sel.value; speichernLokal(); baueInterview(); neuBerechnen(); });

        $('fragen').addEventListener('input', eingabeGeaendert);
        $('fragen').addEventListener('change', eingabeGeaendert);

        $('formular-hinzu').addEventListener('click', () => {
            if (formularHinzu($('formular-name').value, $('formular-json').value)) {
                $('formular-name').value = '';
                $('formular-json').value = '';
            }
        });
        $('formular-dateien').addEventListener('change', async (e) => {
            for (const datei of e.target.files) formularHinzu(datei.name.replace(/\.json$/i, ''), await datei.text());
            e.target.value = '';
        });

        $('docx').addEventListener('click', () => {
            const d = aktuelles();
            herunterladen(dateiname(d), DSV.docx(d.bloecke, { titel: d.titel, fusszeile: fusszeile(d) }), DOCX_TYP);
        });
        $('alle-docx').addEventListener('click', () => {
            // Mehrere Downloads nacheinander; Browser fragen ggf. einmal nach Erlaubnis.
            dokumente.forEach((d, i) => setTimeout(() =>
                herunterladen(dateiname(d), DSV.docx(d.bloecke, { titel: d.titel, fusszeile: fusszeile(d) }), DOCX_TYP), i * 400));
        });
        $('kopieren').addEventListener('click', async () => {
            const text = DSV.alsText(aktuelles().bloecke);
            try {
                await navigator.clipboard.writeText(text);
                $('kopieren').textContent = 'Kopiert';
            } catch (e) {
                $('kopieren').textContent = 'Kopieren nicht erlaubt';
            }
            setTimeout(() => { $('kopieren').textContent = 'Text kopieren'; }, 1500);
        });

        $('speichern').addEventListener('click', () => {
            const daten = JSON.stringify({ ...alsSpeicher(), formulare: zustand.formulare }, null, 2);
            herunterladen(`datenschutz-antworten-${zustand.werkzeug}.json`, daten, 'application/json');
        });
        $('laden').addEventListener('change', async (e) => {
            const datei = e.target.files[0];
            e.target.value = '';
            if (!datei) return;
            try {
                const s = JSON.parse(await datei.text());
                uebernehme(s);
                $('werkzeug').value = zustand.werkzeug;
                zustand.formulare = Array.isArray(s.formulare) ? s.formulare : [];
                speichernLokal();
                baueInterview();
                zeigeFormulare();
                neuBerechnen();
            } catch (err) {
                alert('Die Datei enthält keine gespeicherten Antworten.');
            }
        });
        $('zuruecksetzen').addEventListener('click', () => {
            if (!confirm('Alle Antworten und Formulare verwerfen?')) return;
            zustand.gemeinsam = {};
            zustand.jeWerkzeug = {};
            zustand.formulare = [];
            try { localStorage.removeItem(SPEICHER); } catch (e) { /* ignorieren */ }
            baueInterview();
            zeigeFormulare();
            neuBerechnen();
        });

        baueInterview();
        neuBerechnen();
    }

    start();
})();
