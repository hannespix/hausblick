{
// Druck: Briefe als PDF (Fensterumschlag DIN lang), Rechnungs-QR, Aushang mit QR-Code. Bibliotheken werden erst bei Bedarf geladen.
const { H } = HB, geladen = {};
const lade = src => geladen[src] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete geladen[src]; no(new Error('Ein Programmteil konnte nicht geladen werden.')); }; document.head.append(s); });
const winansi = /^[\x00-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/, rein = t => String(t ?? '').replace(/₂/g, '2').replace(/−/g, '-').replace(/☐/g, '[  ]').replace(/\u202f/g, ' ');
let schrift = null;
async function neuesPdf(texte) {
  await lade('vendor/jspdf.umd.min.js'); const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }); d.fam = 'helvetica';
  if (texte.some(t => !winansi.test(rein(t)))) { try { if (!schrift) { const b = new Uint8Array(await (await fetch('vendor/schrift.ttf')).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); schrift = btoa(s); } d.addFileToVFS('s.ttf', schrift); for (const f of ['normal', 'bold']) d.addFont('s.ttf', 'Schrift', f); d.fam = 'Schrift'; } catch { HB.toast('Einige Sonderzeichen in Namen lassen sich im PDF nicht darstellen.'); } }
  return d;
}
const alleTexte = b => [b.titel, ...b.an, ...b.teile.flatMap(t => t.p != null ? [t.p] : t.t.flat())];
HB.qrBild = async t => (await qr(t)).createSvgTag({ cellSize: 5, margin: 10, scalable: false });
async function qr(text) { await lade('vendor/qrcode.js'); const q = window.qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make(); return q; }
const malQr = (d, q, x, y, g) => { const n = q.getModuleCount(), k = g / n; d.setFillColor(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) d.rect(x + j * k, y + i * k, k + .02, k + .02, 'F'); };
async function seite(d, b) {
  const s = b.iban ? { ...HB.D.setup, iban: b.iban, kontoName: b.inhaber } : HB.D.setup, L = 25, R = 190, B = R - L; let y = 0; const f = (st, gr) => { d.setFont(d.fam, st); d.setFontSize(gr); }, neu = h => { if (y + h > 272) { d.addPage(); y = 25; } }, start = d.getNumberOfPages();
  f('normal', 7); d.setTextColor(90); d.text(rein([s.name, s.strasse, s.ort].filter(Boolean).join(' · ')), L, 48); d.setTextColor(0); f('normal', 11); b.an.filter(Boolean).slice(0, 6).forEach((z, i) => d.text(d.splitTextToSize(rein(z), 80)[0], L, 55 + i * 5));
  d.setDrawColor(170); d.line(5, 105, 9, 105); d.line(5, 210, 9, 210); f('normal', 10); d.text(rein(tag(b.datum || HB.heute)), R, 92, { align: 'right' }); f('bold', 13); const ti = d.splitTextToSize(rein(b.titel), B); d.text(ti, L, 102); y = 104 + ti.length * 6;
  for (const t of b.teile) {
    if (t.p != null) { f('normal', 10.5); for (const abs of rein(t.p).split('\n')) { const z = d.splitTextToSize(abs || ' ', B); for (const q of z) { neu(5); d.text(q, L, y); y += 5; } } y += 3; continue; }
    f('normal', 9); const n = t.t[0].length, w = Array.from({ length: n }, (_, i) => Math.max(...t.t.map(r => d.getTextWidth(rein(r[i])))) + 4); const zahl = i => t.t.slice(1).some(r => /€$|%$/.test(r[i] || '')) && t.t.slice(1).every(r => !r[i] || /€$|%$|^[\d.,+-]+$/.test(rein(r[i]))); let ges = w.reduce((a, x) => a + x, 0); if (ges > B) { const fix = w.map((x, i) => zahl(i) ? x : 0), rest = B - fix.reduce((a, x) => a + x, 0), fl = ges - fix.reduce((a, x) => a + x, 0); w.forEach((x, i) => { if (!fix[i]) w[i] = x / fl * rest; }); } else w[zahl(0) ? n - 1 : 0] += B - ges;
    t.t.forEach((r, k) => { f(!k || k === t.t.length - 1 && t.t.length > 3 && zahl(n - 1) ? 'bold' : 'normal', 9); const z = r.map((c, i) => d.splitTextToSize(rein(c), w[i] - 2)), h = Math.max(1, ...z.map(a => a.length)) * 4.2 + 2.4; neu(h); let x = L; z.forEach((c, i) => { const re = zahl(i); d.text(c, re ? x + w[i] - 1 : x, y + .6, re ? { align: 'right' } : {}); x += w[i]; }); y += h; d.setDrawColor(k ? 215 : 60); d.line(L, y - 3.6, R, y - 3.6); }); y += 4;
  }
  const g = b.giro > 0 && s.name && H.girocode(s.kontoName || s.name, s.iban || '', b.giro, b.titel + ' ' + b.an[0]); if (g) { neu(38); malQr(d, await qr(g), L, y, 28); f('bold', 10); d.text('Bequem bezahlen', L + 33, y + 6); f('normal', 9); d.text(['Diesen Code mit der Banking-App scannen.', 'Betrag, Konto und Zweck sind schon ausgefüllt: ' + rein(eur(b.giro))], L + 33, y + 12); }
  if (b.qrlink) { neu(48); malQr(d, await qr(b.qrlink), L, y, 38); f('bold', 10); d.text('Mit dem Handy öffnen', L + 43, y + 8); f('normal', 9); d.text('Kamera auf den Code halten und den Link antippen.', L + 43, y + 14); }
  const bis = d.getNumberOfPages(); for (let i = start; i <= bis; i++) { d.setPage(i); f('normal', 7.5); d.setTextColor(90); d.text(rein([s.name, s.tel, s.email, s.iban && 'IBAN ' + s.iban].filter(Boolean).join('  ·  ')), L, 286); if (bis > start) d.text('Seite ' + (i - start + 1) + ' von ' + (bis - start + 1), R, 286, { align: 'right' }); d.setTextColor(0); } d.setPage(bis);
}
async function alsPdf(briefe) { const l = [].concat(briefe), d = await neuesPdf(l.flatMap(alleTexte).concat(HB.D.setup.name || '')); for (let i = 0; i < l.length; i++) { if (i) d.addPage(); await seite(d, l[i]); } return d; }
const datei = b => H.norm(b.titel + '-' + (b.an?.[0] || '')).replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/-$/, '') + '.pdf';
async function aushangPdf(o, titel, text) { // Türaushang: Code öffnet eine E-Mail mit dem richtigen Haus
  const s = HB.D.setup, d = await neuesPdf([o.name, titel, text, s.name || '']); d.setFillColor(18, 57, 156); d.roundedRect(20, 20, 170, 34, 4, 4, 'F'); d.setTextColor(255); d.setFont(d.fam, 'bold'); d.setFontSize(30); d.text(rein(o.name), 105, 42, { align: 'center' }); d.setTextColor(0); d.setFontSize(24); d.text(d.splitTextToSize(rein(titel), 165), 105, 74, { align: 'center' }); d.setFont(d.fam, 'normal'); d.setFontSize(14); d.text(d.splitTextToSize(rein(text), 150), 105, 98, { align: 'center' });
  malQr(d, await qr('mailto:' + s.email + '?subject=' + encodeURIComponent('[HB-SCHADEN-' + o.id + '] Schaden in ' + o.name) + '&body=' + encodeURIComponent('Was ist kaputt?\n\nWo genau (Wohnung, Etage)?\n\nMein Name:')), 60, 128, 90); d.setFontSize(13); d.text(rein([s.name, s.tel, s.email].filter(Boolean).join('  ·  ')), 105, 238, { align: 'center' }); return d;
}
Object.assign(HB, { neuesPdf, pdfRein: rein, lade, alsPdf, pdfName: datei, pdf64: d => d.output('datauristring').split(',')[1], pdfSichern: async (briefe, name) => { try { const l = [].concat(briefe), d = await alsPdf(l); return HB.sichern(name || datei(l[0]), d.output('blob')); } catch (e) { HB.toast(e.message); } }, aushangPdf, qr });
Object.assign(HB.A, { briefpdf() { HB.pdfSichern(HB.liesBrief()); }, async qraushang(d) { const o = HB.by('objekte', d.id); if (!HB.D.setup.email) return HB.toast('Bitte zuerst unter Verwaltung Ihre E-Mail-Adresse eintragen.'); try { HB.sichern('aushang-' + H.norm(o.name).replace(/\W+/g, '-') + '.pdf', (await aushangPdf(o, 'Etwas ist kaputt?', 'Code scannen, kurz beschreiben, abschicken.\nDie Meldung landet sofort bei uns, mit dem richtigen Haus.')).output('blob')); } catch (e) { HB.toast(e.message); } } });
}
