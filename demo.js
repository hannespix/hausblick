// Musterbestand: frei erfundene Häuser und Personen, relativ zum heutigen Tag erzeugt. Wird nie von selbst gespeichert.
(function (root) {
root.musterbestand = function (heute, H) {
  const Y = +heute.slice(0, 4), J = Y - 1, ym0 = heute.slice(0, 7), ago = n => H.plusMon(ym0, -n) + '-01', D = {};
  const iban = n => { const b = '00000000' + String(n).padStart(10, '0'); let r = 0; for (const z of b + '131400') r = (r * 10 + +z) % 97; return 'DE' + H.pad(98 - r) + b; };
  D.setup = { name: 'Hausverwaltung Muster', strasse: 'Marktplatz 1', ort: '04109 Leipzig', email: 'post@hausverwaltung.example', tel: '0341 555 0100', iban: iban(1), glaeubiger: 'DE98ZZZ09999999999', vpi: 125.9, vpiMonat: '2026-11', basis: 1.52, basisAb: '2026-07-01' };
  D.objekte = [
    { id: 'o1', name: 'Lindenstraße 12', nr: '12', ort: '04107 Leipzig', typ: 'miete', baujahr: 1904, farbe: '#efb65a', dach: 'giebel', kappung: 15, verbrauchsanteil: 70, fern: true, energieausweis: H.plusMonTag(heute, 4), wert: 1480000, rate: 3900 },
    { id: 'o2', name: 'Gartenweg 5', nr: '5', ort: '04229 Leipzig', typ: 'miete', baujahr: 1928, farbe: '#e58f7b', dach: 'walm', kappung: 15, verbrauchsanteil: 70, fern: false, energieausweis: H.plusMonTag(heute, 60), wert: 890000, rate: 2100 },
    { id: 'o3', name: 'Am Kanal 3', nr: '3', ort: '04177 Leipzig', typ: 'miete', baujahr: 1996, farbe: '#9fcdb4', dach: 'flach', kappung: 15, verbrauchsanteil: 50, fern: true, energieausweis: H.plusMonTag(heute, 38), wert: 1120000, rate: 2950 },
    { id: 'o4', name: 'WEG Rosenhof 7', nr: '7', ort: '04155 Leipzig', typ: 'weg', baujahr: 1978, farbe: '#c4b5dd', dach: 'flach', kappung: 15, verbrauchsanteil: 70, fern: true, energieausweis: H.plusMonTag(heute, 25), wert: 0, rate: 0 }];
  const E = D.einheiten = [], V = D.vertraege = [], Z = D.zahlungen = []; let nr = 10;
  const L = ['EG', '1. OG', '2. OG', '3. OG'];
  // Haus, Etage, Seite, Fläche, Zimmer, Vergleichsmiete, [Name, Personen, seit Monaten, kalt, bk, hk, Art, Verhalten]
  const R = [
    ['o1', 0, 0, 84, 2, 0, ['Buchhandlung Seitenweise', 2, 74, 1180, 190, 130, 'index', '']],
    ['o1', 0, 1, 58, 2, 9.8, ['Helga Brandt', 1, 212, 402, 105, 88, 'standard', '']],
    ['o1', 1, 0, 92, 3, 9.8, ['Familie Yilmaz', 4, 61, 748, 175, 128, 'standard', '']],
    ['o1', 1, 1, 71, 3, 9.8, ['Jonas Petersen', 2, 29, 675, 130, 98, 'index', 'rueckstand']],
    ['o1', 2, 0, 92, 3, 9.8, ['Nadja Kowalski & Tim Reuter', 2, 40, 790, 160, 120, 'standard', '']],
    ['o1', 2, 1, 71, 3, 9.8, null],
    ['o1', 3, 0, 88, 3, 9.8, ['Dr. Amara Okafor', 1, 19, 968, 150, 112, 'staffel', '']],
    ['o1', 3, 1, 64, 2, 9.8, ['Felix Neumann', 1, 52, 552, 112, 84, 'standard', 'spaet']],
    ['o2', 0, 0, 62, 2, 8.6, ['Karl-Heinz Vogt', 2, 301, 341, 108, 92, 'standard', '']],
    ['o2', 0, 1, 62, 2, 8.6, ['Lena Fischer', 1, 16, 527, 104, 82, 'index', '']],
    ['o2', 1, 0, 78, 3, 8.6, ['Familie Nguyen', 5, 88, 561, 178, 126, 'standard', '']],
    ['o2', 1, 1, 78, 3, 8.6, ['Marta Silva', 2, 33, 640, 142, 104, 'standard', 'teil']],
    ['o2', 2, 0, 49, 2, 8.6, ['Paul Zimmermann', 1, 24, 436, 88, 66, 'index', '', 3]],
    ['o2', 2, 1, 49, 2, 8.6, ['Aylin Demir', 1, 7, 455, 88, 66, 'index', '']],
    ['o3', 0, 0, 104, 4, 10.4, ['Familie Hartmann', 4, 45, 1040, 190, 108, 'standard', '']],
    ['o3', 1, 0, 104, 4, 10.4, ['Sofia & Ben Krause', 3, 27, 1123, 185, 105, 'index', '']],
    ['o3', 2, 0, 104, 4, 10.4, ['Ingrid Lorenz', 1, 118, 832, 160, 90, 'standard', '']],
    ['o3', 3, 0, 96, 3, 10.4, ['Mehmet Aksoy', 2, 13, 1090, 170, 92, 'index', '']]];
  const vpiAlt = n => H.r2(125.9 / (1 + .0215 * n / 12)); // gerundeter Musterwert, kein amtlicher Indexstand
  R.forEach(([o, et, p, fl, zi, vg, m]) => {
    const id = 'e' + E.length, ein = o === 'o3'; E.push({ id, objekt: o, name: L[et] + (ein ? '' : p ? ' rechts' : ' links'), etage: et, pos: p, flaeche: fl, zimmer: zi, vergleich: vg, typ: vg ? 'Wohnung' : 'Gewerbe', mea: 0 });
    if (!m) { const v = { id: 'v' + V.length, einheit: id, mieter: 'Rosa Winkler', personen: 2, beginn: ago(66), ende: H.monEnde(H.plusMon(ym0, -4)), art: 'standard', mieten: [{ ab: ago(66), kalt: 610, bk: 128, hk: 96 }], kaution: 1830, kautionGezahlt: 1830, kontoAb: J + '-01-01', iban: iban(nr++) }; V.push(v); zahle(v, ''); return; }
    const [name, pers, seit, kalt, bk, hk, art, verh, ausz] = m, beginn = ago(seit), v = { id: 'v' + V.length, einheit: id, mieter: name, personen: pers, email: H.norm(name).split(/\W+/).filter(w => !['familie', 'dr'].includes(w))[0] + '@mail.example', tel: '0341 555 01' + H.pad(nr), beginn, ende: ausz ? H.monEnde(H.plusMon(ym0, ausz)) : null, art, kaution: kalt * 3, kautionGezahlt: name.startsWith('Aylin') ? 910 : kalt * 3, iban: iban(nr++), sepa: nr % 3 !== 0, mandat: 'M-' + (1000 + nr), mandatDatum: beginn, kontoAb: beginn > J + '-01-01' ? beginn : J + '-01-01' };
    v.mieten = [{ ab: beginn, kalt, bk, hk }];
    if (art === 'standard' && seit > 40) v.mieten = [{ ab: beginn, kalt: Math.round(kalt * .93), bk: Math.round(bk * .9), hk: Math.round(hk * .85) }, { ab: ago(28), kalt, bk, hk }];
    if (art === 'index') { const l = Math.min(seit, 25); v.indexMonat = H.plusMon(ym0, -l - 1); v.indexStand = vpiAlt(l); if (seit > 25) v.mieten = [{ ab: beginn, kalt: Math.round(kalt * .95), bk, hk }, { ab: ago(25), kalt, bk, hk }]; }
    if (art === 'staffel') v.mieten = [{ ab: beginn, kalt: 940, bk, hk }, { ab: ago(7), kalt, bk, hk }, { ab: H.plusMon(ym0, 3) + '-01', kalt: 996, bk, hk }];
    V.push(v); zahle(v, verh);
  });
  function zahle(v, verh) {
    for (let ym = v.kontoAb.slice(0, 7), i = 0; ym <= ym0; ym = H.plusMon(ym, 1), i++) {
      const s = H.soll(v, ym).ges, alt = H.monAbst(ym, ym0); if (!s) continue; let d = ym + '-0' + (1 + i % 3), b = s;
      if (verh === 'rueckstand' && alt < 2) continue; if (verh === 'rueckstand' && alt === 2) b = 500;
      if (verh === 'teil' && alt === 0) b = s - 180;
      if (verh === 'spaet' && [3, 7, 8, 14].includes(alt)) d = H.plusMon(ym, 1) + '-0' + 2;
      if (d <= heute) Z.push({ id: 'z' + Z.length, vertrag: v.id, datum: d, betrag: H.r2(b), text: (v.art === 'hausgeld' ? 'Hausgeld ' : 'Miete ') + ym.slice(5) + '/' + ym.slice(0, 4) });
    }
  }
  [['Claudia Weiss', 178, 82], ['Robert Engel', 142, 64], ['Eheleute Schubert', 178, 82], ['Claudia Weiss', 142, 64], ['Omar Haddad', 198, 91], ['Greta Jansen', 162, 74]].forEach(([n, mea, fl], i) => {
    const id = 'w' + i, et = i >> 1; E.push({ id, objekt: 'o4', name: L[et] + (i % 2 ? ' rechts' : ' links'), etage: et, pos: i % 2, flaeche: fl, zimmer: 3, vergleich: 0, typ: 'Eigentum', mea, eigentuemer: n });
    const v = { id: 'vw' + i, einheit: id, mieter: n, personen: 2, beginn: ago(70), ende: null, art: 'hausgeld', kaution: 0, kautionGezahlt: 0, mieten: [{ ab: ago(70), kalt: Math.round(mea * 2.1), bk: 0, hk: 0 }], kontoAb: J + '-01-01', iban: iban(nr++), sepa: true, mandat: 'H-' + (200 + i), mandatDatum: ago(70), email: H.norm(n).split(' ').pop() + '@mail.example' }; V.push(v); zahle(v, i === 4 ? 'teil' : '');
  });
  const K = D.kosten = [], k = (o, j, art, betrag, schluessel, x) => K.push({ id: 'k' + K.length, objekt: o, jahr: j, art, betrag, schluessel, ...x });
  for (const [j, f] of [[J, 1], [Y, 1.04]]) {
    const g = x => H.r2(x * f);
    k('o1', j, 'Grundsteuer', g(2210), 'flaeche'); k('o1', j, 'Gebäudeversicherung', g(2480), 'flaeche'); k('o1', j, 'Wasser und Abwasser', g(3120), 'wasser'); k('o1', j, 'Müllabfuhr', g(1390), 'personen'); k('o1', j, 'Hausreinigung', g(2160), 'einheit', { lohn35a: g(2050) }); k('o1', j, 'Schornsteinfeger', g(210), 'flaeche', { lohn35a: g(190) }); k('o1', j, 'Allgemeinstrom', g(480), 'flaeche'); k('o1', j, 'Heizung', g(8900), 'heizung', { co2kg: 19300, co2kosten: g(1262) }); k('o1', j, 'Warmwasser', g(3150), 'warmwasser', { co2kg: 3600, co2kosten: g(235) }); k('o1', j, 'Verwaltung und Bank', g(2900), 'nicht'); k('o1', j, 'Reparaturen', g(6400), 'nicht');
    k('o2', j, 'Grundsteuer', g(1240), 'flaeche'); k('o2', j, 'Gebäudeversicherung', g(1610), 'flaeche'); k('o2', j, 'Wasser und Abwasser', j === Y ? 3390 : 2350, 'wasser'); k('o2', j, 'Müllabfuhr', g(980), 'personen'); k('o2', j, 'Gartenpflege', g(1150), 'einheit', { lohn35a: g(980) }); k('o2', j, 'Heizung', g(6100), 'heizung', { co2kg: 13900, co2kosten: g(909) }); k('o2', j, 'Warmwasser', g(1900), 'warmwasser', { co2kg: 2100, co2kosten: g(137) }); k('o2', j, 'Verwaltung und Bank', g(2100), 'nicht'); k('o2', j, 'Dachrinne erneuert', g(3800), 'nicht');
    k('o3', j, 'Grundsteuer', g(1580), 'flaeche'); k('o3', j, 'Gebäudeversicherung', g(1450), 'flaeche'); k('o3', j, 'Wasser und Abwasser', g(1720), 'wasser'); k('o3', j, 'Müllabfuhr', g(760), 'personen'); k('o3', j, 'Aufzug', g(1480), 'einheit', { lohn35a: g(900) }); k('o3', j, 'Heizung', g(3100), 'heizung', { co2kg: 5900, co2kosten: g(386) }); k('o3', j, 'Warmwasser', g(1250), 'warmwasser', { co2kg: 1500, co2kosten: g(98) }); k('o3', j, 'Verwaltung und Bank', g(1500), 'nicht');
    k('o4', j, 'Heizung und Wasser', g(9200), 'mea'); k('o4', j, 'Versicherung', g(2300), 'mea'); k('o4', j, 'Hausmeister', g(4100), 'mea', { lohn35a: g(3900) }); k('o4', j, 'Dachrinne Nordseite', g(1800), 'mea', { ausRuecklage: true }); k('o4', j, 'Verwaltervergütung', g(2100), 'mea');
  }
  D.verbrauch = E.filter(e => e.objekt !== 'o4').flatMap((e, i) => [J, Y].map(j => { const q = .72 + (i * 37 % 60) / 100; return { id: 'm' + e.id + j, einheit: e.id, jahr: j, heizung: Math.round(e.flaeche * 14 * q), warmwasser: Math.round(e.flaeche * .24 * q * 10) / 10, wasser: Math.round(e.flaeche * .7 * q * (e.id === 'e9' && j === Y ? 2.1 : 1)) }; }));
  D.partner = [{ id: 'p1', name: 'Sanitär Wolff', gewerk: 'Heizung und Sanitär', tel: '0341 555 0171', email: 'dienst@wolff.example' }, { id: 'p2', name: 'Elektro Funke', gewerk: 'Elektro', tel: '0341 555 0172', email: 'buero@funke.example' }, { id: 'p3', name: 'Dach & Fach Meyer', gewerk: 'Dach', tel: '0341 555 0173', email: 'info@dachmeyer.example' }, { id: 'p4', name: 'Aufzugsdienst Nord', gewerk: 'Aufzug', tel: '0341 555 0174', email: 'service@aufzug.example' }];
  D.vorgaenge = [
    { id: 't1', titel: 'Heizung wird nicht warm', text: 'Seit gestern Abend bleiben alle Heizkörper kalt, zwei Kinder im Haushalt.', objekt: 'o1', einheit: 'e2', status: 'neu', prio: 'dringend', gemeldet: H.plusTage(heute, -1), partner: 'p1', kosten: 0 },
    { id: 't2', titel: 'Klingel ohne Funktion', text: 'Klingel und Türöffner reagieren nicht.', objekt: 'o2', einheit: 'e9', status: 'beauftragt', prio: 'normal', gemeldet: H.plusTage(heute, -6), partner: 'p2', termin: H.plusTage(heute, 5), kosten: 0 },
    { id: 't3', titel: 'Wasserfleck an der Decke', text: 'Fleck im Schlafzimmer, etwa 40 cm, wächst nach Regen.', objekt: 'o1', einheit: 'e6', status: 'beauftragt', prio: 'dringend', gemeldet: H.plusTage(heute, -4), partner: 'p3', termin: H.plusTage(heute, 2), kosten: 0, angebote: [{ id: 'a1', firma: 'Dach & Fach Meyer', betrag: 2480, positionen: ['Ziegel tauschen', 'Unterspannbahn erneuern', 'Gerüst stellen', 'Entsorgung'], termin: H.plusTage(heute, 2), garantie: 5, festpreis: true }, { id: 'a2', firma: 'Bedachungen Kunze', betrag: 1950, positionen: ['Ziegel tauschen', 'Unterspannbahn erneuern'], termin: H.plusTage(heute, 16), garantie: 2, festpreis: true }, { id: 'a3', firma: 'Zimmerei Brix', betrag: 3120, positionen: ['Ziegel tauschen', 'Unterspannbahn erneuern', 'Gerüst stellen', 'Entsorgung', 'Dachfenster abdichten'], termin: H.plusTage(heute, 9), garantie: 5, festpreis: false }] },
    { id: 't4', titel: 'Renovierung vor Neuvermietung', text: 'Wände streichen, Dielen ölen, Bad verfugen.', objekt: 'o1', einheit: 'e5', status: 'beauftragt', prio: 'normal', gemeldet: H.plusTage(heute, -40), partner: '', kosten: 4200 },
    { id: 't5', titel: 'Aufzug ruckelt', text: 'Zwischen dem 2. und 3. OG.', objekt: 'o3', einheit: '', status: 'neu', prio: 'normal', gemeldet: H.plusTage(heute, -2), partner: 'p4', kosten: 0 },
    { id: 't6', titel: 'Tropfender Wasserhahn', text: 'Kartusche getauscht.', objekt: 'o3', einheit: 'e16', status: 'erledigt', prio: 'normal', gemeldet: H.plusTage(heute, -20), partner: 'p1', kosten: 118 }];
  D.termine = [
    { id: 'd1', titel: 'Rauchmelder prüfen', objekt: 'o1', datum: H.plusTage(heute, 26), intervall: 12 }, { id: 'd2', titel: 'Heizungswartung', objekt: 'o2', datum: H.plusTage(heute, 48), intervall: 12 },
    { id: 'd3', titel: 'Aufzug Hauptprüfung', objekt: 'o3', datum: H.plusTage(heute, 71), intervall: 24 }, { id: 'd4', titel: 'Legionellenprüfung', objekt: 'o1', datum: H.plusTage(heute, 110), intervall: 36 },
    { id: 'd5', titel: 'Einladung zur Versammlung verschicken', objekt: 'o4', datum: H.plusTage(heute, 62), intervall: 12, text: 'Mindestens drei Wochen vor dem Termin (§ 24 Abs. 4 WEG).' }];
  D.beschluesse = [{ id: 'b1', objekt: 'o4', nr: 1, datum: ago(9), titel: 'Wirtschaftsplan ' + Y, text: 'Der Wirtschaftsplan wird in der vorgelegten Fassung beschlossen.', ja: 858, nein: 0, enth: 142, prinzip: 'mea', angenommen: true }, { id: 'b2', objekt: 'o4', nr: 2, datum: ago(9), titel: 'Balkonkraftwerke', text: 'Steckersolargeräte an den Südbalkonen werden mit einheitlicher Befestigung gestattet.', ja: 660, nein: 340, enth: 0, prinzip: 'mea', angenommen: true }];
  D.abrechnungen = [{ id: 'o3-' + J, objekt: 'o3', jahr: J, versandt: H.plusTage(heute, -45) }]; D.briefe = [];
  D.stand = heute;
  // Laufende Verträge, Interessenten, Bauteile
  D.dauer = [{ id: 'dv1', titel: 'Aufzugswartung', firma: 'Aufzugsdienst Nord', objekt: 'o3', betrag: 1480, beginn: Y - 4 + '-04-01', ende: H.plusTage(H.plusMonTag(H.plusTage(heute, 40), 3), 0), frist: 3, verlaengerung: 12 }, { id: 'dv2', titel: 'Gebäudeversicherung', firma: 'Sächsische Feuer', objekt: 'o1', betrag: 2480, beginn: Y - 9 + '-01-01', ende: Y + '-12-31', frist: 3, verlaengerung: 12 }, { id: 'dv3', titel: 'Messdienst Heizung', firma: 'Wärmezähler Ost', objekt: 'o2', betrag: 640, beginn: Y - 9 + '-07-01', ende: Y + 1 + '-06-30', frist: 3, verlaengerung: 24 }];
  D.interessenten = [{ id: 'i1', einheit: 'e5', name: 'Lea Sommer', email: 'lea.sommer@mail.example', tel: '0341 555 0191', personen: 2, netto: 3650, einzug: H.plusTage(heute, 38), unterlagen: true, seit: H.plusTage(heute, -6) }, { id: 'i2', einheit: 'e5', name: 'Jakob Stein', email: 'jakob.stein@mail.example', personen: 1, netto: 1900, einzug: H.plusTage(heute, 100), seit: H.plusTage(heute, -4) }, { id: 'i3', einheit: 'e5', name: 'Familie Costa', email: 'costa@mail.example', personen: 4, seit: H.plusTage(heute, -1) }];
  D.wechsel = [{ id: D.vertraege.find(v => v.einheit === 'e5' && v.ende).id, erledigt: Object.fromEntries(['uebergabe', 'zaehler', 'klingel'].map(k => [k, H.plusTage(heute, -110)])) }]; D.bauteile = [['o1', 'heizung', 2006], ['o1', 'dach', 1994], ['o1', 'fenster', 2011], ['o1', 'treppenhaus', 2019], ['o1', 'rauchmelder', 2018], ['o2', 'heizung', 2009], ['o2', 'fenster', 1999], ['o3', 'heizung', 2016], ['o3', 'aufzug', 1996], ['o4', 'heizung', 2004], ['o4', 'dach', 2001]].map(([objekt, art, jahr]) => ({ id: objekt + '-' + art, objekt, art, jahr }));
  // Eigentümergemeinschaft: Plan, Rücklage, Kontostände
  const plan = f => [['Heizung und Wasser', 9200], ['Versicherung', 2300], ['Hausmeister', 4100], ['Verwaltervergütung', 2100]].map(([art, b]) => ({ art, betrag: Math.round(b * f), schluessel: 'mea' })); D.regeln = []; D.belege = []; D.journal = [];
  D.wegjahre = [{ id: 'o4-' + J, objekt: 'o4', jahr: J, plan: plan(1), zufuehrung: 7500, anfang: 41200, zinsen: 312.4, giroAnfang: 3150, beschlossen: J - 1 + '-11-20' }, { id: 'o4-' + Y, objekt: 'o4', jahr: Y, plan: plan(1.03), zufuehrung: 7500, anfang: 47212.4, zinsen: 0, giroAnfang: 0, beschlossen: ago(9) }];
  const w4 = H.wegAbrechnung(D, 'o4', J); D.wegjahre[0].giro = w4.giroSoll; D.wegjahre[0].rkonto = w4.ruecklage.ende; D.wegjahre[1].giroAnfang = w4.giroSoll;
  D.runden = [{ id: 'fruehjahr', objekt: 'o4', art: 'versammlung', titel: 'Eigentümerversammlung ' + (Y + 1), phase: 'themen', prinzip: 'mea', form: 'hybrid', themenBis: H.plusTage(heute, 12), datum: H.plusTage(heute, 47), zeit: '18:00', ort: 'Gemeindesaal, Rosenweg 2', teilnehmer: [], tops: [], log: [],
    themen: [{ id: 'th1', titel: 'Ladepunkte in der Tiefgarage', text: 'Zwei Stellplätze sollten eine Wallbox bekommen. Bitte Angebote einholen.', von: 'omar-haddad', wann: H.plusTage(heute, -2) + 'T18:12:00Z', stuetzen: ['greta-jansen'] }, { id: 'th2', titel: 'Fahrradständer im Hof', text: 'Im Hof liegen ständig Räder. Ein überdachter Ständer würde helfen.', von: 'greta-jansen', wann: H.plusTage(heute, -1) + 'T09:40:00Z', stuetzen: [] }] }];
  D.runden[0].teilnehmer = H.teilnehmer(Object.assign(D, { stand: heute }), 'o4').map((t, i) => ({ ...t, token: 'muster' + i }));
  const vv = n => V.find(x => x.mieter.includes(n)), post = (id, n, betreff, text, tg, x) => ({ id, richtung: 'ein', vertrag: vv(n).id, name: n, email: vv(n).email, betreff, text, datum: H.plusTage(heute, -tg) + 'T0' + (7 + tg) + ':24:00Z', status: 'neu', ...x });
  D.nachrichten = [post('n1', 'Lena Fischer', 'Schlüssel verloren', 'Guten Tag,\n\nich habe leider meinen Haustürschlüssel verloren. Kann ich einen nachbestellen und was kostet das?\n\nViele Grüße\nLena Fischer', 0, { getan: 'Frage erkannt, Antwort vorbereitet', vorschlag: 'Guten Tag Lena Fischer,\n\ndanke für die Nachricht. Wir bestellen Ihnen gern einen neuen Haustürschlüssel. Die Kosten nennen wir Ihnen, sobald das Angebot vorliegt.\n\nMit freundlichen Grüßen\nHausverwaltung Muster' }),
    post('n2', 'Paul Zimmermann', '[HB-ZAEHLER] Zählerstand', 'Heizung: 4.812\nWarmwasser: 96,4', 1, { status: 'erledigt', getan: 'Zählerstand übernommen' })];
  // Zahldaten der Kosten, Zähler, Darlehen, Steuer, Konten, Honorar, Maßnahmen, Akten
  K.forEach((c, i) => { const d = c.jahr + '-' + H.pad(1 + i * 5 % 12) + '-' + H.pad(3 + i * 7 % 24); if (d <= heute) c.bezahlt = d; });
  D.zaehler = []; const vj = (e, j) => D.verbrauch.find(m => m.einheit === e && m.jahr === j) || {}, zz = x => D.zaehler.push({ id: 'z' + 'aehler' + D.zaehler.length, haupt: false, ...x });
  E.filter(e => ['o1', 'o2'].includes(e.objekt)).forEach((e, i) => { const m = vj(e.id, J), m2 = vj(e.id, Y), teil = H.tage(Y + '-01-01', heute) / 365; [['heizung', m.heizung, m2.heizung, 40215], ['warmwasser', m.warmwasser, m2.warmwasser, 61780], ['kaltwasser', H.r2(m.wasser - m.warmwasser), H.r2(m2.wasser - m2.warmwasser), 88140]].forEach(([art, b, b2, n], j) => { const a = 300 + i * 41 + j * 13; zz({ objekt: e.objekt, einheit: e.id, art, nummer: String(n + i), lage: art === 'heizung' ? 'Wohnzimmer' : 'Bad', eingebaut: (e.objekt === 'o2' && i % 5 === 4 && j === 2 ? Y - 7 : Y - 3) + '-05-12', staende: [{ datum: J - 1 + '-12-31', wert: a, grund: 'jahr' }, { datum: J + '-12-31', wert: H.r2(a + b), grund: 'jahr' }, ...(teil > .3 ? [{ datum: H.plusTage(heute, -9), wert: H.r2(a + b + b2 * teil), grund: 'kontrolle' }] : [])] }); }); });
  const hw = H.r2(H.summe(E.filter(e => e.objekt === 'o1'), e => vj(e.id, J).wasser)); zz({ objekt: 'o1', einheit: '', haupt: true, art: 'kaltwasser', nummer: 'HW-2291', lage: 'Keller, Straßenseite', eingebaut: Y - 2 + '-03-01', staende: [{ datum: J - 1 + '-12-31', wert: 5120, grund: 'jahr' }, { datum: J + '-12-31', wert: H.r2(5120 + hw * 1.06), grund: 'jahr' }] });
  D.schluessel = [{ id: 's1', objekt: 'o3', name: 'Aufzug ab 1. OG', anteile: { e15: 1, e16: 2, e17: 3 } }];
  D.darlehen = [{ id: 'dl1', objekt: 'o1', bank: 'Stadtsparkasse', betrag: 740000, zins: 1.65, tilgung: 2.5, beginn: Y - 6 + '-04-30', zinsbindung: H.plusMonTag(heute, 7), anschluss: 3.6, nummer: '600 118 24', sonder: [{ datum: Y - 2 + '-12-15', betrag: 20000 }] }, { id: 'dl2', objekt: 'o2', bank: 'Volksbank', betrag: 420000, zins: 2.1, tilgung: 2, beginn: Y - 4 + '-09-30', zinsbindung: Y + 6 + '-09-30' }];
  D.steuer = [{ id: 'o1', kauf: Y - 6 + '-05-01', kaufpreis: 1120000, nebenkosten: 98000, gebaeude: 74, art: 'linear', grundsteuer: 2298.4, aktenzeichen: '232/118/04711' }, { id: 'o2', kauf: Y - 4 + '-10-01', kaufpreis: 690000, nebenkosten: 61000, gebaeude: 70, art: 'linear', grundsteuer: 1289.6 }];
  D.gesellschafter = [{ id: 'g1', objekt: 'o1', name: 'Ulrike Sander', anteil: 60, email: 'ulrike.sander@mail.example', iban: iban(501), buchungen: [{ id: 'gb1', datum: J + '-06-30', betrag: -12000, text: 'Entnahme' }] }, { id: 'g2', objekt: 'o1', name: 'Martin Sander', anteil: 40, iban: iban(502), buchungen: [] }];
  D.bankkonten = [{ id: 'bk1', name: 'Mietkonto', art: 'giro', iban: iban(1), objekt: '', anfang: 18400, anfangAm: J + '-12-31' }, { id: 'bk2', name: 'Rosenhof Hausgeld', art: 'giro', iban: iban(2), inhaber: 'WEG Rosenhof 7', objekt: 'o4', anfang: w4.giroSoll, anfangAm: J + '-12-31' }, { id: 'bk3', name: 'Kautionen', art: 'kaution', iban: iban(3), objekt: '', anfang: H.r2(H.summe(V, v => +v.kautionGezahlt || 0)), anfangAm: J + '-12-31' }];
  D.partner.forEach((p, i) => p.iban ||= iban(601 + i)); D.ausgaenge = [{ id: 'au1', name: 'Dach & Fach Meyer', iban: iban(603), betrag: 486.71, zweck: 'Rechnung 2217 Notabdichtung', faellig: H.plusTage(heute, 6), objekt: 'o1', kostenart: 'Reparatur Dach', status: 'offen', erfasst: H.plusTage(heute, -3) }, { id: 'au2', name: 'Grünwerk Leipzig', iban: iban(620), betrag: 142.8, zweck: 'Rechnung 88 Heckenschnitt', faellig: H.plusTage(heute, 11), objekt: 'o2', kostenart: 'Gartenpflege', status: 'offen', erfasst: H.plusTage(heute, -1) }];
  D.honorare = [{ id: 'h1', objekt: 'o1', satz: 24, stunde: 58, ust: 19, takt: 3, ab: ago(3), empfaenger: 'Ulrike Sander', anschrift: 'Parkallee 9, 04105 Leipzig', email: 'ulrike.sander@mail.example' }, { id: 'h2', objekt: 'o4', satz: 29, stunde: 62, ust: 19, takt: 1, ab: ago(1), empfaenger: 'WEG Rosenhof 7', anschrift: 'Rosenhof 7, 04155 Leipzig', email: 'beirat@rosenhof.example' }]; D.rechnungen = [];
  D.zeiten = [{ id: 'zt1', datum: H.plusTage(heute, -4), minuten: 75, text: 'Ortstermin Wasserfleck mit Dachdecker', objekt: 'o1', vorgang: 't3', berechnen: true }];
  D.massnahmen = [{ id: 'ms1', objekt: 'o1', titel: 'Fenster zur Straße erneuern', typ: 'modernisierung', beginn: H.plusTage(heute, 118), ende: H.plusTage(heute, 160), budget: 64000, erhaltung: 18000, foerderung: 9000, steuer: 'afa', warum: 'Weniger Straßenlärm und niedrigere Heizkosten durch dreifach verglaste Fenster.' }, { id: 'ms2', objekt: 'o2', titel: 'Treppenhaus streichen', typ: 'erhaltung', beginn: H.plusTage(heute, -60), ende: H.plusTage(heute, 10), budget: 5200, steuer: 'sofort' }];
  k('o2', Y, 'Malerarbeiten Treppenhaus', 3480, 'nicht', { massnahme: 'ms2', firma: 'Maler Kern', datum: H.plusTage(heute, -20), bezahlt: H.plusTage(heute, -12) });
  D.vorlagen = [{ id: 'vl1', name: 'Rauchmelder', titel: 'Prüfung der Rauchmelder in {Wohnung}', text: 'am ____________ prüfen wir im Haus {Haus} die Rauchmelder. Das dauert je Wohnung etwa zehn Minuten.\n\nBitte sorgen Sie dafür, dass jemand zu Hause ist. Rückfragen gern unter {Telefon}.' }]; D.uebergaben = [];
  D.mietspiegel = [{ id: 'o1', stand: 'Musterwerte, kein amtlicher Mietspiegel', felder: [{ jvon: '', jbis: 1918, fvon: 40, fbis: 70, lage: '', unter: 8.4, mittel: 9.7, ober: 11.2 }, { jvon: '', jbis: 1918, fvon: 70, fbis: 110, lage: '', unter: 8.1, mittel: 9.4, ober: 10.8 }], merkmale: [{ id: 'balkon', name: 'Balkon', prozent: 25 }, { id: 'laerm', name: 'Laute Straße', prozent: -20 }] }]; E.filter(e => e.objekt === 'o1' && e.pos).forEach(e => e.merkmale = ['balkon']);
  const ve = D.vertraege.find(v => v.art === 'hausgeld' && (!v.ende || v.ende > heute)); D.zugaenge = [vv('Yilmaz'), ve].filter(Boolean).map((v, i) => ({ id: 'z' + i, token: [...crypto.getRandomValues(new Uint8Array(43))].map(b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join(''), vertraege: [v.id], name: v.mieter, beirat: !!i, gesperrt: false, seit: heute, gesendet: heute })); D.eingaenge = [];
  const vp = vv('Yilmaz'); vp.bewohner = [{ id: 'bw1', name: 'Deniz Yilmaz', rolle: 'Kind' }, { id: 'bw2', name: 'Selin Yilmaz', rolle: 'Mitmieter', tel: '0341 555 0188' }]; vp.schluessel = [{ id: 'sl1', art: 'Haustür', zahl: 3, aus: vp.beginn }, { id: 'sl2', art: 'Wohnung', nummer: 'K 1174', zahl: 3, aus: vp.beginn }]; vp.notizen = [{ id: 'nt1', datum: H.plusTage(heute, -33), text: 'Möchte einen Stellplatz, sobald einer frei wird.' }];
  return D;
};
root.musterbank = function (D, H, heute) {
  const v = n => D.vertraege.find(x => x.mieter.startsWith(n)), d = H.plusTage(heute, 0).split('-').reverse().join('.'), p = v('Jonas'), s = v('Marta'), eur = x => x.toFixed(2).replace('.', ',');
  return ['"Buchungstag";"Name Zahlungsbeteiligter";"IBAN Zahlungsbeteiligter";"Verwendungszweck";"Betrag"',
    `"${d}";"PETERSEN JONAS";"${p.iban}";"Miete, sorry fuer die Verspaetung";"${eur(H.soll(p, heute.slice(0, 7)).ges)}"`,
    `"${d}";"M. Silva";"DE00123";"Restmiete Silva Gartenweg";"180,00"`,
    `"${d}";"Stadtwerke";"DE00999";"Abschlag Strom";"-148,00"`,
    `"${d}";"Abfallwirtschaft Leipzig";"DE00555";"Muellgebuehr Lindenstraße 12";"-347,50"`,
    `"${d}";"Oma Erna";"DE00777";"fuer den Jungen";"50,00"`].join('\n');
};
if (typeof module !== 'undefined') module.exports = root;
})(typeof window !== 'undefined' ? window : {});
