// Zweiter Teil des Rechenkerns: Eigentümergemeinschaft, Beschlüsse, E-Rechnung, Journal, Antworten aus der Post. Ohne DOM.
(function (root) {
const H = typeof module !== 'undefined' ? require('./core.js') : root.HV, { r2, summe, norm, pad } = H;
// Verteilt einen Betrag centgenau, die Summe der Teile ist immer der Betrag
function verteile(betrag, gewichte) {
  const g = summe(gewichte), c = Math.round(betrag * 100), roh = gewichte.map(x => g ? c * x / g : 0), z = roh.map(Math.trunc); let rest = g ? c - summe(z) : 0;
  const f = roh.map((x, i) => [Math.abs(x - z[i]), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (let i = 0; rest; i++) { z[f[i % f.length][1]] += Math.sign(rest); rest -= Math.sign(rest); }
  return z.map(x => x / 100);
}
const jahrDoc = (D, o, J) => D.wegjahre.find(x => x.objekt === o && +x.jahr === +J);
function anteile(D, o, J, betrag, s, eh) {
  const w = (e, art) => +(D.verbrauch.find(z => z.einheit === e.id && +z.jahr === +J)?.[art]) || 0, g = f => verteile(betrag, eh.map(f));
  const ek = H.eigenerSchluessel(D, s); if (ek) return g(e => +ek.anteile?.[e.id] || 0); if (s === 'flaeche') return g(e => +e.flaeche || 0); if (s === 'einheit') return g(() => 1);
  if (s === 'personen') return g(e => +D.vertraege.find(v => v.einheit === e.id && !v.ende)?.personen || 1);
  if (['heizung', 'warmwasser', 'wasser'].includes(s) && summe(eh, e => w(e, s))) { if (s === 'wasser') return g(e => w(e, s)); const q = (+o.verbrauchsanteil || 70) / 100, v = r2(betrag * q), a = verteile(v, eh.map(e => w(e, s))), b = verteile(r2(betrag - v), eh.map(e => +e.flaeche || 0)); return a.map((x, i) => r2(x + b[i])); }
  return g(e => +e.mea || 0);
}
function wegPlan(D, objektId, jahr) { // Wirtschaftsplan mit Hausgeld je Einheit
  const o = D.objekte.find(x => x.id === objektId), eh = D.einheiten.filter(e => e.objekt === objektId), p = jahrDoc(D, objektId, jahr), pos = p?.plan || [];
  const z = pos.map(k => anteile(D, o, jahr, +k.betrag, k.schluessel, eh)), rl = verteile(+p?.zufuehrung || 0, eh.map(e => +e.mea || 0)), summeKosten = r2(summe(pos, k => +k.betrag));
  return { doc: p, pos, summeKosten, zufuehrung: +p?.zufuehrung || 0, gesamt: r2(summeKosten + (+p?.zufuehrung || 0)), einheiten: eh.map((e, i) => { const kosten = r2(summe(z, x => x[i])), jahrsumme = r2(kosten + rl[i]); return { e, kosten, ruecklage: rl[i], jahr: jahrsumme, monat: Math.ceil(jahrsumme / 12) }; }) };
}
// Jahresabrechnung: Kosten je Einheit gegen beschlossenes Hausgeld-Soll, Unterschied = Abrechnungsspitze (§ 28 Abs. 2 WEG)
function wegAbrechnung(D, objektId, jahr) {
  const o = D.objekte.find(x => x.id === objektId), eh = D.einheiten.filter(e => e.objekt === objektId), p = jahrDoc(D, objektId, jahr) || {}, alle = D.kosten.filter(k => k.objekt === objektId && +k.jahr === +jahr), kosten = alle.filter(k => !k.ausRuecklage), entnahmen = alle.filter(k => k.ausRuecklage), stand = jahr + '-12-31' < D.stand ? jahr + '-12-31' : D.stand;
  const teil = kosten.map(k => anteile(D, o, jahr, +k.betrag, k.schluessel, eh)), lohn = kosten.map(k => anteile(D, o, jahr, +k.lohn35a || 0, k.schluessel, eh)), rl = verteile(+p.zufuehrung || 0, eh.map(e => +e.mea || 0)), meaSum = summe(eh, e => +e.mea || 0);
  const zeilen = eh.map((e, i) => {
    const vs = D.vertraege.filter(v => v.einheit === e.id && v.art === 'hausgeld'); let soll = 0, ist = 0;
    for (const v of vs) { for (let m = 1; m <= 12; m++) soll += H.soll(v, jahr + '-' + pad(m)).ges; ist += summe(H.konto(v, D.zahlungen, stand).monate.filter(m => m.ym.startsWith(String(jahr)) && !m.posten), m => m.bezahlt); }
    const ks = r2(summe(teil, t => t[i])), ges = r2(ks + rl[i]); return { e, v: vs.find(v => !v.ende) || vs[0], pos: kosten.map((k, j) => ({ k, anteil: teil[j][i] })), kosten: ks, ruecklage: rl[i], gesamt: ges, soll: r2(soll), ist: r2(ist), rueckstand: r2(Math.max(0, soll - ist)), spitze: r2(ges - soll), lohn: r2(summe(lohn, t => t[i])) };
  });
  const k = r2(summe(kosten, x => +x.betrag)), en = r2(summe(entnahmen, x => +x.betrag)), soll = r2(summe(zeilen, z => z.soll)), ist = r2(summe(zeilen, z => z.ist)), ru = r2(soll - ist);
  const zuIst = r2(Math.max(0, (+p.zufuehrung || 0) - Math.max(0, ru))), rlSoll = r2((+p.anfang || 0) + (+p.zufuehrung || 0) + (+p.zinsen || 0) - en), giroSoll = r2((+p.giroAnfang || 0) + ist - k - (+p.zufuehrung || 0));
  const hinweise = []; if (!meaSum) hinweise.push('Es fehlen Miteigentumsanteile. Ohne sie lässt sich nichts verteilen.'); if (!kosten.length) hinweise.push('Für ' + jahr + ' sind noch keine Kosten erfasst.');
  if (p.giro != null && p.giro !== '' && Math.abs(p.giro - giroSoll) > .01) hinweise.push('Das Girokonto geht nicht auf: rechnerisch ' + giroSoll.toFixed(2).replace('.', ',') + ' €, eingetragen ' + (+p.giro).toFixed(2).replace('.', ',') + ' €. Bitte Buchungen und Anfangsstand prüfen.');
  if (p.rkonto != null && p.rkonto !== '' && Math.abs(p.rkonto - rlSoll) > .01) hinweise.push('Das Rücklagenkonto weicht vom rechnerischen Stand (' + rlSoll.toFixed(2).replace('.', ',') + ' €) ab.');
  return { o, jahr, doc: p, kosten, entnahmen, zeilen, summeKosten: k, summeEntnahmen: en, soll, ist, rueckstand: ru, nach: r2(summe(zeilen, z => Math.max(0, z.spitze))), gut: r2(-summe(zeilen, z => Math.min(0, z.spitze))), ruecklage: { anfang: +p.anfang || 0, zufuehrung: +p.zufuehrung || 0, davonEingegangen: zuIst, zinsen: +p.zinsen || 0, entnahmen: en, ende: rlSoll }, giroSoll, hinweise };
}
// ---- Runden: Themen sammeln, abstimmen, dokumentieren
function teilnehmer(D, objektId, kreis = 'eigentuemer') { // je Person ein Zugang, auch bei mehreren Einheiten
  const eh = D.einheiten.filter(e => !objektId || e.objekt === objektId), L = [];
  for (const e of eh) { const v = D.vertraege.find(v => v.einheit === e.id && H.aktiv(v, D.stand)), eig = kreis === 'eigentuemer'; if (!eig && (!v || v.art === 'hausgeld')) continue; const name = eig ? e.eigentuemer || v?.mieter : v.mieter; if (!name) continue;
    const key = norm(name).replace(/\W+/g, '-') + (eig ? '' : '-' + e.id), da = L.find(x => x.key === key); if (da) { da.eids.push(e.id); da.mea += +e.mea || 0; da.email ||= v?.email || ''; } else L.push({ key, name, email: v?.email || '', eids: [e.id], mea: +e.mea || 0, vertrag: v?.id || '' }); }
  return L;
}
function rundeErgebnis(r, top, eh) {
  const st = top.stimmen || {}, alle = eh.filter(e => r.teilnehmer.some(t => t.eids.includes(e.id)));
  if (top.optionen) { const n = top.optionen.map(() => 0); let da = 0; for (const t of r.teilnehmer) { const w = st[t.eids[0]]?.w; if (w != null && n[w] != null) { n[w]++; da++; } } return { zahl: n, da, von: r.teilnehmer.length, bester: da ? n.indexOf(Math.max(...n)) : -1 }; }
  const g = { ja: 0, nein: 0, enth: 0, meaJa: 0 }, kopf = new Set(), pr = r.prinzip || 'kopf';
  for (const e of alle) { const w = st[e.id]?.w; if (!(w in g) || w === 'meaJa') continue; if (w === 'ja') g.meaJa += +e.mea || 0; if (pr === 'kopf') { if (kopf.has(e.eigentuemer)) continue; kopf.add(e.eigentuemer); g[w]++; } else g[w] += pr === 'mea' ? +e.mea || 0 : 1; }
  const n = pr === 'mea' ? summe(alle, e => +e.mea || 0) : pr === 'kopf' ? new Set(alle.map(e => e.eigentuemer)).size : alle.length, meaSum = summe(eh, e => +e.mea || 0), fehlt = r.teilnehmer.filter(t => !st[t.eids[0]]), ab = g.ja + g.nein;
  let ok, regel;
  if (r.art === 'stimmung') { ok = g.ja > g.nein; regel = 'Unverbindliches Stimmungsbild, kein Beschluss.'; }
  else if (r.art === 'umlauf' && !top.absenkung) { ok = alle.length > 0 && alle.every(e => st[e.id]?.w === 'ja'); regel = 'Umlaufbeschluss: Alle Eigentümer müssen zustimmen (§ 23 Abs. 3 Satz 1 WEG).'; }
  else if (top.mehrheit === 'dreiviertel') { ok = ab > 0 && g.ja >= ab * .75; regel = 'Drei Viertel der abgegebenen Stimmen nötig (§ 23 Abs. 1a WEG).'; }
  else { ok = g.ja > g.nein; regel = r.art === 'umlauf' ? 'Einfache Mehrheit, weil die Versammlung das für diesen Punkt vorher beschlossen hat (§ 23 Abs. 3 Satz 2 WEG).' : 'Einfache Mehrheit der abgegebenen Stimmen (§ 25 Abs. 1 WEG).'; }
  const zweiDrittel = ab > 0 && g.ja > ab * 2 / 3 && g.meaJa > meaSum / 2;
  return { ...g, n, da: r.teilnehmer.length - fehlt.length, von: r.teilnehmer.length, fehlt, beschlossen: ok, regel, kosten: top.mehrheit === 'bau' && ok ? (zweiDrittel ? 'Mehr als zwei Drittel der Stimmen und über die Hälfte der Anteile: Die Kosten tragen grundsätzlich alle (§ 21 Abs. 2 WEG).' : 'Die Kosten tragen nur die Zustimmenden, außer die Maßnahme macht sich in angemessener Zeit bezahlt (§ 21 Abs. 2 und 3 WEG).') : '' };
}
// ---- Post: Antworten verstehen
const ohneZitat = t => { const l = String(t || '').replace(/\r/g, '').split('\n'), i = l.findIndex(z => /^\s*>|^\s*(Am|On) .{8,120}(schrieb|wrote)|^-{2,}\s*(Urspr|Original|Weitergeleitet)|^_{8,}|^(Von|From): /i.test(z)); return (i < 0 ? l : l.slice(0, i)).join('\n').trim(); };
function antwortLesen(betreff, text) { // Code aus dem Betreff, Wahl aus Knopf oder erster Zeile
  const m = String(betreff || '').match(/\[HB-([A-Za-z0-9]+)(?:-([A-Za-z0-9]+))?(?:-([A-Za-z0-9]+))?\]/); if (!m) return null;
  const rein = ohneZitat(text), z = norm(rein.split('\n').find(x => x.trim()) || '').replace(/[.!\s]+$/, '');
  const frei = { ja: 'ja', 'ja ich stimme zu': 'ja', 'ich stimme zu': 'ja', nein: 'nein', 'nein ich stimme nicht zu': 'nein', enthaltung: 'enth', 'ich enthalte mich': 'enth' }[z.replace(/,/g, '')] || '', re = /^(re|aw|antw|fwd|wg):/i.test(String(betreff).trim());
  return { code: m[1], teil: m[2] || '', wahl: (!re && m[3]) || '', frei, text: rein, zusatz: !frei && /\b(ja|nein)\b/.test(z) };
}
const zaehlerLesen = t => Object.fromEntries([['heizung', /heiz\w*/], ['warmwasser', /warmwasser/], ['wasser', /(?:kaltwasser|wasser gesamt|(?<!warm)wasser)/], ['strom', /strom/]].map(([k, re]) => { const m = norm(ohneZitat(t)).match(new RegExp(re.source + '[^\\d\\n]{0,30}(\\d[\\d.]*(?:,\\d+)?)')); return [k, m ? H.zahl(m[1].includes(',') ? m[1] : m[1].replace(/\.(?=\d{3})/g, '')) : null]; }).filter(x => x[1] != null));
function ablesung(D, eid, jahr, staende) { // aus Zählerständen wird Verbrauch, sobald ein Vorjahresstand da ist
  const da = D.verbrauch.find(z => z.einheit === eid && +z.jahr === +jahr) || { id: 'm' + eid + '-' + jahr, einheit: eid, jahr: +jahr }, vor = D.verbrauch.find(z => z.einheit === eid && +z.jahr === jahr - 1)?.stand || {}, n = { ...da, stand: { ...da.stand, ...staende } }, ohne = [];
  for (const k of ['heizung', 'warmwasser', 'wasser']) if (staende[k] != null) { if (vor[k] != null && staende[k] >= vor[k]) n[k] = r2(staende[k] - vor[k]); else ohne.push(k); }
  return { doc: n, ohne };
}
// ---- E-Rechnung (XRechnung, ZUGFeRD-XML)
function erechnung(t) {
  const w = (...p) => H.xmlWert(t, ...p); let r;
  if (/CrossIndustryInvoice/.test(t)) { const d = w('ExchangedDocument', 'DateTimeString'); r = { firma: w('SellerTradeParty', 'Name'), nummer: w('ExchangedDocument', 'ID'), datum: d.replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3'), betrag: +w('SpecifiedTradeSettlementHeaderMonetarySummation', 'GrandTotalAmount'), iban: w('PayeePartyCreditorFinancialAccount', 'IBANID'), text: H.xmlTeile(t, 'SpecifiedTradeProduct').map(x => H.xmlWert(x, 'Name')).join(', ') }; }
  else if (/<(\w+:)?Invoice[\s>]/.test(t)) r = { firma: w('AccountingSupplierParty', 'PartyName', 'Name') || w('AccountingSupplierParty', 'RegistrationName'), nummer: H.xmlWert(t.replace(/<(\w+:)?(AccountingSupplierParty|InvoiceLine)[\s\S]*/, ''), 'ID'), datum: w('IssueDate'), betrag: +w('LegalMonetaryTotal', 'TaxInclusiveAmount'), iban: w('PayeeFinancialAccount', 'ID'), text: H.xmlTeile(t, 'InvoiceLine').map(x => H.xmlWert(x, 'Item', 'Name')).join(', ') };
  if (!r || !(r.betrag > 0)) throw new Error('Das ist keine lesbare E-Rechnung.');
  const k = H.kategorie(r.firma + ' ' + r.text); return { ...r, art: k?.[1] || 'Reparaturen', schluessel: k?.[2] || 'nicht' };
}
// ---- Journal: jeder Eintrag enthält die Prüfsumme des vorigen
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => pad(x.toString(16))).join('');
const kanon = x => Array.isArray(x) ? '[' + x.map(kanon).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + kanon(x[k])).join(',') + '}' : JSON.stringify(x ?? null);
async function versiegeln(e, vor) { const x = { ...e, vor: vor || '' }; delete x.hash; return { ...x, hash: await sha(kanon(x)) }; }
async function journalPruefen(J) {
  const l = [...J].sort((a, b) => a.nr - b.nr || (a.zeit < b.zeit ? -1 : 1)), da = new Set(['']), f = [];
  for (const e of l) { const { hash, ...x } = e; if (await sha(kanon(x)) !== hash) f.push('Eintrag ' + e.nr + ' wurde nachträglich verändert.'); if (!da.has(e.vor)) f.push('Vor Eintrag ' + e.nr + ' fehlt ein Eintrag.'); da.add(e.hash); }
  return { ok: !f.length, fehler: f, anzahl: l.length, letzter: l[l.length - 1] };
}
// GiroCode (EPC069-12) für Banking-Apps
const girocode = (name, iban, betrag, zweck) => H.ibanOk(iban) && betrag >= .01 ? ['BCD', '002', '1', 'SCT', '', name.slice(0, 70), iban.replace(/\s/g, ''), 'EUR' + betrag.toFixed(2), '', '', zweck.slice(0, 140)].join('\n') : '';
// Was noch fehlt, als einzelne kurze Fragen statt Formular
function luecken(D) {
  const F = [], s = D.setup, O = id => D.objekte.find(o => o.id === id), ort = e => (O(e.objekt)?.name || '') + ', ' + e.name; if (!D.objekte.length) return F;
  if (!s.name) F.push({ key: 's-name', c: 'setup', feld: 'name', frage: 'Welcher Name soll unter Ihren Briefen stehen?', warum: 'Erscheint in jedem Brief und jeder E-Mail.' });
  if (!s.iban) F.push({ key: 's-iban', c: 'setup', feld: 'iban', art: 'iban', frage: 'Auf welches Konto geht die Miete?', warum: 'Dann steht die IBAN samt QR-Code zum Scannen in jedem Brief.' });
  for (const e of D.einheiten) { const v = D.vertraege.find(v => v.einheit === e.id && H.aktiv(v, D.stand)), weg = O(e.objekt)?.typ === 'weg';
    if (!(+e.flaeche > 0)) F.push({ key: 'fl' + e.id, c: 'einheiten', id: e.id, feld: 'flaeche', art: 'zahl', frage: 'Wie groß ist die Wohnung ' + ort(e) + '?', warum: 'Quadratmeter, nötig für die Abrechnung.', einheit: 'm²' });
    if (weg && !(+e.mea > 0)) F.push({ key: 'mea' + e.id, c: 'einheiten', id: e.id, feld: 'mea', art: 'zahl', frage: 'Wie viele Miteigentumsanteile hat ' + ort(e) + '?', warum: 'Steht in der Teilungserklärung.' });
    if (v && v.beginnUnklar) F.push({ key: 'bg' + v.id, c: 'vertraege', id: v.id, feld: 'beginn', art: 'date', frage: (weg ? 'Seit wann gehört die Wohnung ' : 'Seit wann wohnt ') + v.mieter + (weg ? '?' : ' hier?'), warum: 'Davon hängen Kündigungsfrist und Abrechnung ab.' });
    if (v && !v.email) F.push({ key: 'em' + v.id, c: 'vertraege', id: v.id, feld: 'email', art: 'email', frage: 'Wie lautet die E-Mail-Adresse von ' + v.mieter + '?', warum: 'Damit laufen Briefe, Zählerstände und Abstimmungen von selbst.' }); }
  for (const o of D.objekte) { if (!+o.baujahr) F.push({ key: 'bj' + o.id, c: 'objekte', id: o.id, feld: 'baujahr', art: 'zahl', frage: 'Wann wurde ' + o.name + ' gebaut?', warum: 'Das Jahr genügt.' }); if (!o.energieausweis) F.push({ key: 'ea' + o.id, c: 'objekte', id: o.id, feld: 'energieausweis', art: 'date', frage: 'Bis wann gilt der Energieausweis von ' + o.name + '?', warum: 'Dann erinnert Hausblick rechtzeitig.' }); }
  for (const e of D.einheiten) if (O(e.objekt)?.typ !== 'weg' && e.typ !== 'Gewerbe' && !(+e.vergleich > 0)) F.push({ key: 'vg' + e.id, c: 'einheiten', id: e.id, feld: 'vergleich', art: 'zahl', frage: 'Welche Vergleichsmiete gilt für ' + ort(e) + '?', warum: 'Euro je m² aus dem Mietspiegel, zeigt mögliche Erhöhungen.', einheit: '€/m²' });
  return F;
}
// ---- Schnellerfassung: „Yilmaz Heizung kalt“ oder „Brandt 595“ genügt
const FAELLE = [['heizung', 'Heizung', /heiz|kalt\b|therme|warmwasser/, /sanitaer|heizung/, t => +t.slice(5, 7) < 5 || +t.slice(5, 7) > 9], ['wasser', 'Wasser, Rohr', /wasser|rohr|undicht|tropf|nass|abfluss|verstopf|toilette|\bwc\b|spuelung/, /sanitaer/, () => true], ['strom', 'Strom, Licht', /strom|licht|sicherung|steckdose|klingel|elektr/, /elektr/, () => false], ['fenster', 'Fenster, Tür', /fenster|tuer|rolll?ad|schloss\b/, /schreiner|tischler|fenster|schluessel|hausmeister/, () => false], ['schluessel', 'Schlüssel', /schluessel|ausgesperrt/, /schluessel|hausmeister/, () => false], ['schimmel', 'Schimmel, Feuchte', /schimmel|feucht|fleck/, /maler|dach|sanitaer/, () => false], ['laerm', 'Lärm, Streit', /laerm|laut|streit|musik/, null, () => false], ['aufzug', 'Aufzug', /aufzug|fahrstuhl/, /aufzug/, () => false], ['muell', 'Müll, Reinigung', /muell|treppenhaus|sauber|reinig|sperrmuell/, /reinigung|hausmeister/, () => false], ['sonst', 'Etwas anderes', null, null, () => false]];
const umlaut = s => norm(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'), fall = t => FAELLE.find(f => f[2]?.test(umlaut(t))) || FAELLE[9], firmaFuer = (D, f) => f[3] ? D.partner.find(p => f[3].test(umlaut(p.gewerk || ''))) : null;
function schnellLesen(text, D) { // findet Person, Haus, Betrag und Rest des Satzes
  const t = umlaut(text), W = t.split(/[\s,;:]+/).filter(Boolean), roh = text.trim().split(/[\s,;:]+(?!\d)/).filter(Boolean), nb = new Set(), leute = D.vertraege.filter(v => H.aktiv(v, D.stand)).map(v => { const e = D.einheiten.find(e => e.id === v.einheit), o = D.objekte.find(o => o.id === e?.objekt), nn = umlaut(v.mieter).split(/[\s,&.]+/).filter(w => w.length > 1 && !['familie', 'und', 'dr'].includes(w)), ort = umlaut((o?.name || '') + ' ' + (e?.name || '')).split(/[\s.]+/).filter(w => w.length > 2); let p = 0; for (const w of W) { if (w.length < 2) continue; if (nn.includes(w)) p += 10; else if (w.length > 2 && nn.some(n => n.startsWith(w))) p += 6; else if (w.length > 3 && ort.some(n => n.startsWith(w))) p += 2; } return { v, e, o, p }; }).filter(x => x.p > 0).sort((a, b) => b.p - a.p);
  const m = text.match(/(?:^|\s)(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:€|euro|eur)?(?=\s|$)/i), best = leute[0], sicher = best && best.p >= 6 && (!leute[1] || leute[1].p < best.p) ? best : null; let rest = roh; if (sicher) { const nn = umlaut(sicher.v.mieter).split(/[\s,&.]+/); rest = roh.filter(w => { const u = umlaut(w); return !(u.length > 2 && nn.some(n => n.startsWith(u)) || u === 'familie'); }); }
  const satz = rest.join(' ').trim(), betrag = m && !fall(satz)[2] ? H.zahl(m[1]) : 0; return { leute, sicher, betrag: betrag > 0 ? betrag : 0, rest: betrag ? '' : satz, fall: satz && !betrag ? fall(satz) : null };
}
const api = { FAELLE, umlaut, fall, firmaFuer, schnellLesen, verteile, wegPlan, wegAbrechnung, teilnehmer, rundeErgebnis, ohneZitat, antwortLesen, zaehlerLesen, ablesung, erechnung, sha, kanon, versiegeln, journalPruefen, girocode, luecken };
if (typeof module !== 'undefined') module.exports = Object.assign(H, api); else Object.assign(root.HV, api);
})(this);
