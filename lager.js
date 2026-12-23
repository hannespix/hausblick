{
// Läuft Hausblick auf dem eigenen Rechner, speichert dessen kleines Programm den Bestand als Datei.
const ruf = async (w, b, o) => { let r; try { r = await fetch('/lager/' + w, { method: 'POST', ...(o || { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) }) }); } catch { throw { code: 'unavailable' }; } if (!r.ok) throw { code: r.status === 507 ? 'quota_exceeded' : 'fehler' }; return r.json(); };
let docs = null, nr = 0, offen = 0; const hoerer = new Set(), kanal = window.BroadcastChannel ? new BroadcastChannel('hausblick-lager') : null;
const lade = async () => { const j = await ruf('alles', { nr }); if (!j.gleich && !offen) { docs = new Map(Object.entries(j.docs)); nr = j.nr; hoerer.forEach(h => h.sag()); } }, erst = (() => { let p; return () => p ||= lade().catch(e => { p = null; throw e; }); })();
const lokal = (p, d) => { d ? docs.set(p, d) : docs.delete(p); hoerer.forEach(h => { if (h.p === p || (h.c && p.startsWith(h.c))) h.sag(); }); };
const schreibe = async (p, d) => { await erst(); const alt = docs.get(p); offen++; lokal(p, d); try { nr = (await ruf('setze', { p, d })).nr; kanal?.postMessage([p, d]); } catch (e) { if (docs.get(p) === d || (!d && !docs.has(p))) lokal(p, alt); throw e; } finally { offen--; } };
const bild = (p, d) => ({ id: p.split('/').pop(), exists: !!d, data: () => d && structuredClone(d), metadata: { fromCache: false } }), horche = (x, mach, sag, fehler) => { let t; const h = { ...x, sag() { clearTimeout(t); t = setTimeout(() => sag(mach()), 15); } }; hoerer.add(h); const los = () => erst().then(h.sag, e => { fehler?.(e); setTimeout(los, 3000); }); los(); return () => hoerer.delete(h); };
if (kanal) kanal.onmessage = e => { if (docs) lokal(...e.data); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && docs && !offen) lade().catch(() => {}); });
window.HBLager = { db: { doc: p => ({ get: async () => { await erst(); return bild(p, docs.get(p)); }, set: d => schreibe(p, d), delete: () => schreibe(p, null), onSnapshot: (f, x) => horche({ p }, () => bild(p, docs.get(p)), f, x) }), collection: c => ({ onSnapshot: (f, x) => horche({ c: c + '/' }, () => { const l = []; for (const [p, d] of docs) if (p.startsWith(c + '/')) l.push(bild(p, d)); return { docs: l, size: l.length, metadata: { fromCache: false } }; }, f, x) }) },
  assets: { upload: async (b, o) => { const { id } = await ruf('datei', null, { headers: { 'Content-Type': o?.type || b.type }, body: b }); return { id, url: '/_blob/' + id }; } } };
}
