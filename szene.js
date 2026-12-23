// Zeichnet die Straße: jedes Haus aus Etagen und Fenstern, Licht und Schild zeigen den Stand der Wohnung im gewählten Monat.
(function () {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const kurz = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
window.nachname = m => { if (/buchhandlung|gmbh|laden|praxis/i.test(m)) return m.split(' ')[0]; return m.split(/ & | und /).map(x => x.trim().split(' ').pop()).slice(-1)[0]; };
window.szene = function (D, ym, status, op = {}) { // op: aktion, bau (Knöpfe zum Anbauen), aktiv (hervorgehobene Wohnung)
  const mon = +ym.slice(5), jz = [12, 1, 2].includes(mon) ? 'winter' : mon < 6 ? 'fruehling' : mon < 9 ? 'sommer' : 'herbst', schnee = jz === 'winter';
  const EH = 106, W2 = 156, haeuser = D.objekte.map(o => { const eh = D.einheiten.filter(e => e.objekt === o.id), et = Math.max(1, ...eh.map(e => +e.etage + 1)); let sp = 1; for (let i = 0; i < et; i++) sp = Math.max(sp, eh.filter(e => +e.etage === i).length); return { o, eh, et, sp, w: Math.max(sp, 1) * W2 + 24 }; });
  const max = Math.max(3, ...haeuser.map(h => h.et)), H = max * EH + 134, boden = H - 26; let x = 54, s = '';
  const baum = (bx, g) => { const f = { fruehling: ['#f2a7c0', '#ffd0df'], sommer: ['#3f8f4f', '#63b06b'], herbst: ['#d9722b', '#f0a63a'] }[jz], y = boden;
    return `<path d="M${bx - 4} ${y}L${bx - 2} ${y - 60 * g}h5L${bx + 5} ${y}z" fill="#6b4a37"/>` + (f ? `<circle cx="${bx}" cy="${y - 84 * g}" r="${32 * g}" fill="${f[0]}"/><circle cx="${bx - 9}" cy="${y - 95 * g}" r="${20 * g}" fill="${f[1]}"/>` : `<path d="M${bx} ${y - 50 * g}l-20 -34M${bx} ${y - 58 * g}l18 -36M${bx} ${y - 60 * g}v-40M${bx - 11} ${y - 69 * g}l-14 -6M${bx + 10} ${y - 78 * g}l13 -5" stroke="#6b4a37" stroke-width="4" stroke-linecap="round"/><path d="M${bx - 21} ${y - 50 * g - 36}l8 13M${bx + 19} ${y - 58 * g - 38}l-7 14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`); };
  s += baum(26, 1);
  for (const h of haeuser) {
    const { o, eh, w, et } = h, y0 = boden - et * EH, f = /^#[0-9a-f]{6}$/i.test(o.farbe || '') ? o.farbe : '#efb65a';
    if (o.dach === 'flach') s += `<rect x="${x - 6}" y="${y0 - 14}" width="${w + 12}" height="14" fill="#59607a"/>` + (schnee ? `<path d="M${x - 8} ${y0 - 14}q${w / 4} -13 ${w / 2} -7t${w / 2 + 16} 7z" fill="#fff"/>` : '');
    else { const i = o.dach === 'walm' ? 52 : 26, p = `M${x - 12} ${y0}L${x + i} ${y0 - 58}H${x + w - i}L${x + w + 12} ${y0}z`;
      s += `<rect x="${x + w * .7}" y="${y0 - 80}" width="22" height="42" fill="#7c3f33"/>` + (schnee || jz === 'herbst' ? `<path class="rauch" d="M${x + w * .7 + 11} ${y0 - 84}q-9 -8 0 -15t4 -12" stroke="light-dark(#fff,#8d97bd)" stroke-width="6" fill="none" stroke-linecap="round"/>` : '') + `<path d="${p}" fill="#9c4634"/><path d="M${x + w - i} ${y0 - 58}L${x + w + 12} ${y0}h-46z" fill="#7f3527"/>` + (schnee ? `<path d="M${x + i - 5} ${y0 - 60}h${w - 2 * i + 10}l12 20q-${w / 8} 11 -${w / 4} 0t-${w / 4} 2t-${w / 4 - 4} -3z" fill="#fff"/>` : ''); }
    s += `<rect x="${x}" y="${y0}" width="${w}" height="${et * EH}" fill="${f}"/><rect x="${x + w - 14}" y="${y0}" width="14" height="${et * EH}" fill="#0000001c"/><rect x="${x}" y="${y0}" width="${w}" height="7" fill="#0000001c"/>`;
    for (let i = 1; i < et; i++) s += `<rect x="${x}" y="${boden - i * EH - 2}" width="${w}" height="4" fill="#ffffff70"/>`;
    for (let i = 0; i < et; i++) { const zeile = eh.filter(e => +e.etage === i).sort((a, b) => a.pos - b.pos), bw = (w - 24) / (zeile.length || 1);
      zeile.forEach((e, j) => { const st = status(e, ym), ex = x + 12 + bw * j, m = ex + bw / 2, fy = boden - (i + 1) * EH + 13, licht = { ok: '#ffd75e', rot: '#e0301e', leer: '#4c5570', teil: '#ffae42', blau: '#bcd3ff', ja: '#46c98a', nein: '#e0301e', enth: '#9aa5c4', dunkel: '#33405f' }[st.farbe];
        s += `<g class="w${op.aktiv === e.id ? ' aktiv' : ''}" data-a="${op.aktion || 'einheit'}" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(o.name + ' ' + e.name + ': ' + st.name + ', ' + st.wert)}"><rect x="${ex}" y="${fy - 8}" width="${bw}" height="${EH - 10}" fill="${op.aktiv === e.id ? '#ffffff55' : 'transparent'}" rx="6"/>`;
        for (const wx of [m - 52, m + 14]) { s += `<rect x="${wx - 4}" y="${fy - 4}" width="46" height="53" fill="#fff"/><rect x="${wx}" y="${fy}" width="38" height="45" fill="${licht}"/><path d="M${wx + 19} ${fy}v45M${wx} ${fy + 16}h38" stroke="#fff" stroke-width="3"/>`;
          if (st.farbe === 'leer' || st.farbe === 'dunkel') s += `<path d="M${wx} ${fy + 24}h38M${wx} ${fy + 31}h38M${wx} ${fy + 38}h38" stroke="#7c86a3" stroke-width="3"/>`; else s += `<path d="M${wx} ${fy}h9q-1 18 -9 27zM${wx + 38} ${fy}h-9q1 18 9 27z" fill="#ffffff8c"/>`;
          s += `<rect x="${wx - 7}" y="${fy + 48}" width="52" height="4" fill="#00000030"/>`; if (schnee) s += `<path d="M${wx - 7} ${fy + 48}q26 -8 52 0z" fill="#fff"/>`; }
        if (st.werk) s += `<circle cx="${m}" cy="${fy + 6}" r="11" fill="#12399c" stroke="#fff" stroke-width="2"/><text x="${m}" y="${fy + 11}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${st.werk}</text>`;
        if (st.katze) s += `<path d="M${m - 45} ${fy + 45}v-13q-1 -8 5 -9v-7l4 4h5l4 -4v8q8 4 8 21z" fill="#2b2430"/><path d="M${m - 37} ${fy + 23}h1M${m - 32} ${fy + 23}h1" stroke="#ffd75e" stroke-width="2.4" stroke-linecap="round"/>`;
        s += `<rect class="kl" x="${ex + 9}" y="${fy + 55}" width="${bw - 18}" height="34" rx="4" fill="#fffdf4" stroke="#0000003a"/><text x="${m}" y="${fy + 69}" text-anchor="middle" font-size="14" font-weight="600" fill="#12182b">${esc(kurz(st.name, 17))}</text><text x="${m}" y="${fy + 84}" text-anchor="middle" font-size="13" fill="${st.farbe === 'rot' || st.farbe === 'teil' ? '#b01c0b' : '#46506b'}" font-weight="500">${esc(st.wert)}</text></g>`; }); }
    s += `<rect x="${x + 8}" y="${boden + 3}" width="${Math.min(w - 16, o.name.length * 8.2 + 20)}" height="20" rx="3" fill="#12399c" stroke="#fff"/><text x="${x + 18}" y="${boden + 18}" font-size="14" font-weight="600" fill="#fff">${esc(kurz(o.name, 34))}</text>`;
    if (op.bau) { const kn = (cx, cy, t, a, n, l) => `<g class="kn" role="button" tabindex="0" data-a="${a}" data-n="${n}" aria-label="${l}"><circle cx="${cx}" cy="${cy}" r="22" fill="#fff" stroke="#12399c" stroke-width="2.5"/><path d="M${cx - 9} ${cy}h18${t === '+' ? `M${cx} ${cy - 9}v18` : ''}" stroke="#12399c" stroke-width="3.5" stroke-linecap="round"/></g>`;
      for (let i = 0; i < et; i++) s += kn(x + w + 38, boden - i * EH - 53, '+', 'bauplus', i, 'Wohnung auf Etage ' + i + ' hinzufügen') + kn(x + w + 92, boden - i * EH - 53, '-', 'bauminus', i, 'Wohnung auf Etage ' + i + ' entfernen');
      if (et < 12) s += `<g class="kn" role="button" tabindex="0" data-a="bauetage"><rect x="${x + w / 2 - 74}" y="${y0 - 52}" width="148" height="44" rx="22" fill="#fff" stroke="#12399c" stroke-width="2.5"/><text x="${x + w / 2}" y="${y0 - 24}" text-anchor="middle" font-size="18" font-weight="600" fill="#12399c">+ Etage</text></g>`; x += 116; }
    x += w + 54; s += baum(x - 27, .78 + (x % 3) * .1);
  }
  if (schnee) for (let i = 0; i < 60; i++) s += `<circle cx="${(i * 197 + 31) % x}" cy="${(i * 83 + 17) % (H - 50)}" r="${1.6 + i % 3 * .7}" fill="#fff" opacity=".85"/>`;
  return `<svg width="${x}" height="${H}" viewBox="0 0 ${x} ${H}" font-family="Barlow,Arial,sans-serif" role="group" aria-label="Häuser im Bestand">${schnee ? `<rect y="${boden - 5}" width="${x}" height="9" rx="4" fill="#fff"/>` : ''}${s}</svg>`;
};
window.esc = esc;
})();
