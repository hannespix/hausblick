# Hausblick

Hausverwaltung im Browser, mit erfundenem Musterbestand zum Ausprobieren. Eingaben bleiben nur, bis die Seite neu geladen wird, E-Mails werden nur simuliert.

Seite: https://hannespix.github.io/hausblick/

## Assistent mit beliebiger KI

Unter „Assistent“ wählbar: Ollama, LM Studio, OpenRouter (Anmeldung per OAuth) oder jede Schnittstelle nach dem Muster von OpenAI. Schlüssel bleiben nur im Arbeitsspeicher der Seite.

## Andere KI-Programme per MCP anschließen

Braucht [Node.js](https://nodejs.org/) ab Version 18.17.

    npx -y https://github.com/hannespix/hausblick/archive/refs/heads/main.tar.gz

Der Befehl öffnet Hausblick vom eigenen Rechner (`http://127.0.0.1:8377/`) und startet dort die MCP-Brücke. Im KI-Programm `http://127.0.0.1:8377/mcp` als MCP-Server (Streamable HTTP) eintragen. Die Anmeldung läuft über OAuth 2.1 mit PKCE, bestätigt wird in Hausblick, getrennt nach Lesen und Anlegen.

- Hausblick muss im Browser geöffnet bleiben, dort liegen die Daten. Die Brücke speichert nur Freigaben in `~/.hausblick/mcp.json`.
- `--port 8378` wechselt den Port, `--still` öffnet keinen Browser.
- `--oeffentlich https://…` nennt die öffentliche https-Adresse eines Tunnels, falls ein Dienst im Internet zugreifen soll. Damit ist der MCP-Zugang von außen erreichbar, geschützt durch die Anmeldung.

## Entwicklung

Kein Build-Schritt, die Reihenfolge der Skripte steht in `index.html`. Rechenkern: `core.js` und `mehr.js`. KI-Anbindung: `ki.js`. Brücke: `mcp/bruecke.mjs`. Fremde Bibliotheken mit Lizenzen: `vendor/`.

    npm test
