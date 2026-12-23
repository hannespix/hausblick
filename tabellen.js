// Umzug, rechnender Teil: liest Tabellen aus Firebird, Excel und CSV, findet Verknüpfungen und erkennt Spalten. Ohne DOM.
(function (root) {
const mod = typeof module !== 'undefined', H = mod ? require('./core.js') : root.HV, FB = mod ? require('./firebird.js') : root.HVFirebird, norm = H.norm;
const nk = s => norm(String(s).replace(/([a-z])([A-Z])/g, '$1_$2')).replace(/[^a-z0-9]+/g, ' ').trim(), leer = x => x == null || String(x).trim() === '';
// ---- Dateien
async function entpacke(b) { // ZIP: Name -> { verschluesselt, hole() }
  const v = new DataView(b.buffer, b.byteOffset, b.length), L = new Map(); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Die ZIP-Datei ist unvollständig.');
  for (let i = 0, o = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n && v.getUint32(o, true) === 0x02014b50; i++) {
    const fl = v.getUint16(o + 8, true), art = v.getUint16(o + 10, true), g = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), xl = v.getUint16(o + 30, true), kl = v.getUint16(o + 32, true), p = v.getUint32(o + 42, true), name = new TextDecoder().decode(b.subarray(o + 46, o + 46 + nl));
    L.set(name, { gesperrt: !!(fl & 1), art, hole: async () => { const s = p + 30 + v.getUint16(p + 26, true) + v.getUint16(p + 28, true), roh = b.subarray(s, s + g); if (!art) return roh; if (art !== 8) throw new Error('Diese ZIP-Art lässt sich hier nicht öffnen. Bitte die Datei zuerst entpacken.'); return new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } }); o += 46 + nl + xl + kl;
  } return L;
}
const ent = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, c) => c[0] === '#' ? String.fromCodePoint(c[1] === 'x' ? parseInt(c.slice(2), 16) : +c.slice(1)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[c] ?? m), texte = s => ent([...s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(''));
async function excel(Z) {
  const t = async n => Z.has(n) ? new TextDecoder().decode(await Z.get(n).hole()) : '', ss = [...(await t('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => texte(m[1])), wb = await t('xl/workbook.xml'), rel = await t('xl/_rels/workbook.xml.rels'), ziel = {}, T = [];
  for (const m of rel.matchAll(/<Relationship\s[^>]*>/g)) ziel[/\sId="([^"]+)"/.exec(m[0])?.[1]] = /Target="([^"]+)"/.exec(m[0])?.[1];
  for (const m of wb.matchAll(/<sheet\s[^>]*>/g)) { const n = ent(/name="([^"]*)"/.exec(m[0])?.[1] || 'Tabelle'), z = ziel[/r:id="([^"]+)"/.exec(m[0])?.[1]] || '', x = await t(z[0] === '/' ? z.slice(1) : 'xl/' + z), R = [];
    for (const r of x.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) { const l = []; for (const c of (r[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const ref = /\br="([A-Z]+)/.exec(c[1])?.[1], i = ref ? [...ref].reduce((a, z) => a * 26 + z.charCodeAt(0) - 64, 0) - 1 : l.length, art = /\bt="(\w+)"/.exec(c[1])?.[1], w = /<v>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1]; l[i] = art === 's' ? ss[+w] ?? '' : art === 'inlineStr' ? texte(c[2] || '') : w == null ? '' : art === 'str' ? ent(w) : art === 'b' ? (w === '1' ? 'ja' : 'nein') : art === 'e' ? '' : +w; } R.push(Array.from(l, y => y ?? '')); }
    const a = ausZeilen(n, R); if (a) T.push(a); }
  return T;
}
function ausZeilen(name, R) { // Kopfzeile finden: erste Zeile mit den meisten Texten
  R = R.filter(r => r.some(x => !leer(x))); if (R.length < 2) return null; const n = R.slice(0, 15).map(r => r.filter(x => !leer(x) && typeof x === 'string' && isNaN(H.zahl(x))).length), k = n.indexOf(Math.max(...n)), da = {}; const spalten = Array.from({ length: Math.max(...R.map(r => r.length)) }, (_, i) => { let s = String(R[k][i] ?? '').replace(/\s+/g, ' ').trim() || 'Spalte ' + (i + 1); da[s] = (da[s] || 0) + 1; return da[s] > 1 ? s + ' ' + da[s] : s; });
  const Z = R.slice(k + 1); return { name, spalten, zahl: Z.length, zeilen: () => Z };
}
// Datei -> { art, tabellen:[{name, spalten, zahl, zeilen()}], hinweis } oder Fehler mit verständlichem Text
async function oeffne(b, name = '') {
  const kopf = String.fromCharCode(...b.subarray(0, 24));
  if (FB?.istFirebird(b)) { let f; try { f = FB.firebird(b); } catch (e) { throw /^(Seite|Zeile|Tabelle)|Offset|undefined|bounds/i.test(e.message) ? new Error('Die Datenbank ist unvollständig oder beschädigt. Bitte WinCASA auf allen Rechnern schließen und die Datei noch einmal kopieren.') : e; } return { art: f.version, tabellen: f.tabellen.map(t => ({ name: t.name, spalten: t.spalten, zahl: t.zeilen, zeilen: () => f.lies(t.name) })), get kaputt() { return f.kaputt.n; } }; }
  if (kopf.startsWith('PK')) { const Z = await entpacke(b), l = [...Z.keys()]; if (l.includes('xl/workbook.xml')) return { art: 'Excel', tabellen: await excel(Z) };
    const n = l.find(x => /\.(fdb|gdb|wincasa)$/i.test(x)) || l.find(x => /\.(xlsx|csv)$/i.test(x)) || (l.length === 1 ? l[0] : ''); if (!n) throw new Error('In dieser ZIP-Datei steckt keine Datenbank und keine Tabelle.'); if (Z.get(n).gesperrt) throw Object.assign(new Error('Diese Sicherung ist mit einem Kennwort geschützt.'), { sicherung: true }); return oeffne(await Z.get(n).hole(), n); }
  if (kopf.startsWith('7z\xBC\xAF') || kopf.startsWith('Rar!')) throw Object.assign(new Error('Das ist ein gepacktes Archiv, vermutlich eine Datensicherung.'), { sicherung: true });
  if (kopf.includes('Standard Jet DB') || kopf.includes('Standard ACE DB')) throw new Error('Das ist eine Access-Datenbank. Bitte die Mieterliste daraus als Excel oder CSV speichern und hier ablegen.');
  if (kopf.startsWith('\xD0\xCF\x11\xE0')) throw new Error('Das ist das alte Excel-Format. Bitte in Excel öffnen und als „.xlsx“ speichern.');
  if (b[0] === 0 && b[1] === 0) throw Object.assign(new Error('Das sieht nach einer Firebird-Datensicherung aus, nicht nach der Datenbank selbst.'), { sicherung: true });
  if (b.subarray(0, 4000).some(x => x === 0)) throw new Error('Dieses Dateiformat kennt Hausblick nicht.');
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } if ((t.split('\n')[0].match(/\t/g) || []).length > 1) t = t.split('\n').map(z => z.replace(/\r$/, '').split('\t').map(x => /[";]/.test(x) ? '"' + x.replace(/^"|"$/g, '').replace(/"/g, '""') + '"' : x).join(';')).join('\n');
  const a = ausZeilen(name.replace(/\.\w+$/, '') || 'Liste', H.csv(t)); if (!a) throw new Error('In dieser Datei steht keine Tabelle.'); return { art: 'CSV', tabellen: [a] };
}
// ---- Spalten erkennen
const zuDatum = x => { if (leer(x)) return ''; const n = typeof x === 'number' ? x : /^\d{5}(\.\d+)?$/.test(x) ? +x : NaN; if (n > 9000 && n < 80000) return H.plusTage('1899-12-30', Math.floor(n)); const d = H.datum(String(x)); return d && d > '1900' && d < '2100' ? d : ''; }, zuZahl = x => { const n = typeof x === 'number' ? x : H.zahl(String(x ?? '')); return isFinite(n) ? n : 0; };
const mail = x => /^\S+@\S+\.\S+$/.test(String(x).trim()), istZahl = x => typeof x === 'number' || /^\s*-?[\d.]+(,\d+)?\s*(€|EUR|m²|qm)?\s*$/.test(String(x));
const pos = (a, b) => x => { const n = zuZahl(x); return istZahl(x) && n >= a && n <= b; }, text = x => /[a-zäöü]/i.test(String(x));
// Feld: [Schlüssel, Bezeichnung, sehr passend, passend, passt nicht, Wertprüfung]
const FELDER = [
  ['haus', 'Haus oder Straße', /^(strasse|str|objekt|haus|liegenschaft|gebaeude|immobilie|objekt ?(name|bezeichnung|strasse|anschrift)|haus ?name|strasse.*hausn.*)$/, /strasse|\bstr\b|objekt|haus|liegenschaft|gebaeude|anschrift|bezeichnung/, /\bid\b|\bnr\b|nummer|geld|meister|neue|bank|firma|plz|ort\b|art\b|typ|verwalt/, text],
  ['hausnr', 'Hausnummer (falls getrennt)', /^(haus ?n(umme)?r|hnr|hausnummer)$/, /hausn(umme)?r|\bhnr\b/, /neue|bank/, x => /^\d+\s*[a-z]?([-\/]\d+)?$/i.test(String(x).trim())],
  ['plz', 'Postleitzahl', /^(plz|postleitzahl)$/, /plz|postleit/, /neue|bank|firma/, x => /^\d{4,5}$/.test(String(x).trim())],
  ['ort', 'Ort', /^(ort|stadt|wohnort|plz ort)$/, /\bort\b|stadt/, /neue|bank|geburt|firma|teil/, text],
  ['einheit', 'Wohnung oder Lage', /^(lage|wohnung|einheit|we|wohnungs? ?(name|nr|nummer|bezeichnung|lage)|einheit ?(name|nr|bezeichnung)|mieteinheit|etage)$/, /lage|wohnung|einheit|etage|geschoss|stockwerk|\bwe\b/, /\bid\b|flaeche|qm|anzahl|anteil/, () => true],
  ['flaeche', 'Wohnfläche', /^((wohn|nutz)?flaeche|qm|m2|wfl|groesse|flaeche ?(qm|m2)?|qm flaeche)$/, /flaeche|\bqm\b|\bm2\b|\bwfl\b/, /heiz|gesamt|garten/, pos(5, 5000)],
  ['zimmer', 'Zimmer', /^(zimmer|raeume|zimmer ?(anzahl|zahl)|anzahl ?zimmer)$/, /zimmer|raeume/, /\bid\b|temp/, pos(.5, 20)],
  ['name', 'Name', /^(name|nachname|mieter|mieter ?name|bewohner|bewohner ?name|eigentuemer|familienname|vollname|name ?1|mietpartei)$/, /nachname|name|mieter|bewohner|eigentuemer|partei/, /vor ?name|\bid\b|\bnr\b|nummer|bank|datei|firma|strasse|name ?2|konto|kurz|benutzer|\bart\b|typ/, text],
  ['vorname', 'Vorname (falls getrennt)', /^(vorname|vor ?name ?1?|rufname)$/, /vorname/, /2/, text],
  ['email', 'E-Mail', /^(e ?mail|mail|email ?adresse|e ?mail ?1)$/, /mail/, /2|zweit/, mail],
  ['tel', 'Telefon', /^(telefon|tel|mobil|handy|telefon ?(privat|1|nr|nummer)|rufnummer)$/, /telefon|\btel\b|mobil|handy|rufn/, /fax|\b2\b|dienst/, x => /\d{3}/.test(String(x))],
  ['iban', 'IBAN', /^iban$/, /iban/, /empf|vermiet|haus/, x => /^[A-Z]{2}\d{2}/.test(String(x).trim())],
  ['personen', 'Personen im Haushalt', /^(personen|personen ?(zahl|anzahl)|anzahl ?personen|bewohnerzahl)$/, /personen/, /\bid\b/, pos(1, 20)],
  ['beginn', 'Einzug oder Vertragsbeginn', /^(einzug|mietbeginn|beginn|vertragsbeginn|einzugsdatum|einzug ?(am|datum)|mieter ?seit|seit|von)$/, /einzug|beginn|seit/, /zahl|abrechn|ende|kuend/, x => !!zuDatum(x)],
  ['ende', 'Auszug oder Vertragsende', /^(auszug|mietende|ende|vertragsende|auszugsdatum|auszug ?(am|datum)|bis)$/, /auszug|ende\b/, /zahl|abrechn|send|laden|kalender/, x => !!zuDatum(x)],
  ['kalt', 'Kaltmiete oder Hausgeld', /^(kaltmiete|netto ?(kalt)?miete|grundmiete|miete|miete ?(kalt|netto)|nkm|hausgeld|wohngeld|kalt)$/, /kaltmiete|nettomiete|grundmiete|hausgeld|wohngeld|miete/, /warm|gesamt|brutto|neben|heiz|beginn|ende|art|seit|stell|garage|konto|\bid\b|erhoeh/, pos(1, 1e5)],
  ['bk', 'Vorauszahlung Nebenkosten', /^(nebenkosten|nk|bk|betriebskosten|nk ?vorauszahlung|bk ?vorauszahlung|nebenkosten ?vorauszahlung|vorauszahlung)$/, /nebenkosten|betriebskosten|\bnk\b|\bbk\b|vorauszahlung/, /heiz|\bid\b|schluessel|art|warm/, pos(0, 1e4)],
  ['hk', 'Vorauszahlung Heizung', /^(heizkosten|hk|heizkosten ?vorauszahlung|hk ?vorauszahlung|heizung)$/, /heizkosten|\bhk\b/, /\bid\b|schluessel|art\b|anteil/, pos(0, 1e4)],
  ['warm', 'Warmmiete (nur wenn Kaltmiete fehlt)', /^(warmmiete|gesamtmiete|bruttomiete|miete ?(gesamt|warm|brutto)|sollmiete)$/, /warmmiete|gesamtmiete|bruttomiete/, /\bid\b/, pos(1, 1e5)],
  ['kaution', 'Kaution', /^(kaution|kautions? ?(betrag|hoehe)|mietkaution)$/, /kaution/, /\bid\b|konto|datum|art|bank|iban|zins/, pos(0, 1e6)],
  ['rueckstand', 'Offener Betrag heute', /^(rueckstand|offen|offener ?betrag|saldo|offene ?posten)$/, /rueckstand|offener/, /datum/, istZahl],
  ['mea', 'Miteigentumsanteil', /^(mea|miteigentumsanteile?|anteil|anteile|tausendstel)$/, /\bmea\b|miteigentum|tausendstel/, /\bid\b/, pos(.01, 1e6)]];
function erkenne(spalten, Z) { // welche Spalte gehört zu welchem Feld?
  const pro = Z.length > 400 ? Z.filter((_, i) => i % Math.ceil(Z.length / 400) === 0) : Z, P = [];
  spalten.forEach((s, i) => { const teile = s.split(' · '), feld = nk(teile[teile.length - 1]), tab = nk(teile.length > 1 ? teile.slice(0, -1).join(' ') : ''), w = pro.map(r => r[i]).filter(x => !leer(x)); if (!w.length) return;
    for (const [k, , sehr, auch, nicht, wert] of FELDER) { let p = sehr.test(feld) ? 60 : auch.test(feld) ? 32 : 0; if (nicht.test(feld)) p -= 45; const q = w.filter(wert).length / w.length; if ((k === 'email' || k === 'iban') && q > .8) p += 60; if (p <= 0) continue; p += q > .7 ? 15 : q < .4 ? -40 : 0; p += 8 * w.length / pro.length;
      const T = { haus: /objekt|haus|liegen|gebaeude|immob/, plz: /objekt|haus|liegen|gebaeude/, ort: /objekt|haus|liegen|gebaeude/, hausnr: /objekt|haus|liegen|gebaeude/, einheit: /wohnung|einheit/, flaeche: /wohnung|einheit/, zimmer: /wohnung|einheit/, name: /bewohner|mieter|person|adress|eigent/, vorname: /bewohner|mieter|person|adress|eigent/, email: /bewohner|mieter|person|adress/, tel: /bewohner|mieter|person|adress/ }[k]; if (T && tab) p += T.test(tab) ? 14 : -12; if (p > 25) P.push([p, k, i]); } });
  const o = {}, weg = new Set(); for (const [, k, i] of P.sort((a, b) => b[0] - a[0] || a[2] - b[2])) if (o[k] == null && !weg.has(i)) { o[k] = i; weg.add(i); } return o;
}
// ---- Tabellen verknüpfen
const ROLLE = [[/bewohner|mieter|mietpartei|mietvertr|vertrag|eigentuemer/, 60], [/person|kontakt|adress/, 20]], RAUS = /log\b|protokoll|histor|temp|tmp|vorlage|version|benutzer|einstell|config|bericht|\bbuchung|zahlung|interessent|beirat|firma|handwerk|lieferant|bank\b/;
function hauptTabellen(T) { return T.map(t => { const n = nk(t.name); let p = ROLLE.find(r => r[0].test(n))?.[1] || 0; if (RAUS.test(n)) p -= 50; if (!t.zahl) p -= 100; const f = erkenne(t.spalten, t.zahl && t.zahl < 60000 ? t.zeilen().slice(0, 300) : []); for (const [k, x] of [['name', 25], ['beginn', 20], ['kalt', 20], ['vorname', 8], ['email', 8], ['einheit', 8], ['iban', 4], ['ende', 6]]) if (f[k] != null) p += x; return { t, p, f }; }).sort((a, b) => b.p - a.p || b.t.zahl - a.t.zahl); }
const stamm = s => nk(s).replace(/\b(id|nr|nummer|key|ref|fk|pk|tbl|t|k|lfd|kennung|no)\b/g, '').replace(/(id|nr)$/, '').trim(), aehnlich = (a, b) => a && b && a.length > 1 && b.length > 1 && (a === b || (a.length > 2 && b.startsWith(a)) || (b.length > 2 && a.startsWith(b)));
const schluesselArt = s => /(^|[ _])(id|nr|nummer|key|ref|kennung)$|id$|nr$/i.test(nk(s));
function schluessel(t) { // eindeutige Spalten einer Tabelle, je Wert die Zeile
  if (t.schl) return t.schl; const Z = t.zeilen(), L = []; if (Z.length < 60000) t.spalten.forEach((s, i) => { if (!(schluesselArt(s) || i === 0)) return; const m = new Map(); for (const r of Z) { const x = r[i]; if (leer(x) || m.has(String(x))) return; m.set(String(x), r); } if (m.size) L.push({ i, s, m }); }); return t.schl = L;
}
function verweise(t, T) { // Fremdschlüssel t -> andere Tabelle, nach Namen und Werten
  const Z = t.zeilen(), L = []; t.spalten.forEach((s, i) => { if (!schluesselArt(s)) return; const w = [...new Set(Z.slice(0, 4000).map(r => r[i]).filter(x => !leer(x) && x !== 0).map(String))]; if (!w.length) return; let best = null;
    for (const u of T) { if (u === t || !u.zahl) continue; const un = nk(u.name).replace(/ /g, ''), st = stamm(s).replace(/ /g, ''); for (const k of schluessel(u)) { const gleich = nk(k.s) === nk(s) && nk(s) !== 'id', nah = aehnlich(st, un) || aehnlich(st, un.replace(/(en|n|e|er|s)$/, '')); if (!gleich && !nah) continue; const q = w.filter(x => k.m.has(x)).length / w.length; if (q < .8) continue; const p = q + (nah ? 1 : 0) + (gleich ? .5 : 0) + (st === un ? .5 : 0); if (!best || p > best.p) best = { p, i, u, k }; } }
    if (best) L.push(best); }); return L.sort((a, b) => b.p - a.p);
}
function flach(haupt, T) { // alles, was an der Haupttabelle hängt, in eine breite Liste
  T = T.filter(t => t.zahl && t.zahl < 400000); const S = haupt.spalten.map(s => haupt.name + ' · ' + s), Z = haupt.zeilen().map(r => r.slice()), wege = [], drin = new Set([haupt]), vorn = [{ t: haupt, ab: 0 }], einheiten = [];
  while (vorn.length) { const { t, ab, tief = 0 } = vorn.shift(); if (tief > 3) continue;
    for (const v of verweise(t, T)) { if (drin.has(v.u)) continue; drin.add(v.u); const neu = S.length, breit = v.u.spalten.length, leerz = Array(breit).fill(null); S.push(...v.u.spalten.map(s => v.u.name + ' · ' + s)); for (const r of Z) { const x = v.k.m.get(String(r[ab + v.i])); r.push(...(x || leerz)); } wege.push(t.name + ' → ' + v.u.name); vorn.push({ t: v.u, ab: neu, tief: tief + 1 }); if (/wohnung|einheit/.test(nk(v.u.name)) && !einheiten.length) einheiten.push({ u: v.u, ab: neu, breit }); } }
  // Beträge, die je Mieter untereinander stehen (Miete, Nebenkosten, Heizung als einzelne Zeilen)
  for (const k of T) { if (drin.has(k)) continue; const v = verweise(k, [haupt, ...einheiten.map(e => e.u)])[0]; if (!v) continue; const f = k.spalten.map(nk), zi = f.findIndex(s => /betrag|summe|hoehe|wert|soll/.test(s)), ti = f.findIndex((s, i) => /art|bezeichn|text|typ|konto|position/.test(s) && !schluesselArt(k.spalten[i])), di = f.findIndex(s => /\bab\b|von|datum|gueltig|seit/.test(s)); if (zi < 0) { if (schluessel(k).some(q => q.i === v.i)) { drin.add(k); anhang(v, k.spalten.map((s, i) => [s, new Map(k.zeilen().map(r => [String(r[v.i]), r[i]]))]), k.name); } continue; }
    const g = new Map(), heute = H.iso(new Date()); if (/buchung|zahlung/.test(nk(k.name))) continue; for (const r of k.zeilen()) { if (leer(r[v.i])) continue; const l = ti < 0 ? 'Betrag' : String(r[ti] ?? 'Betrag').trim() || 'Betrag', d = di < 0 ? '' : zuDatum(r[di]); if (d > heute) continue; if (!g.has(l)) { if (g.size >= 14) break; g.set(l, new Map()); } const m = g.get(l), id = String(r[v.i]), alt = m.get(id); if (!alt || d >= alt.d) m.set(id, { d, w: r[zi] }); }
    if (g.size && g.size < 14) { drin.add(k); anhang(v, [...g].map(([l, m]) => [l, new Map([...m].map(([a, b]) => [a, b.w]))]), k.name); } }
  function anhang(v, L, name) { const basis = v.u === haupt ? 0 : einheiten.find(e => e.u === v.u).ab, ki = basis + v.k.i; S.push(...L.map(([l]) => name + ' · ' + l)); for (const r of Z) { const id = String(r[ki] ?? ''); for (const [, m] of L) r.push(m.get(id) ?? null); } wege.push(name + ' → ' + v.u.name); }
  // leere Wohnungen stehen nur in der Wohnungstabelle
  for (const e of einheiten) { const ks = schluessel(e.u)[0]; if (!ks) continue; const da = new Set(Z.map(r => String(r[e.ab + ks.i] ?? ''))), ver = verweise(e.u, T).map(v => ({ v, ab: S.findIndex(s => s === v.u.name + ' · ' + v.u.spalten[0]) })).filter(x => x.ab >= 0); for (const r of e.u.zeilen()) if (!da.has(String(r[ks.i]))) { const n = Array(S.length).fill(null); r.forEach((x, i) => n[e.ab + i] = x); for (const { v, ab } of ver) (v.k.m.get(String(r[v.i])) || []).forEach((x, i) => n[ab + i] = x); Z.push(n); } }
  const e0 = einheiten[0], k0 = e0 && schluessel(e0.u)[0]; return { spalten: S, zeilen: Z, wege, eid: k0 ? e0.ab + k0.i : null };
}
// ---- Aus der breiten Liste wird ein Bestand
function etage(s) { const t = norm(s); if (/\bdg\b|dach/.test(t)) return 90; if (/souterrain|\bug\b|keller|\bkg\b/.test(t)) return 0; if (/\beg\b|erdgesch|parterre|hochpart/.test(t)) return 0; const m = t.match(/(\d{1,2})\s*\.?\s*(og\b|obergesch|stock|etage)/) || t.match(/\bog\s*(\d{1,2})/); return m ? Math.min(30, +m[1]) : null; }
const seite = s => { const t = norm(s); return /mitte|\bmi\b/.test(t) ? 1 : /rechts|\bre\b|\br\b/.test(t) ? 2 : /links|\bli\b|\bl\b/.test(t) ? 0 : 1; };
function baue(Z, F, D, heute, neuId, weg, eid) {
  const w = (r, k) => F[k] == null || F[k] === '' ? '' : r[F[k]], s = (r, k) => String(w(r, k) ?? '').replace(/\s+/g, ' ').trim(), O = new Map(), E = new Map(), V = [], T = [], ohne = { einheit: 0, beginn: 0, miete: 0, flaeche: 0 }, m1 = heute.slice(0, 7) + '-01', FARBEN = ['#efb65a', '#e58f7b', '#9fcdb4', '#c4b5dd', '#8fb4d9', '#e9dcc0', '#c9cdd6', '#b9705a'];
  for (const o of D.objekte) O.set(norm(o.name).replace(/str(asse|\.)?\b/g, 'str').replace(/\W/g, ''), { o, alt: true }); const zaehl = {}, eindeutig = (o, n) => { const k = o + '|' + norm(n), z = zaehl[k] = (zaehl[k] || 0) + 1; return z > 1 ? n + ' (' + z + ')' : n; }; let doppelt = 0;
  for (const r of Z) {
    const nm = s(r, 'name'), vn = s(r, 'vorname'), mieter = (vn && !norm(nm).includes(norm(vn)) ? vn + ' ' : '') + nm, lage = s(r, 'einheit'); let hn = s(r, 'haus'); const hnr = s(r, 'hausnr'); if (hnr && !hn.endsWith(hnr)) hn = (hn + ' ' + hnr).trim(); hn ||= 'Haus ohne Namen'; if (!mieter && !lage && !s(r, 'flaeche')) continue;
    const hk = norm(hn).replace(/str(asse|\.)?\b/g, 'str').replace(/\W/g, ''); let h = O.get(hk); if (!h) { h = { o: { id: neuId(), name: hn.slice(0, 80), nr: (hn.match(/(\d+\s?[a-z]?)$/i) || [])[1] || '', ort: [s(r, 'plz').replace(/^(\d{4})$/, '0$1'), s(r, 'ort').replace(/^\d{5}\s*/, '')].filter(Boolean).join(' '), typ: weg ? 'weg' : 'miete', farbe: FARBEN[(D.objekte.length + O.size) % 8], dach: 'giebel', kappung: 20, verbrauchsanteil: 70, fern: true, baujahr: 0 } }; O.set(hk, h); }
    const n = lage || (mieter ? 'Wohnung ' + mieter : 'Wohnung'), ek = h.o.id + '|' + (eid != null && !leer(r[eid]) ? '#' + r[eid] : norm(n)); let e = E.get(ek); if (!e) { const da = h.alt && D.einheiten.find(x => x.objekt === h.o.id && norm(x.name) === norm(n)); if (!lage) ohne.einheit++; e = { alt: !!da, e: da || { id: neuId(), objekt: h.o.id, name: eindeutig(h.o.id, n.slice(0, 80)), etage: etage(n), pos: seite(n), flaeche: Math.max(0, zuZahl(w(r, 'flaeche'))), zimmer: Math.max(0, zuZahl(w(r, 'zimmer'))), typ: weg ? 'Eigentum' : /gewerbe|laden|buero|praxis/.test(norm(n)) ? 'Gewerbe' : /garage|stellpl|carport|tiefg/.test(norm(n)) ? 'Stellplatz' : 'Wohnung', vergleich: 0, eigentuemer: weg ? mieter : '', mea: Math.max(0, zuZahl(w(r, 'mea'))) } }; E.set(ek, e); if (!da && !(e.e.flaeche > 0)) ohne.flaeche++; }
    if (!mieter || /^(leer|leerstand|frei|unvermietet|n\.? ?n\.?)$/i.test(mieter)) continue; const beginn = zuDatum(w(r, 'beginn')), ende = zuDatum(w(r, 'ende')); if (D.vertraege.some(v => v.einheit === e.e.id && norm(v.mieter) === norm(mieter))) { doppelt++; continue; }
    if (!beginn) ohne.beginn++; let kalt = Math.max(0, zuZahl(w(r, 'kalt'))), bk = Math.max(0, zuZahl(w(r, 'bk'))), hkv = Math.max(0, zuZahl(w(r, 'hk'))); if (!kalt) kalt = Math.max(0, H.r2(zuZahl(w(r, 'warm')) - bk - hkv)); if (!kalt && (!ende || ende >= heute)) ohne.miete++; const b = beginn || (ende && ende < m1 ? ende.slice(0, 7) + '-01' : m1), ib = s(r, 'iban').replace(/\s/g, '').toUpperCase(), rs = zuZahl(w(r, 'rueckstand')), ka = Math.max(0, zuZahl(w(r, 'kaution')));
    V.push({ id: neuId(), einheit: e.e.id, mieter: mieter.slice(0, 120), personen: Math.max(1, Math.round(zuZahl(w(r, 'personen'))) || 1), email: mail(s(r, 'email')) ? s(r, 'email') : '', tel: s(r, 'tel').slice(0, 60), beginn: b, ...(beginn ? {} : { beginnUnklar: true }), ende: ende && ende >= b ? ende : null, art: weg ? 'hausgeld' : 'standard', mieten: [{ ab: b, kalt, bk, hk: hkv }], kontoAb: b > m1 ? b : m1, kaution: ka, kautionGezahlt: ka, sepa: false, ...(H.ibanOk(ib) ? { iban: ib } : {}), ...(rs ? { anfangssaldo: -rs } : {}), umzug: true });
  }
  // Überschneidungen: der ältere Vertrag endet am Tag vor dem neuen
  const je = {}; for (const v of V) (je[v.einheit] ||= []).push(v); for (const l of Object.values(je)) { l.sort((a, b) => a.beginn < b.beginn ? -1 : 1); for (let i = 0; i < l.length - 1; i++) if (!l[i].ende || l[i].ende >= l[i + 1].beginn) { const n = H.plusTage(l[i + 1].beginn, -1); T.push(l[i].mieter); if (n < l[i].beginn) l[i].weg = true; else l[i].ende = n; } }
  const VV = V.filter(v => !v.weg); for (const v of VV) if (v.ende && v.ende < heute) v.kautionFrei = true; // frühere Mieter nur als Verlauf, ohne offene Kaution
  for (const v of VV) if (v.kontoAb && v.ende && v.ende < v.kontoAb) v.kontoAb = v.beginn, v.mieten = v.mieten.map(m => ({ ...m, kalt: 0, bk: 0, hk: 0 }));
  for (const { o } of O.values()) { const l = [...E.values()].filter(x => !x.alt && x.e.objekt === o.id).map(x => x.e); if (!l.length) continue; const hoch = Math.max(0, ...l.map(e => e.etage != null && e.etage < 90 ? e.etage : 0)); let frei = l.filter(e => e.etage == null); for (const e of l) if (e.etage === 90) e.etage = hoch + 1; const proE = {}; frei.forEach((e, i) => e.etage = l.length === frei.length ? Math.floor(i / 2) : 0); for (const e of l.sort((a, b) => a.etage - b.etage || a.pos - b.pos || (a.name < b.name ? -1 : 1))) e.pos = (proE[e.etage] = (proE[e.etage] ?? -1) + 1); }
  return { objekte: [...O.values()].filter(x => !x.alt).map(x => x.o), einheiten: [...E.values()].filter(x => !x.alt).map(x => x.e), vertraege: VV, ohne, doppelt, gekuerzt: T, leer: [...E.values()].filter(x => !VV.some(v => v.einheit === x.e.id && H.aktiv(v, heute)) && !D.vertraege.some(v => v.einheit === x.e.id && H.aktiv(v, heute))).length };
}
const api = { oeffne, erkenne, hauptTabellen, flach, baue, FELDER, zuDatum, zuZahl, entpacke };
if (mod) module.exports = api; else root.HVTabellen = api;
})(this);
