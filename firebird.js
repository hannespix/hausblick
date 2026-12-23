// Liest Firebird-Datenbanken (Version 2 bis 5) direkt aus der Datei, ohne Datenbankserver und ohne etwas zu verändern.
(function (root) {
const ZS = { 3: 'utf-8', 4: 'utf-8', 21: 'iso-8859-1', 22: 'iso-8859-2', 23: 'iso-8859-3', 34: 'iso-8859-4', 39: 'iso-8859-15', 40: 'iso-8859-15', 51: 'windows-1250', 52: 'windows-1251', 53: 'windows-1252', 54: 'windows-1253', 55: 'windows-1254' };
const DEC = {}, dec = n => DEC[n] ||= new TextDecoder(n), streng = new TextDecoder('utf-8', { fatal: true });
const text = (b, zs) => { let s; if (ZS[zs]) s = dec(ZS[zs]).decode(b); else { try { s = streng.decode(b); } catch { s = dec('windows-1252').decode(b); } } return s.replace(/[\0 ]+$/, ''); };
const z2 = n => String(n).padStart(2, '0'), tagAus = n => new Date((n - 40587) * 864e5).toISOString().slice(0, 10), zeitAus = n => { const s = Math.floor(n / 10000); return z2(Math.floor(s / 3600)) + ':' + z2(Math.floor(s / 60) % 60) + ':' + z2(s % 60); };
const istFirebird = b => { if (b.length < 1024 || b[0] !== 1) return false; const d = new DataView(b.buffer, b.byteOffset), ps = d.getUint16(16, true), o = d.getUint16(18, true); return [1024, 2048, 4096, 8192, 16384, 32768].includes(ps) && (!!(o & 0x8000) || (o >= 8 && o <= 10)); };

function firebird(b) {
  if (!istFirebird(b)) throw new Error('Das ist keine Firebird-Datenbank.');
  const d = new DataView(b.buffer, b.byteOffset, b.length), u16 = p => d.getUint16(p, true), u32 = p => d.getUint32(p, true), PS = u16(16), ods = u16(18) & 0x7fff;
  if (ods < 11 || ods > 13) throw new Error('Diese Firebird-Version (Dateiformat ' + ods + ') wird nicht unterstützt.');
  const minor = u16(64), neu = ods >= 12, seiten = Math.floor(b.length / PS), kaputt = { n: 0 };
  if (neu && u16(42) & 0x40) throw new Error('Diese Datenbank ist verschlüsselt und lässt sich so nicht lesen.');
  const seite = n => { if (!(n > 0 && n < seiten)) throw new Error('Seite ' + n + ' fehlt'); return n * PS; }, MAXR = Math.floor((PS - 28) / 17);

  const da0 = new Set(), zeiger = {}; // Relation → Zeigerseiten, Relation 0 zuerst aus dem Kopf
  function datenseiten(rel) {
    const l = [], da = new Set(); let start = zeiger[rel]; if (!start) return l;
    for (let p = start; p && !da.has(p);) { da.add(p); const o = seite(p); if (b[o] !== 4) break; const n = u16(o + 24); for (let i = 0; i < n; i++) { const q = u32(o + 32 + i * 4); if (q && q < seiten && b[q * PS] === 5) l.push(q); else if (q && !da0.has(q)) { da0.add(q); kaputt.n++; } } p = u32(o + 20); }
    return l;
  }
  const tips = [];
  const fertig = t => { if (!t || !tips.length) return true; const je = (PS - 20) * 4, p = tips[Math.floor(t / je)]; if (!p) return true; const i = t % je; return ((b[p * PS + 20 + (i >> 2)] >> ((i & 3) * 2)) & 3) === 3; };
  function entpacke(von, bis, ziel, z, roh) {
    if (roh) { const n = Math.min(bis - von, ziel.length - z); ziel.set(b.subarray(von, von + n), z); return z + n; }
    const weit = ods === 13 && minor >= 1;
    while (von < bis && z < ziel.length) { let n = d.getInt8(von++); if (n < 0) { n = -n; if (weit && n === 1) { n = u16(von); von += 2; } else if (weit && n === 2) { n = u32(von); von += 4; } ziel.fill(b[von++], z, Math.min(ziel.length, z + n)); z += n; } else { n = Math.min(n, bis - von, ziel.length - z); ziel.set(b.subarray(von, von + n), z); von += n; z += n; } }
    return z;
  }
  const zeile = (p, l) => { const o = seite(p); if (b[o] !== 5 || l >= u16(o + 22)) throw new Error('Zeile fehlt'); const a = u16(o + 24 + l * 4), n = u16(o + 26 + l * 4); if (!a || !n || a + n > PS) throw new Error('Zeile leer'); return [o + a, o + a + n]; };
  function hole(p, l, max) { // ein Datensatz samt Fortsetzungen, entpackt
    let [a, e] = zeile(p, l); const fl = u16(a + 10), k = { tra: u32(a) + (neu && fl & 0x400 ? u16(a + 14) * 2 ** 32 : 0), hp: u32(a + 4), hz: u16(a + 8), fl, format: b[a + 12] }, ziel = new Uint8Array(max); let z = 0, f = fl;
    for (let i = 0; i < 5000; i++) { z = entpacke(a + (f & 8 ? 22 : neu && f & 0x400 ? 16 : 13), e, ziel, z, !!(f & 0x800) && ods === 13 && minor >= 1); if (!(f & 8)) break; const np = u32(a + 16), nz = u16(a + 20); [a, e] = zeile(np, nz); f = u16(a + 10); }
    k.d = ziel.subarray(0, z); k.voll = ziel; return k;
  }
  function gueltig(p, l) { // letzte abgeschlossene Fassung; offene und zurückgenommene Änderungen zählen nicht
    let k = hole(p, l, 65536 * 2), n = 0;
    while (!fertig(k.tra)) { if (!k.hp || n++ > 1000) return null; const alt = hole(k.hp, k.hz, 65536 * 2); if (k.fl & 32) { const v = k.voll, q = alt.d; let i = 0, z = 0; while (i < q.length) { const c = (q[i++] << 24) >> 24; if (c > 0) { v.set(q.subarray(i, i + c), z); i += c; z += c; } else z -= c; } alt.voll = v; alt.d = v.subarray(0, Math.max(z, k.d.length)); } k = alt; }
    return k.fl & 1 ? null : k;
  }
  function* saetze(rel) { for (const p of datenseiten(rel)) { const o = p * PS, n = u16(o + 22); if (u16(o + 20) !== rel) continue; for (let l = 0; l < n; l++) { const a = u16(o + 24 + l * 4), len = u16(o + 26 + l * 4); if (!a || !len) continue; const fl = u16(o + a + 10); if (fl & (2 | 4 | 16)) continue; let k; try { k = gueltig(p, l); } catch { kaputt.n++; continue; } if (k) yield k; } } }

  // ---------- Blobs
  const ort = {}; const blobSeite = (rel, nr) => { ort[rel] ||= new Map(datenseiten(rel).map(p => [u32(p * PS + 16), p])); return [ort[rel].get(Math.floor(nr / MAXR)), nr % MAXR]; };
  function blob(rel, nr, max = 1e6) {
    const [p, l] = blobSeite(rel, nr); if (!p) return new Uint8Array(0); const [a, e] = zeile(p, l), fl = u16(a + 10); if (!(fl & 16)) throw new Error('kein Blob'); const stufe = b[a + 12], teile = [];
    if (!stufe) teile.push(b.subarray(a + 28, e)); else { let l1 = []; for (let q = a + 28; q + 4 <= e; q += 4) l1.push(u32(q)); if (stufe === 2) l1 = l1.flatMap(q => { const o = seite(q), n = u16(o + 24) >> 2; return Array.from({ length: n }, (_, i) => u32(o + 28 + i * 4)); }); let s = 0; for (const q of l1) { if (!q) continue; const o = seite(q); teile.push(b.subarray(o + 28, o + 28 + u16(o + 24))); s += u16(o + 24); if (s > max) break; } }
    const g = new Uint8Array(teile.reduce((s, t) => s + t.length, 0)); let z = 0; for (const t of teile) { g.set(t, z); z += t.length; } if (fl & 32) return g.subarray(0, max); // Strom statt Abschnitte
    const r = new Uint8Array(g.length); let i = 0, n = 0; while (i + 2 <= g.length) { const x = g[i] | g[i + 1] << 8; i += 2; r.set(g.subarray(i, i + x), n); n += Math.min(x, g.length - i); i += x; } return r.subarray(0, Math.min(n, max));
  }

  // ---------- Felder
  const NL = ods >= 13 ? 252 : 31, N = ['t', NL], K = ['s'], L = ['l'], Q = ['q'];
  const plan = l => { let o = 4; return l.map(([a, n]) => { const g = { t: n, v: n + 2, s: 2, l: 4, q: 8 }[a], r = { t: 1, v: 2, s: 2, l: 4, q: 8 }[a]; o = Math.ceil(o / r) * r; const x = [a, o, g]; o += g; return x; }); };
  const lies = (P, k) => P.map(([a, o, g], i) => { if (k.d[i >> 3] & (1 << (i & 7)) || o >= k.d.length) return null; const v = new DataView(k.voll.buffer, k.voll.byteOffset); return a === 't' ? text(k.voll.subarray(o, o + g), 4) : a === 's' ? v.getInt16(o, true) : a === 'l' ? v.getInt32(o, true) : [v.getUint32(o + 4, true) + (k.voll[o + 2] * 2 ** 32), v.getUint16(o, true)]; });
  zeiger[0] = u32(20); const zs = []; for (const k of saetze(0)) { const [nr, rel, folge, art] = lies(plan([L, K, L, K]), k); zs.push({ nr, rel, folge, art }); }
  for (const x of zs) if (x.art === 3) tips[x.folge] = x.nr; for (const x of zs) if (x.art === 4 && x.folge === 0) zeiger[x.rel] = x.nr;
  const PF = lies.bind(null, plan([N, N, N, N, N, ['v', 127], K, Q, K, K])), PR = lies.bind(null, plan([Q, Q, Q, K, K, K, K, K, N]));
  const tab = new Map(), namen = new Map();
  for (const k of saetze(6)) { const r = PR(k); if (r[3] == null || !r[8]) continue; const t = { id: r[3], name: r[8], system: !!r[4], sicht: !!r[0], felder: [], formate: {} }; tab.set(t.id, t); namen.set(t.name, t); }
  for (const k of saetze(5)) { const r = PF(k), t = namen.get(r[1]); if (t && r[9] != null) t.felder.push({ name: r[0], id: r[9], pos: r[6] ?? r[9] }); }
  for (const k of saetze(8)) { const [rel, f, bl] = lies(plan([K, K, Q]), k), t = tab.get(rel); if (!t || t.system || !bl) continue; try { const x = blob(8, bl[0]), v = new DataView(x.buffer, x.byteOffset, x.length), kopf = ods >= 12 ? 2 : 0, n = kopf ? v.getUint16(0, true) : Math.floor(x.length / 12); t.formate[f & 255] = Array.from({ length: n }, (_, i) => { const o = kopf + i * 12; return { art: x[o], skala: v.getInt8(o + 1), laenge: v.getUint16(o + 2, true), unter: v.getInt16(o + 4, true), ab: v.getUint32(o + 8, true) }; }); } catch { kaputt.n++; } }

   function wert(k, i, f, rel) {
    if (!f || !f.art || !f.ab || k.d[i >> 3] & (1 << (i & 7)) || f.ab + f.laenge > k.voll.length) return null; const o = f.ab, a = k.voll, v = new DataView(a.buffer, a.byteOffset), zahl = n => f.skala ? +(n / 10 ** -f.skala).toFixed(-f.skala) : n;
    switch (f.art) {
      case 1: return (f.unter & 255) === 1 ? null : text(a.subarray(o, o + f.laenge), f.unter & 255);
      case 2: { let e = o; while (e < o + f.laenge && a[e]) e++; return text(a.subarray(o, e), f.unter & 255); }
      case 3: return (f.unter & 255) === 1 ? null : text(a.subarray(o + 2, o + 2 + Math.min(f.laenge - 2, v.getUint16(o, true))), f.unter & 255);
      case 8: return zahl(v.getInt16(o, true)); case 9: return zahl(v.getInt32(o, true)); case 19: return zahl(Number(v.getBigInt64(o, true)));
      case 11: return +v.getFloat32(o, true).toPrecision(7); case 12: case 13: return v.getFloat64(o, true);
      case 14: return tagAus(v.getInt32(o, true)); case 15: case 25: return zeitAus(v.getUint32(o, true)); case 16: case 26: return tagAus(v.getInt32(o, true)) + ' ' + zeitAus(v.getUint32(o + 4, true));
      case 21: return !!a[o];
      case 17: { if (f.unter !== 1 && f.skala === 0 && f.unter !== 0) return null; const nr = v.getUint32(o + 4, true) + a[o + 2] * 2 ** 32, r = v.getUint16(o, true); if (!nr && !r) return null; if (f.unter !== 1) return '[Datei]'; try { return text(blob(rel, nr, 60000), f.skala); } catch { kaputt.n++; return null; } }
      default: return null; // Felder mit Listen und Sondertypen
    }
  }
  const eigen = [...tab.values()].filter(t => !t.system && !t.sicht && !/^(RDB|MON|SEC)\$/.test(t.name) && Object.keys(t.formate).length);
  for (const t of eigen) t.felder.sort((x, y) => x.pos - y.pos || x.id - y.id);
  const zaehle = t => { let n = 0; for (const p of datenseiten(t.id)) { const o = p * PS, c = u16(o + 22); for (let l = 0; l < c; l++) { const a = u16(o + 24 + l * 4); if (a && u16(o + 26 + l * 4) && !(u16(o + a + 10) & (1 | 2 | 4 | 16))) n++; } } return n; };
  return {
    version: { 11: 'Firebird 2', 12: 'Firebird 3', 13: minor ? 'Firebird 5' : 'Firebird 4' }[ods], kaputt,
    tabellen: eigen.map(t => ({ name: t.name, spalten: t.felder.map(f => f.name), zeilen: zaehle(t) })).sort((x, y) => x.name < y.name ? -1 : 1),
    lies(name, max = 1e6) { const t = eigen.find(x => x.name === name), l = []; if (!t) throw new Error('Tabelle ' + name + ' fehlt'); for (const k of saetze(t.id)) { const F = t.formate[k.format]; if (!F) { kaputt.n++; continue; } l.push(t.felder.map(f => wert(k, f.id, F[f.id], t.id))); if (l.length >= max) break; } return l; }
  };
}
const api = { firebird, istFirebird };
if (typeof module !== 'undefined') module.exports = api; else root.HVFirebird = api;
})(this);
