# Hausblick

Vorführfassung einer Hausverwaltung mit erfundenem Musterbestand. Eingaben bleiben nur, bis die Seite neu geladen wird, E-Mails werden nur simuliert.

Seite: https://hannespix.github.io/hausblick/

Kein Build-Schritt, die Reihenfolge der Skripte steht in `index.html`. Der Rechenkern liegt in `core.js` und `mehr.js`, die Musterdaten in `demo.js`, fremde Bibliotheken mit Lizenzen in `vendor/`.

Tests:

    node --test test/*.test.js
