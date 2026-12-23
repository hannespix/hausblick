// Hausblick einrichten oder aktualisieren, dann starten. Läuft mit Node.js ab Version 20 auf jedem System.
// Ändert nur ~/Hausblick/programm und die Startdatei, nie ~/Hausblick/daten.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process';
const NETZ = process.env.HAUSBLICK_QUELLE || 'https://hannespix.github.io/hausblick/', ziel = path.join(os.homedir(), 'Hausblick'), prog = path.join(ziel, 'programm'), neu = prog + '.neu', alt = prog + '.alt', start = path.join(prog, 'mcp', 'bruecke.mjs');
const hole = async p => { const r = await fetch(new URL(p, NETZ), { signal: AbortSignal.timeout(60000), cache: 'no-store' }); if (!r.ok) throw new Error(p + ': ' + r.status); return Buffer.from(await r.arrayBuffer()); }, weg = d => fs.rmSync(d, { recursive: true, force: true });
const laeuft = await fetch('http://127.0.0.1:8377/lager/da', { signal: AbortSignal.timeout(1500) }).then(r => r.json()).then(j => j.hausblick, () => false);
if (laeuft) console.log('\nHausblick läuft schon. Zum Aktualisieren bitte zuerst das andere Hausblick-Fenster schließen.');
else try {
  console.log('\nHausblick wird geladen ...'); const { dateien } = JSON.parse(await hole('dateien.json')), l = Object.entries(dateien); if (!l.length || l.some(([p]) => !/^([\w-]+\/)*[\w-]+(\.[\w-]+)+$/.test(p))) throw new Error('Dateiliste unbrauchbar');
  weg(neu); await Promise.all(Array.from({ length: 6 }, async () => { while (l.length) { const [p, summe] = l.shift(), b = await hole(p); if (crypto.createHash('sha256').update(b).digest('hex') !== summe) throw new Error(p + ' ist unvollständig. Vielleicht wird gerade eine neue Fassung bereitgestellt, bitte in ein paar Minuten noch einmal'); const f = path.join(neu, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); } }));
  weg(alt); if (fs.existsSync(prog)) fs.renameSync(prog, alt); try { fs.renameSync(neu, prog); } catch (e) { if (fs.existsSync(alt)) fs.renameSync(alt, prog); throw e; } weg(alt);
  const win = process.platform === 'win32', f = path.join(ziel, 'Hausblick starten' + (win ? '.cmd' : process.platform === 'darwin' ? '.command' : '.sh')); fs.copyFileSync(path.join(prog, 'start', win ? 'start.cmd' : 'start.sh'), f); if (!win) fs.chmodSync(f, 0o755);
  console.log('Fertig. Ab jetzt genügt ein Doppelklick auf „Hausblick starten“ in ' + ziel);
} catch (e) { weg(neu); if (!fs.existsSync(start)) { console.error('Das Laden hat nicht geklappt: ' + e.message); process.exit(1); } console.log('Keine neue Fassung geladen (' + e.message + '). Die vorhandene startet.'); }
if (!fs.existsSync(start)) process.exit(1); spawn(process.execPath, [start, ...process.argv.slice(2)], { stdio: 'inherit' }).on('exit', c => process.exit(c ?? 0)); process.on('SIGINT', () => {});
