# Hausblick

Hausverwaltung im Browser. Zum Ausprobieren mit erfundenem Musterbestand: https://hannespix.github.io/hausblick/ (dort wird nichts gespeichert, E-Mails werden nur simuliert).

## Was drin ist

- **Mieten:** Mietkonten, Mahnlauf, Ratenplan, Mietminderung, Kautionsbuch mit Zinsen, Schlüssel, Übergabeprotokoll mit Fotos und Unterschrift, Mieterhöhung nach Index, Staffel, Vergleichsmiete, Mietspiegel und Modernisierung.
- **Abrechnung:** Betriebskosten mit Prüfliste, eigene Verteilschlüssel, abweichendes Wirtschaftsjahr, Zwischenablesung, CO₂-Aufteilung, § 35a, Messdienst-Ergebnisse von Hand.
- **Eigentümergemeinschaft:** Wirtschaftsplan, Jahresabrechnung, Rücklage, Vermögensbericht, Versammlung, Umlaufbeschluss, Beschluss-Sammlung, Belegprüfung durch den Beirat.
- **Geld:** Bankabgleich (CAMT, CSV), Lastschriften und Überweisungen als SEPA-Datei, mehrere Bankkonten, SKR03/04, DATEV-Buchungsstapel, Verwalterhonorar mit XRechnung, Darlehen, Abschreibung, Anlage V.
- **Technik:** Zähler mit Eichfristen, Wartungen, Schäden mit Angebotsvergleich und Terminabstimmung, Maßnahmen, Zeiterfassung.
- **Schreiben:** Briefvorlagen, eigene Vorlagen mit Platzhaltern, Serienbriefe, E-Mail, Dokumentenablage.
- **Portal** auf dem eigenen Server für Mietparteien und Eigentümer: Konto, Dokumente, Schadensmeldung mit Foto, Zählerstände, Abstimmungen, Belegeinsicht.

Kein Ersatz für Rechts- oder Steuerberatung.

## Auf dem NAS oder Server, mit Login für Handy und Team

    mkdir -p hausblick && cd hausblick && curl -fsSL https://hannespix.github.io/hausblick/docker-compose.yml -o docker-compose.yml && docker compose up -d

Synology und QNAP können die Datei [docker-compose.yml](https://hannespix.github.io/hausblick/docker-compose.yml) auch über ihre Oberfläche einlesen. Danach `http://Adresse-des-NAS:8377` öffnen und innerhalb von 30 Minuten den ersten Zugang anlegen. Alle Daten liegen im Ordner `Hausblick` neben der Datei. Ein Neustart des Containers holt die neueste Fassung.

Von unterwegs per VPN (WireGuard, Tailscale), nicht über eine Portfreigabe. Für https einen Reverse-Proxy davor setzen, der den Host-Kopf unverändert weitergibt.

Personen bekommen eine Rolle: Leitung, Mitarbeit oder nur ansehen. Der Server setzt das durch, nicht nur die Oberfläche. Jede Person kann ihre Anmeldung mit einem Code aus einer Authenticator-App absichern.

### Portal

In der docker-compose.yml bei `HAUSBLICK_PORTAL` und beim Anschluss `8380` das `#` entfernen und neu starten. Dann per Reverse-Proxy eine https-Adresse auf diesen Anschluss legen und sie unter „Verwaltung“ eintragen. Ins Internet gehört nur dieser Anschluss, nie 8377. Das Portal kennt keine Kennwörter, jede Person bekommt einen persönlichen Link, der sich sperren und erneuern lässt.

## Auf dem eigenen Rechner betreiben

Der Bestand wird dort dauerhaft gespeichert, in `~/Hausblick/daten`.

Windows (Windows-Taste und R, einfügen, Eingabetaste):

    cmd /k "cd /d %USERPROFILE% && curl -fsSL https://hannespix.github.io/hausblick/start.cmd -o hausblick.cmd && hausblick.cmd"

Mac und Linux (im Terminal):

    curl -fsSL https://hannespix.github.io/hausblick/start.sh | sh

Ist Node.js ab Version 22.13 schon da, geht in der Windows-Eingabeaufforderung, auf dem Mac und unter Linux auch dieselbe Zeile:

    curl -fsSL https://hannespix.github.io/hausblick/hausblick.mjs -o hausblick.mjs && node hausblick.mjs

Der Start richtet `~/Hausblick` ein, lädt bei Bedarf Node.js von nodejs.org (mit Prüfsumme) und öffnet `http://127.0.0.1:8377/`. Danach genügt ein Doppelklick auf „Hausblick starten“ in diesem Ordner. Die Zeile noch einmal auszuführen aktualisiert das Programm, die Daten bleiben unberührt. Alternativ: [ZIP](https://hannespix.github.io/hausblick/download/Hausblick.zip) mit Anleitung.

Diese Fassung ist für einen Rechner und eine Person gedacht. Der Server ist nur auf diesem Rechner erreichbar, die Daten sind nicht verschlüsselt. Ohne Gewähr.

## Daten übernehmen

Unter „Verwaltung“ liest Hausblick Firebird-Datenbanken (2.5 bis 5, etwa von WinCASA), Excel und CSV direkt im Browser. Tabellen und Spalten werden erkannt und lassen sich vor dem Übernehmen ändern. Datensicherungen mit Kennwort werden nicht geöffnet.

## E-Mail

Auf dem eigenen Rechner und dem NAS verbindet sich Hausblick unter „Post“ per IMAP und SMTP mit dem eigenen Postfach, immer verschlüsselt. Das Kennwort geht nicht an den Browser zurück, steht aber unverschlüsselt in `postfach.json` im Datenordner. Microsoft-Postfächer erlauben diese Anmeldung nicht mehr.

## KI

Unter „Assistent“ wählbar: Ollama, LM Studio, OpenRouter (Anmeldung per OAuth) oder jede Schnittstelle nach dem Muster von OpenAI. Schlüssel bleiben nur im Arbeitsspeicher der Seite.

Andere KI-Programme greifen per MCP zu: Hausblick auf dem eigenen Rechner starten und `http://127.0.0.1:8377/mcp` als MCP-Server (Streamable HTTP) eintragen. Die Anmeldung läuft über OAuth 2.1 mit PKCE und wird in Hausblick bestätigt, getrennt nach Lesen und Anlegen. Hausblick muss dabei im Browser geöffnet sein.

Schalter für `mcp/bruecke.mjs`: `--port 8378`, `--daten <Ordner>`, `--netz` (im Netz erreichbar, mit Login), `--portal 8380` (Portal einschalten), `--still` (kein Browser), `--oeffentlich https://…` (öffentliche Adresse eines Tunnels, nur für den MCP-Zugang).

## Entwicklung

Kein Build-Schritt für die Seite, die Reihenfolge der Skripte steht in `index.html`. Rechenkern: `core.js`, `mehr.js`, `pruefen.js`, `buch.js` und `portalkern.js`. Speicher (SQLite, in Node.js enthalten): `lager.js` und `mcp/lager.mjs`. Anmeldung: `mcp/konten.mjs`. Portal: `mcp/portal.mjs` und `portal/`. Postfach: `mcp/post.mjs`. Datenübernahme: `firebird.js`, `tabellen.js`. Prüfungen: `pruefen.js`. `dateien.json` und `download/Hausblick.zip` müssen nach jeder Änderung neu erzeugt werden. Fremde Bibliotheken und Schriften mit Lizenzen: `vendor/`, `schriften/`.

    npm test
