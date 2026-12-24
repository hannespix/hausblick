// Rechenkern: reine Funktionen ohne DOM. Läuft im Browser (window.HV) und in Node (Tests).
(function (root) {
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1, 12); };
const plusTage = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const tage = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const plusMon = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + pad(t % 12 + 1); };
const monAbst = (a, b) => { const [y, m] = a.split('-').map(Number), [Y, M] = b.split('-').map(Number); return (Y - y) * 12 + M - m; };
const monTage = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const monEnde = ym => ym + '-' + pad(monTage(ym));
const plusMonTag = (s, n) => { const ym = plusMon(s.slice(0, 7), n); return ym + '-' + pad(Math.min(+s.slice(8, 10), monTage(ym))); };
const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
const summe = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);

// ---- Kalender
function ostern(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114;
  return y + '-' + pad(Math.floor(n / 31)) + '-' + pad(n % 31 + 1);
}
function feiertag(s) { // nur bundesweite Feiertage
  const y = +s.slice(0, 4), md = s.slice(5), o = ostern(y);
  return ['01-01', '05-01', '10-03', '12-25', '12-26'].includes(md) || [-2, 1, 39, 50].some(n => plusTage(o, n) === s);
}
// dritter Werktag des Monats. Zahlung: Samstag zählt nicht mit. Kündigung: Samstag zählt, außer er wäre der letzte Tag.
const werktage = new Map(), dritterWerktag = (ym, sam) => { const k = ym + !!sam; let t = werktage.get(k); if (!t) werktage.set(k, t = rechneWerktag(ym, sam)); return t; };
function rechneWerktag(ym, samstagZaehlt) {
  let n = 0, d = ym + '-01';
  for (;; d = plusTage(d, 1)) {
    const w = dt(d).getDay();
    if (w === 0 || feiertag(d)) continue;
    if (w === 6 && (!samstagZaehlt || n >= 2)) continue;
    if (++n === 3) return d;
  }
}
// § 573c BGB: Vertragsende bei Zugang der Kündigung am Tag s
function kuendigungsEnde(s, beginn, vonVermieter) {
  const ym = s.slice(0, 7), jahre = tage(beginn, s) / 365.25;
  const extra = vonVermieter ? (jahre >= 8 ? 6 : jahre >= 5 ? 3 : 0) : 0;
  return monEnde(plusMon(ym, (s <= dritterWerktag(ym, true) ? 2 : 3) + extra));
}

// ---- Mietkonto
function miete(v, ym) { // gültige Mietstufe im Monat
  const l = [...(v.mieten || [])].sort((a, b) => a.ab < b.ab ? -1 : 1);
  let r = l[0] || { kalt: 0, bk: 0, hk: 0 };
  for (const m of l) if (m.ab.slice(0, 7) <= ym) r = m;
  return r;
}
function anteilMonat(v, ym) { // bewohnter Anteil des Monats
  const t = monTage(ym), a = v.beginn > ym + '-01' ? v.beginn : ym + '-01', e = v.ende && v.ende < monEnde(ym) ? v.ende : monEnde(ym);
  return a > e ? 0 : (tage(a, e) + 1) / t;
}
function soll(v, ym) {
  const q = anteilMonat(v, ym), m = miete(v, ym);
  const kalt = r2(m.kalt * q), bk = r2((+m.bk || 0) * q), hk = r2((+m.hk || 0) * q);
  if (!v.minderungen?.length && !+v.ust) return { kalt, bk, hk, ges: r2(kalt + bk + hk) };
  const minderung = minderungMonat(v, ym), netto = r2(kalt + bk + hk - minderung), ust = r2(netto * (+v.ust || 0) / 100); // Minderung von der Bruttomiete, Umsatzsteuer nur bei Gewerbe
  return { kalt, bk, hk, ...(minderung ? { minderung } : {}), ...(ust ? { ust } : {}), ges: r2(netto + ust) };
}
function minderungMonat(v, ym) { // § 536 BGB: Prozentsatz der Bruttomiete, nach Tagen
  const m = miete(v, ym), voll = (+m.kalt || 0) + (+m.bk || 0) + (+m.hk || 0), T = monTage(ym); let s = 0;
  for (const x of v.minderungen || []) { let a = ym + '-01', e = monEnde(ym); if (x.von > a) a = x.von; if (v.beginn > a) a = v.beginn; if (x.bis && x.bis < e) e = x.bis; if (v.ende && v.ende < e) e = v.ende; if (a <= e) s += voll * Math.min(100, +x.prozent || 0) / 100 * (tage(a, e) + 1) / T; }
  return r2(Math.min(s, voll * anteilMonat(v, ym)));
}
const aktiv = (v, tag) => v.beginn <= tag && (!v.ende || v.ende >= tag);
// Zahlungen je Vertrag und fertige Konten merken, damit große Bestände schnell bleiben. Gilt, solange dieselbe Liste unverändert ist
const kartei = new WeakMap(), nachVertrag = z => { let k = kartei.get(z); if (!k || k.n !== z.length) { k = { n: z.length, l: new Map(), fertig: new WeakMap() }; for (const x of z) { const a = k.l.get(x.vertrag); a ? a.push(x) : k.l.set(x.vertrag, [x]); } kartei.set(z, k); } return k; };
const zahlungenVon = (z, id) => nachVertrag(z).l.get(id) || [];
function konto(v, zahlungen, stand) {
  const m = nachVertrag(zahlungen).fertig, merkmal = [stand, v.mieten, v.posten, v.beginn, v.ende, v.kontoAb, v.anfangssaldo, v.minderungen, v.ust, v.kalt, v.bk, v.hk]; let l = m.get(v); if (!l) m.set(v, l = []);
  const da = l.find(x => x.merkmal.every((y, i) => y === merkmal[i])); if (da) return da.k; const k = rechneKonto(v, zahlungen, stand); l.unshift({ merkmal, k }); if (l.length > 16) l.pop(); return k;
}
function rechneKonto(v, zahlungen, stand) { // Zahlungen werden der ältesten offenen Forderung zugerechnet
  const von = (v.kontoAb || v.beginn).slice(0, 7), posten = (v.posten || []).filter(p => p.datum <= stand);
  let geld = summe(zahlungenVon(zahlungen, v.id).filter(z => z.datum <= stand), z => z.betrag) + (+v.anfangssaldo || 0) - summe(posten.filter(p => p.betrag < 0), p => p.betrag);
  const gezahlt = geld, dran = [];
  for (let ym = von; ym <= stand.slice(0, 7); ym = plusMon(ym, 1)) {
    const s = soll(v, ym); if (!s.ges) continue;
    const faellig = dritterWerktag(ym); if (faellig > stand) break;
    dran.push({ ym, soll: s, faellig });
  }
  for (const p of posten) if (p.betrag > 0) dran.push({ ym: p.datum.slice(0, 7), soll: { kalt: 0, bk: 0, hk: 0, ges: p.betrag }, faellig: p.datum, posten: p.text }); // Nachzahlungen und Sonderumlagen
  dran.sort((x, y) => x.faellig < y.faellig ? -1 : x.faellig > y.faellig ? 1 : 0);
  const monate = dran.map(m => { const b = Math.max(0, Math.min(m.soll.ges, r2(geld))); geld = r2(geld - b); return { ...m, bezahlt: r2(b), offen: r2(m.soll.ges - b) }; });
  const saldo = r2(gezahlt - summe(monate, m => m.soll.ges));
  return { monate, saldo, offen: Math.max(0, -saldo), rest: Math.max(0, saldo) };
}
const BASIS = [['2023-01-01', 1.62], ['2023-07-01', 3.12], ['2024-01-01', 3.62], ['2024-07-01', 3.37], ['2025-01-01', 2.27], ['2025-07-01', 1.27], ['2026-01-01', 1.27], ['2026-07-01', 1.52]];
function verzugszins(betrag, ab, bis, basis = BASIS, aufschlag = 5) {
  let z = 0;
  for (let d = plusTage(ab, 1); d <= bis; ) {
    let i = basis.length - 1; while (i > 0 && basis[i][0] > d) i--;
    const naechst = basis[i + 1] ? plusTage(basis[i + 1][0], -1) : bis, e = naechst < bis ? naechst : bis;
    z += betrag * (basis[i][1] + aufschlag) / 100 * (tage(d, e) + 1) / 365;
    d = plusTage(e, 1);
  }
  return r2(z);
}
// § 543 Abs. 2 Nr. 3, § 569 Abs. 3 BGB: Schwelle für die fristlose Kündigung bei Wohnraum
function kuendigungsreif(k) {
  const mo = k.monate.filter(m => !m.posten), o = mo.filter(m => m.offen > 0); if (!o.length) return false; // nur Miete zählt, keine Nachzahlung
  const mm = mo[mo.length - 1].soll.ges, l = mo.slice(-2);
  return summe(o, m => m.offen) >= 2 * mm || (l.length === 2 && l.every(m => m.offen > 0) && l[0].offen + l[1].offen > mm);
}

// ---- Betriebskosten
const STUFEN = [[12, 0], [17, 10], [22, 20], [27, 30], [32, 40], [37, 50], [42, 60], [47, 70], [52, 80], [Infinity, 95]];
const co2Stufe = kgm2 => { const i = STUFEN.findIndex(s => kgm2 < s[0]); return { stufe: i + 1, vermieter: STUFEN[i][1] }; };
const GRAD = [170, 150, 130, 80, 40, 40 / 3, 40 / 3, 40 / 3, 30, 80, 120, 160]; // Gradtagszahlen in Promille
// Abrechnungsjahr: meist Kalenderjahr, sonst beginnt es im Monat o.abrAb des Jahres
const abrMonate = (jahr, ab = 1) => Array.from({ length: 12 }, (_, i) => plusMon(jahr + '-' + pad(+ab || 1), i));
const abrZeitraum = (o, jahr) => { const l = abrMonate(jahr, o?.abrAb); return { von: l[0] + '-01', bis: monEnde(l[11]) }; };
function zeitanteile(v, jahr, ab = 1) { // Anteil am Jahr nach Tagen und nach Gradtagen
  let t = 0, g = 0;
  let n = 0; for (const ym of abrMonate(jahr, ab)) { const q = anteilMonat(v, ym); n += monTage(ym); t += q * monTage(ym); g += q * GRAD[+ym.slice(5) - 1] / 1000; }
  return { tag: t / n, grad: g };
}
const SCHLUESSEL = { flaeche: 'Wohnfläche', personen: 'Personen', einheit: 'Wohneinheiten', wasser: 'Wasserzähler', heizung: 'HeizkostenV', warmwasser: 'HeizkostenV', mea: 'Miteigentum', nicht: 'nicht umlagefähig' };
const eigenerSchluessel = (D, s) => String(s || '').startsWith('k:') ? (D.schluessel || []).find(x => x.id === s.slice(2)) : null, schluesselName = (D, s) => SCHLUESSEL[s] || eigenerSchluessel(D, s)?.name || 'Fläche';
function abrechnung(D, objektId, jahr) {
  const o = D.objekte.find(x => x.id === objektId), eh = D.einheiten.filter(e => e.objekt === objektId);
  const vs = D.vertraege.filter(v => v.art !== 'hausgeld' && eh.some(e => e.id === v.einheit));
  const kosten = D.kosten.filter(k => k.objekt === objektId && +k.jahr === +jahr);
  const flaeche = summe(eh, e => +e.flaeche) || 1, q = (o.verbrauchsanteil || 70) / 100;
  const parteien = [];
  for (const e of eh) {
    const m = vs.filter(v => v.einheit === e.id).map(v => ({ v, e, ...zeitanteile(v, +jahr, o.abrAb), pers: +v.personen || 1 })).filter(p => p.tag > 0);
    const rt = 1 - summe(m, p => p.tag), rg = 1 - summe(m, p => p.grad);
    parteien.push(...m); if (rt > 1e-6) parteien.push({ v: null, e, tag: rt, grad: rg, pers: 1 }); // Leerstand trägt die Vermieterseite
  }
  const stand = (e, art) => { const z = D.verbrauch.find(z => z.einheit === e.id && +z.jahr === +jahr); return z ? +z[art] || 0 : 0; };
  const persTage = summe(parteien, p => p.pers * p.tag), meaSum = summe(eh, e => +e.mea || 0);
  const vsum = {}; for (const a of ['heizung', 'warmwasser', 'wasser']) vsum[a] = summe(eh, e => stand(e, a));
  const hinweise = eh.filter(e => !(+e.flaeche > 0)).map(e => 'Für ' + e.name + ' fehlt die Wohnfläche. Ohne sie stimmt die Verteilung nicht.'), kein = new Set();
  // Zwischenablesung beim Mieterwechsel: Liegen Zählerstände zu jedem Wechsel vor, zählt der gemessene Verbrauch
  const zr = abrZeitraum(o, +jahr), mess = {}, geteilt = (p, art) => { const k = p.e.id + art; if (!(k in mess)) { const l = parteien.filter(x => x.e === p.e), alle = l.filter(x => x.v), z = []; mess[k] = null; if (l.length > 1 && api.zaehlerZwischen) { let ok = true, belegt = 0; for (const x of alle) { const w = api.zaehlerZwischen(D, p.e.id, art, x.v.beginn > zr.von ? x.v.beginn : zr.von, x.v.ende && x.v.ende < zr.bis ? x.v.ende : zr.bis); if (w == null) ok = false; else belegt += w; z.push([x, w]); } const ges = api.zaehlerZwischen(D, p.e.id, art, zr.von, zr.bis); if (ok && ges > 0) { const leer = l.find(x => !x.v); if (leer) z.push([leer, Math.max(0, ges - belegt)]); const s = summe(z, x => x[1]); if (s) mess[k] = new Map(z.map(([x, w]) => [x, w / s])); } } } return mess[k]?.get(p); };
  const quote = (p, s) => {
    const ek = eigenerSchluessel(D, s); if (ek) { const g = summe(eh, e => +ek.anteile?.[e.id] || 0); if (!g) { const t = 'Der Schlüssel „' + ek.name + '“ hat noch keine Anteile. Diese Kosten sind nicht verteilt.'; if (!hinweise.includes(t)) hinweise.push(t); return 0; } return (+ek.anteile?.[p.e.id] || 0) / g * p.tag; }
    const f = (+p.e.flaeche || 0) / flaeche;
    if (s === 'personen') return p.pers * p.tag / persTage;
    if (s === 'einheit') return p.tag / eh.length;
    if (s === 'mea') return meaSum ? p.e.mea / meaSum * p.tag : f * p.tag;
    if (s === 'wasser') { if (!vsum.wasser) { kein.add('Wasser'); return f * p.tag; } return stand(p.e, 'wasser') / vsum.wasser * (geteilt(p, 'wasser') ?? p.tag); }
    if (s === 'heizung' || s === 'warmwasser') {
      const z = s === 'heizung' ? p.grad : p.tag;
      if (!vsum[s]) { kein.add(s === 'heizung' ? 'Heizung' : 'Warmwasser'); return f * z; }
      return (1 - q) * f * z + q * stand(p.e, s) / vsum[s] * (geteilt(p, s) ?? z);
    }
    return f * p.tag;
  };
  const n1 = x => x.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const basis = (p, s) => { // Schlüssel mit Gesamtwert und eigenem Wert, wie ihn die Abrechnung nennen muss
    const ek = eigenerSchluessel(D, s); if (ek) return ek.name + ': ' + n1(+ek.anteile?.[p.e.id] || 0) + ' von ' + n1(summe(eh, e => +ek.anteile?.[e.id] || 0));
    const fl = n1(+p.e.flaeche) + ' von ' + n1(flaeche) + ' m²';
    if (s === 'personen') return n1(p.pers * p.tag) + ' von ' + n1(persTage) + ' Personen (Jahresmittel)';
    if (s === 'einheit') return '1 von ' + eh.length + ' Einheiten';
    if (s === 'mea' && meaSum) return p.e.mea + ' von ' + meaSum + ' Anteilen';
    if (s === 'wasser' && vsum.wasser) return n1(stand(p.e, s)) + ' von ' + n1(vsum[s]) + ' m³';
    if ((s === 'heizung' || s === 'warmwasser') && vsum[s]) return Math.round((1 - q) * 100) + ' % Fläche (' + fl + '), ' + Math.round(q * 100) + ' % Verbrauch (' + n1(stand(p.e, s)) + ' von ' + n1(vsum[s]) + (s === 'heizung' ? ' Einheiten' : ' m³') + ')';
    return fl;
  };
  const kg = summe(kosten, k => +k.co2kg || 0), co2eur = summe(kosten, k => +k.co2kosten || 0), co2 = { kg, eur: co2eur, kgm2: flaeche ? kg / flaeche : 0 };
  Object.assign(co2, co2Stufe(co2.kgm2));
  for (const p of parteien) {
    p.zeilen = kosten.filter(k => k.schluessel !== 'nicht').map(k => { const a = quote(p, k.schluessel); return { k, basis: basis(p, k.schluessel), anteil: r2(k.betrag * a), lohn: r2((+k.lohn35a || 0) * a), co2: r2((+k.co2kosten || 0) * co2.vermieter / 100 * a) }; });
    p.co2ab = r2(summe(p.zeilen, z => z.co2)); p.lohn = r2(summe(p.zeilen, z => z.lohn));
    p.summe = r2(summe(p.zeilen, z => z.anteil) - p.co2ab);
    if (p.v) {
      const kt = konto(p.v, D.zahlungen, D.stand || iso(new Date())); let vz = 0, sollVz = 0, mon = 0;
      for (const ym of abrMonate(jahr, o.abrAb)) {
        const s = soll(p.v, ym); if (!s.ges) continue; mon += anteilMonat(p.v, ym);
        const km = kt.monate.find(x => x.ym === ym && !x.posten), b = km ? km.bezahlt / km.soll.ges : 1; // vor Kontobeginn gilt als gezahlt
        sollVz += s.bk + s.hk; vz += (s.bk + s.hk) * b;
      }
      p.voraus = r2(vz); p.vorausSoll = r2(sollVz); p.ust = +p.v.ust ? r2(p.summe * p.v.ust / 100) : 0; if (p.ust) p.voraus = r2(p.voraus * (1 + p.v.ust / 100)); p.ergebnis = r2(p.summe + p.ust - p.voraus); p.neu = mon ? Math.ceil(p.summe / mon) : 0;
    }
  }
  for (const a of kein) hinweise.push(a + ': keine Verbräuche für ' + jahr + ' erfasst, ersatzweise nach Fläche verteilt. Bei Heizkosten dürfen Mieter dann um 15 % kürzen (§ 12 HeizkostenV).');
  const m = parteien.filter(p => p.v), l = parteien.filter(p => !p.v);
  return { o, jahr, kosten, flaeche, parteien, mieter: m, leer: r2(summe(l, p => p.summe)), co2, co2Vermieter: r2(summe(parteien, p => p.co2ab)), hinweise,
    umlage: r2(summe(kosten.filter(k => k.schluessel !== 'nicht'), k => +k.betrag)), nach: r2(summe(m, p => Math.max(0, p.ergebnis))), nachFrist: r2(summe(m.filter(p => p.e.typ !== 'Gewerbe'), p => Math.max(0, p.ergebnis))), gut: r2(-summe(m, p => Math.min(0, p.ergebnis))), von: zr.von, bis: zr.bis, frist: monEnde(plusMon(zr.bis.slice(0, 7), 12)) };
}

// ---- Mieterhöhung
const letzteKalt = v => { const l = [...v.mieten].sort((a, b) => a.ab < b.ab ? -1 : 1); let r = l[0]; for (let i = 1; i < l.length; i++) if (l[i].kalt !== l[i - 1].kalt) r = l[i]; return r; };
function indexErhoehung(v, vpi, vpiMonat, heute, gedaempft) {
  const kalt = miete(v, heute.slice(0, 7)).kalt, l = letzteKalt(v), pz = (vpi / v.indexStand - 1) * 100;
  const ab1 = plusMon(heute.slice(0, 7), 2) + '-01', ab2 = plusMonTag(l.ab, 12), ab = ab1 > ab2 ? ab1 : (ab2.endsWith('-01') ? ab2 : plusMon(ab2.slice(0, 7), 1) + '-01');
  const jahre = Math.max(1, monAbst(v.indexMonat, vpiMonat) / 12), pa = (Math.pow(vpi / v.indexStand, 1 / jahre) - 1) * 100;
  let d = null;
  if (gedaempft && pa > 3) { const g = (Math.pow(1 + (3 + (pa - 3) / 2) / 100, jahre) - 1) * 100; d = { pz: g, neu: r2(kalt * (1 + g / 100)) }; }
  return { kalt, neu: r2(kalt * vpi / v.indexStand), pz, pa, ab, moeglich: pz > 0, daempfung: d };
}
function vergleichsErhoehung(v, einheit, objekt, heute) {
  const kalt = miete(v, heute.slice(0, 7)).kalt, l = letzteKalt(v), frueh = plusMonTag(l.ab, 12), zugang = heute > frueh ? heute : frueh;
  const ab = plusMon(zugang.slice(0, 7), 3) + '-01', vor3 = plusMonTag(ab, -36), basis = miete(v, (vor3 < v.beginn ? v.beginn : vor3).slice(0, 7)).kalt;
  const kappe = r2(basis * (1 + (+objekt.kappung || 20) / 100)), ortsueblich = r2((+einheit.vergleich || 0) * einheit.flaeche);
  const neu = Math.min(kappe, ortsueblich);
  return { kalt, neu: Math.max(kalt, neu), ab, frueh, kappe, ortsueblich, basis, moeglich: neu > kalt + .5, grenze: kappe < ortsueblich ? 'Kappungsgrenze' : 'Vergleichsmiete' };
}

// ---- Fristen-Radar
function radar(D, heute, vpi) {
  const F = [], add = (datum, titel, text, art, ziel, geld) => F.push({ datum, titel, text, art, ziel, geld, tage: tage(heute, datum) });
  const eO = {}; D.einheiten.forEach(e => eO[e.id] = e); const O = {}; D.objekte.forEach(o => O[o.id] = o);
  const eur = x => x.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const J = +heute.slice(0, 4) - 1;
  for (const o of D.objekte.filter(o => o.typ !== 'weg')) {
    if (D.kosten.some(k => k.objekt === o.id && +k.jahr === J) && !D.abrechnungen.some(a => a.objekt === o.id && +a.jahr === J && a.versandt)) {
      const a = abrechnung(D, o.id, J);
      if (a.mieter.length) add(a.frist, 'Abrechnung ' + J + ' ' + o.name, 'Muss den Mietparteien bis dahin zugehen, sonst verfallen Nachforderungen (§ 556 Abs. 3 BGB).', 'abrechnung', '#abrechnung:' + o.id, a.nachFrist);
    }
    if (o.fern === false) add('2026-12-31', 'Fernablesbare Zähler ' + o.name, 'Nachrüstfrist nach § 5 Abs. 3 HeizkostenV. Danach droht ein Kürzungsrecht von 3 %.', 'pflicht', '#objekte');
  }
  for (const o of D.objekte) if (o.energieausweis) { const t = tage(heute, o.energieausweis); if (t < 240) add(o.energieausweis, 'Energieausweis ' + o.name, 'Läuft ab. Bei Neuvermietung oder Verkauf ist ein gültiger Ausweis nötig.', 'pflicht', '#objekte'); }
  for (const v of D.vertraege) {
    const e = eO[v.einheit]; if (!e) continue; const o = O[e.objekt], ort = v.mieter + ', ' + o.name + ' ' + e.name, ziel = 'einheit:' + e.id;
    if (v.ende && v.ende >= heute && tage(heute, v.ende) < 240) add(v.ende, 'Auszug ' + v.mieter, 'Übergabe vorbereiten und neu vermieten: ' + o.name + ' ' + e.name + '.', 'auszug', ziel);
    if (v.ende && v.ende < heute && v.kautionGezahlt > 0 && !v.kautionFrei) add(plusMonTag(v.ende, 6), 'Kaution abrechnen ' + v.mieter, eur(+v.kautionGezahlt) + ' sind noch hinterlegt. Sechs Monate gelten als übliche Prüffrist.', 'kaution', ziel, +v.kautionGezahlt);
    if (!aktiv(v, heute)) continue;
    if (v.art !== 'hausgeld' && +v.kaution > +v.kautionGezahlt) add(plusMonTag(v.beginn, 2), 'Kaution offen ' + v.mieter, eur(v.kaution - v.kautionGezahlt) + ' fehlen noch.', 'kaution', ziel, v.kaution - v.kautionGezahlt);
    const k = konto(v, D.zahlungen, heute);
    if (k.offen > 1) { const f = k.monate.find(m => m.offen > 0); add(f.faellig, 'Rückstand ' + v.mieter, (v.art !== 'hausgeld' && kuendigungsreif(k) ? 'Schwelle für die fristlose Kündigung erreicht (§ 543 BGB). ' : '') + o.name + ' ' + e.name + '.', 'rueckstand', ziel, k.offen); }
    if (v.art === 'index' && v.indexStand) { const x = indexErhoehung(v, vpi.stand, vpi.monat, heute); if (x.pz >= 2 && plusMonTag(letzteKalt(v).ab, 10) <= heute) add(x.ab, 'Indexmiete ' + v.mieter, 'Plus ' + x.pz.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %, das sind ' + eur(x.neu - x.kalt) + ' mehr im Monat.', 'erhoehung', '#mieterhoehung', r2(x.neu - x.kalt)); }
    if (v.art === 'standard' && e.vergleich) { const x = vergleichsErhoehung(v, e, o, heute); if (x.moeglich && x.frueh <= heute && x.neu / x.kalt > 1.03) add(x.ab, 'Mieterhöhung ' + v.mieter, 'Bis ' + eur(x.neu) + ' möglich, begrenzt durch die ' + x.grenze + '.', 'erhoehung', '#mieterhoehung', r2(x.neu - x.kalt)); }
    const s = (v.mieten || []).find(m => m.ab > heute && tage(heute, m.ab) < 120); if (s) add(s.ab, (v.art === 'staffel' ? 'Staffel ' : 'Neue Miete ') + v.mieter, 'Kaltmiete dann ' + eur(s.kalt) + '. Wird automatisch gebucht.', 'info', ziel);
  }
  for (const t of D.termine) if (!t.erledigt) add(t.datum, t.titel + (O[t.objekt] ? ' ' + O[t.objekt].name : ''), t.text || (t.intervall ? 'Wiederholt sich alle ' + t.intervall + ' Monate.' : ''), 'termin', 'termin:' + t.id);
  return F.sort((a, b) => a.datum < b.datum ? -1 : 1);
}

// ---- Abstimmung WEG
function abstimmung(einheiten, stimmen, prinzip) { // stimmen: {einheitId: 'ja'|'nein'|'enth'}
  const g = { ja: 0, nein: 0, enth: 0 }, kopf = {};
  for (const e of einheiten) { const s = stimmen[e.id]; if (!s) continue;
    if (prinzip === 'kopf') { if (kopf[e.eigentuemer]) continue; kopf[e.eigentuemer] = 1; g[s]++; } else g[s] += prinzip === 'mea' ? +e.mea : 1; }
  return { ...g, angenommen: g.ja > g.nein };
}

// ---- Bank
function ibanOk(s) { s = String(s || '').replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith('DE') && s.length !== 22)) return false; let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const z of String(parseInt(c, 36))) r = (r * 10 + +z) % 97; return r === 1; }
function zahl(s) { s = String(s).replace(/[^\d,.\-+]/g, ''); if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s) || (/^[^,]*,\d+$/.test(s) && !/,.*\./.test(s))) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); return parseFloat(s); }
function datum(s) { s = String(s).trim(); let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(m[2]) + '-' + pad(m[1]); m = s.match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : null; }
function csv(t) {
  t = t.replace(/^\uFEFF/, ''); const kopf = t.split('\n').slice(0, 15).join('\n'), sep = (kopf.match(/;/g) || []).length >= (kopf.match(/,/g) || []).length ? ';' : ',';
  const R = [[]]; let f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === sep) { R[R.length - 1].push(f); f = ''; }
    else if (c === '\n') { R[R.length - 1].push(f.replace(/\r$/, '')); f = ''; R.push([]); } else f += c; }
  if (f || R[R.length - 1].length) R[R.length - 1].push(f); return R.filter(r => r.some(x => x.trim()));
}
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const entxml = s => String(s || '').replace(/&(lt|gt|quot|apos|amp|#(\d+));/g, (_, n, d) => d ? String.fromCodePoint(+d) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n]).trim();
const xmlTeile = (t, n) => [...t.matchAll(new RegExp('<(?:[\\w.-]+:)?' + n + '(?=[\\s>])[^>]*>([\\s\\S]*?)</(?:[\\w.-]+:)?' + n + '>', 'g'))].map(m => m[1]), xmlWert = (t, ...pf) => entxml(pf.reduce((x, n) => (x && xmlTeile(x, n)[0]) || '', t).replace(/<[^>]+>/g, ' '));
function umsaetze(text) { // liest CSV, CAMT.052/053 und MT940, Ausgaben sind negativ
  if (/<(\w+:)?BkToCstmr/.test(text)) return xmlTeile(text, 'Ntry').flatMap(n => {
    const d = xmlWert(n, 'BookgDt').slice(0, 10) || xmlWert(n, 'ValDt').slice(0, 10), tx = xmlTeile(n, 'TxDtls'), kopf = n.replace(/<(\w+:)?NtryDtls[\s\S]*/, ''), aus = xmlWert(kopf, 'CdtDbtInd') === 'DBIT', ges = +xmlWert(kopf, 'Amt');
    const teil = (t, betrag) => { const w = aus ? 'Cdtr' : 'Dbtr'; return { datum: d, betrag: r2(aus ? -betrag : betrag), name: xmlWert(t, w, 'Nm'), iban: xmlWert(t, w + 'Acct', 'IBAN'), text: xmlTeile(t, 'Ustrd').map(entxml).join(' ') || xmlWert(kopf, 'AddtlNtryInf') }; };
    const einzeln = tx.map(t => +xmlWert(t, 'Amt')); return tx.length > 1 && einzeln.every(x => x > 0) ? tx.map((t, i) => teil(t, einzeln[i])) : [teil(tx[0] || n, ges)];
  }).filter(x => x.datum && x.betrag);
  if (/^:61:/m.test(text)) { const R = []; for (const b of text.replace(/\r/g, '').split(/^:61:/m).slice(1)) { const m = b.match(/^(\d{2})(\d{2})(\d{2})(\d{4})?(R?)([CD])[A-Z]?(\d+,\d*)/); if (!m) continue; const p = (b.split(/^:86:/m)[1] || '').split(/^(?::\d|-)/m)[0].replace(/\n/g, ''), f = n => (p.match(new RegExp('\\?' + n + '([^?]*)')) || [])[1] || '';
      let z = ''; for (let i = 20; i < 30; i++) z += f(i); for (let i = 60; i < 64; i++) z += f(i); R.push({ datum: '20' + m[1] + '-' + m[2] + '-' + m[3], betrag: parseFloat(m[7].replace(',', '.')) * ((m[6] === 'C') === !m[5] ? 1 : -1), name: (f(32) + f(33)).trim(), iban: f(31).trim(), text: (z || p).replace(/(SVWZ|EREF|MREF|KREF)\+/g, ' ').trim() }); } return R; }
  const R = csv(text), hi = R.findIndex(r => r.some(x => /betrag|umsatz/i.test(x)) && r.some(x => /datum|buchung|valuta/i.test(x)));
  if (hi < 0) throw new Error('Das Format ist unbekannt. Erkannt werden CSV, CAMT und MT940.');
  const H = R[hi], sp = re => H.findIndex(x => re.test(x));
  const cD = sp(/buchungs(tag|datum)|^datum|buchung/i), cB = sp(/^betrag|betrag|umsatz/i), cN = sp(/zahlungspflichtige|auftraggeber|beg(ü|ue)nstigt|zahlungsempf|name/i), cT = sp(/verwendungszweck|zweck|buchungstext/i), cI = sp(/iban|kontonummer/i);
  return R.slice(hi + 1).map(r => ({ datum: datum(r[cD] || ''), betrag: zahl(r[cB] || ''), name: r[cN] || '', text: r[cT] || '', iban: (r[cI] || '').replace(/\s/g, '') })).filter(x => x.datum && x.betrag);
}
const umsatzKey = x => [x.datum, x.betrag.toFixed(2), x.iban, norm(x.text).replace(/\W/g, '').slice(0, 40)].join('|'), regelKey = x => ibanOk(x.iban) ? x.iban : norm(x.name).replace(/\W+/g, '-').slice(0, 40);
const KATEGORIEN = [[/grundsteuer/, 'Grundsteuer', 'flaeche'], [/versicherung/, 'Gebäudeversicherung', 'flaeche'], [/abwasser|wasserwerk|wasser/, 'Wasser und Abwasser', 'wasser'], [/muell|abfall|entsorgung/, 'Müllabfuhr', 'personen'], [/reinigung/, 'Hausreinigung', 'einheit'], [/schornstein|kaminkehr/, 'Schornsteinfeger', 'flaeche'], [/aufzug/, 'Aufzug', 'einheit'], [/garten|winterdienst/, 'Gartenpflege', 'einheit'], [/hausmeister/, 'Hausmeister', 'flaeche'], [/fernwaerme|heizoel|heizkosten|\bgas\b/, 'Heizung', 'heizung'], [/strom|stadtwerke|energie/, 'Allgemeinstrom', 'flaeche'], [/kontofuehrung|entgelt|gebuehr/, 'Verwaltung und Bank', 'nicht'], [/reparatur|sanitaer|elektro|dach|maler|handwerk/, 'Reparaturen', 'nicht']];
const kategorie = t => KATEGORIEN.find(k => k[0].test(norm(t)));
function zuordnen(x, D) { // findet die Mietpartei oder die Kostenart zu einem Umsatz
  const rg = (D.regeln || []).find(r => r.id === regelKey(x)), t = norm(x.name + ' ' + x.text); x.key = umsatzKey(x);
  if (x.betrag < 0) {
    const k = kategorie(t), o = D.objekte.find(o => t.includes(norm(o.name))) || (D.objekte.length === 1 ? D.objekte[0] : null);
    Object.assign(x, rg?.kostenart ? { objekt: rg.objekt, art: rg.kostenart, schluessel: rg.schluessel, sicher: 99 } : { objekt: o?.id || '', art: k?.[1] || '', schluessel: k?.[2] || 'nicht', sicher: o && k ? 70 : 0 });
    x.doppelt = D.kosten.some(z => z.umsatz === x.key); return x;
  }
  const cand = D.vertraege.map(v => { let p = 0; const nn = norm(v.mieter).split(/[\s,&]+/).filter(w => w.length > 2 && !['und', 'gmbh', 'familie'].includes(w));
    if (x.iban && v.iban && v.iban.replace(/\s/g, '') === x.iban) p += 60; if (rg?.vertrag === v.id) p += 60;
    const tr = nn.filter(w => t.includes(w)).length; if (nn.length && tr) p += 25 + 20 * tr / nn.length;
    if (p && Math.abs(soll(v, x.datum.slice(0, 7)).ges - x.betrag) < .01) p += 20; if (!aktiv(v, x.datum)) p -= 15; return { v, p }; }).sort((a, b) => b.p - a.p);
  const eindeutig = cand[0] && cand[0].p >= 35 && (!cand[1] || cand[0].p - cand[1].p >= 10);
  x.vertrag = eindeutig ? cand[0].v.id : ''; x.sicher = eindeutig ? Math.min(99, cand[0].p) : 0;
  x.doppelt = D.zahlungen.some(z => z.umsatz ? z.umsatz === x.key : x.vertrag && z.vertrag === x.vertrag && z.datum === x.datum && Math.abs(z.betrag - x.betrag) < .01);
  return x;
}
const bankalles = (text, D) => umsaetze(text).map(x => zuordnen(x, D));
const bankimport = (text, D) => bankalles(text, D).filter(x => x.betrag > 0);
const xml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const sepaText = (s, n) => xml(String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9 \/\-?:().,'+]/g, ' ').slice(0, n));
function sepa(posten, s, faellig, jetzt) { // pain.008.001.08, CORE, wiederkehrend
  const id = 'HB' + jetzt.replace(/\D/g, '').slice(0, 14), sum = summe(posten, p => p.betrag).toFixed(2);
  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.008.001.08"><CstmrDrctDbtInitn>
<GrpHdr><MsgId>${id}</MsgId><CreDtTm>${jetzt}</CreDtTm><NbOfTxs>${posten.length}</NbOfTxs><CtrlSum>${sum}</CtrlSum><InitgPty><Nm>${sepaText(s.name, 70)}</Nm></InitgPty></GrpHdr>
<PmtInf><PmtInfId>${id}-1</PmtInfId><PmtMtd>DD</PmtMtd><NbOfTxs>${posten.length}</NbOfTxs><CtrlSum>${sum}</CtrlSum><PmtTpInf><SvcLvl><Cd>SEPA</Cd></SvcLvl><LclInstrm><Cd>CORE</Cd></LclInstrm><SeqTp>RCUR</SeqTp></PmtTpInf><ReqdColltnDt>${faellig}</ReqdColltnDt><Cdtr><Nm>${sepaText(s.name, 70)}</Nm></Cdtr><CdtrAcct><Id><IBAN>${xml(s.iban.replace(/\s/g, ''))}</IBAN></Id></CdtrAcct><CdtrAgt><FinInstnId><Othr><Id>NOTPROVIDED</Id></Othr></FinInstnId></CdtrAgt><ChrgBr>SLEV</ChrgBr><CdtrSchmeId><Id><PrvtId><Othr><Id>${xml(s.glaeubiger)}</Id><SchmeNm><Prtry>SEPA</Prtry></SchmeNm></Othr></PrvtId></Id></CdtrSchmeId>
${posten.map(p => `<DrctDbtTxInf><PmtId><EndToEndId>${sepaText(p.ref, 35)}</EndToEndId></PmtId><InstdAmt Ccy="EUR">${p.betrag.toFixed(2)}</InstdAmt><DrctDbtTx><MndtRltdInf><MndtId>${sepaText(p.mandat, 35)}</MndtId><DtOfSgntr>${p.mandatDatum}</DtOfSgntr></MndtRltdInf></DrctDbtTx><DbtrAgt><FinInstnId><Othr><Id>NOTPROVIDED</Id></Othr></FinInstnId></DbtrAgt><Dbtr><Nm>${sepaText(p.name, 70)}</Nm></Dbtr><DbtrAcct><Id><IBAN>${xml(p.iban.replace(/\s/g, ''))}</IBAN></Id></DbtrAcct><RmtInf><Ustrd>${sepaText(p.zweck, 140)}</Ustrd></RmtInf></DrctDbtTxInf>`).join('\n')}
</PmtInf></CstmrDrctDbtInitn></Document>`;
}
function ics(F) {
  const t = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), z = s => s.replace(/-/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hausblick//DE', ...F.flatMap((f, i) => ['BEGIN:VEVENT', `UID:${z(f.datum)}-${i}-${norm(f.titel).replace(/\W/g, '').slice(0, 40)}@hausblick`, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + z(f.datum), 'SUMMARY:' + t(f.titel), 'DESCRIPTION:' + t(f.text || ''), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + t(f.titel), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
}
const api = { iso, dt, pad, tage, plusTage, plusMon, plusMonTag, monAbst, monEnde, monTage, r2, summe, ostern, feiertag, dritterWerktag, kuendigungsEnde, miete, soll, minderungMonat, abrMonate, abrZeitraum, eigenerSchluessel, schluesselName, aktiv, konto, zahlungenVon, BASIS, verzugszins, kuendigungsreif, co2Stufe, zeitanteile, SCHLUESSEL, abrechnung, letzteKalt, indexErhoehung, vergleichsErhoehung, radar, abstimmung, ibanOk, zahl, datum, csv, umsaetze, umsatzKey, regelKey, kategorie, KATEGORIEN, zuordnen, bankalles, bankimport, xmlTeile, xmlWert, sepa, ics, norm };
if (typeof module !== 'undefined') module.exports = api; else root.HV = api;
})(this);
