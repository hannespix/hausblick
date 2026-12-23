# Hausblick

Hausverwaltung im Browser. Zum Ausprobieren mit erfundenem Musterbestand: https://hannespix.github.io/hausblick/ (dort wird nichts gespeichert, E-Mails werden nur simuliert).

## Auf dem eigenen Rechner betreiben

Der Bestand wird dort dauerhaft gespeichert, in `~/Hausblick/daten`.

Windows (Windows-Taste und R, einfügen, Eingabetaste):

    cmd /k "cd /d %USERPROFILE% && curl -fsSL https://hannespix.github.io/hausblick/start.cmd -o hausblick.cmd && hausblick.cmd"

Mac und Linux (im Terminal):

    curl -fsSL https://hannespix.github.io/hausblick/start.sh | sh

Ist Node.js ab Version 20 schon da, geht in der Windows-Eingabeaufforderung, auf dem Mac und unter Linux auch dieselbe Zeile:

    curl -fsSL https://hannespix.github.io/hausblick/hausblick.mjs -o hausblick.mjs && node hausblick.mjs

Der Start richtet `~/Hausblick` ein, lädt bei Bedarf Node.js von nodejs.org (mit Prüfsumme) und öffnet `http://127.0.0.1:8377/`. Danach genügt ein Doppelklick auf „Hausblick starten“ in diesem Ordner. Die Zeile noch einmal auszuführen aktualisiert das Programm, die Daten bleiben unberührt. Alternativ: [ZIP](https://hannespix.github.io/hausblick/download/Hausblick.zip) mit Anleitung.

Gedacht für einen Rechner und eine Person. Der Server ist nur auf diesem Rechner erreichbar, die Daten sind nicht verschlüsselt. Ohne Gewähr.

## KI

Unter „Assistent“ wählbar: Ollama, LM Studio, OpenRouter (Anmeldung per OAuth) oder jede Schnittstelle nach dem Muster von OpenAI. Schlüssel bleiben nur im Arbeitsspeicher der Seite.

Andere KI-Programme greifen per MCP zu: Hausblick auf dem eigenen Rechner starten und `http://127.0.0.1:8377/mcp` als MCP-Server (Streamable HTTP) eintragen. Die Anmeldung läuft über OAuth 2.1 mit PKCE und wird in Hausblick bestätigt, getrennt nach Lesen und Anlegen. Hausblick muss dabei im Browser geöffnet sein.

Schalter für `mcp/bruecke.mjs`: `--port 8378`, `--daten <Ordner>`, `--still` (kein Browser), `--oeffentlich https://…` (öffentliche Adresse eines Tunnels, nur für den MCP-Zugang).

## Entwicklung

Kein Build-Schritt für die Seite, die Reihenfolge der Skripte steht in `index.html`. Rechenkern: `core.js` und `mehr.js`. Speicher auf dem eigenen Rechner: `lager.js` und `mcp/lager.mjs`. `dateien.json` und `download/Hausblick.zip` müssen nach jeder Änderung neu erzeugt werden. Fremde Bibliotheken und Schriften mit Lizenzen: `vendor/`, `schriften/`.

    npm test
