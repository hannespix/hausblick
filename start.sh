#!/bin/sh
# Hausblick: richtet sich beim ersten Mal ein und startet danach.
los() {
  set -e
  ziel="$HOME/Hausblick"; netz="https://hannespix.github.io/hausblick/"; PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"; node=node
  if ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
    node="$ziel/node/node"
    if [ ! -x "$node" ]; then
      case "$(uname -s)-$(uname -m)" in
        Darwin-arm64) art=darwin-arm64 summe=61736b6519adcc3142aba5a7cffe0763cd750f96b58a27ea4c95f109d9fe6515 ;;
        Darwin-x86_64) art=darwin-x64 summe=e03baed9ebdf74d98987bff133984d3546458ace517fe6669c6e995ff0c61a32 ;;
        Linux-aarch64) art=linux-arm64 summe=445cbe20f8dd106dabd470c81bcb0f7758684dac81dc2b68dffcb8af6de927b5 ;;
        Linux-x86_64) art=linux-x64 summe=1866b4e5a0116e006cdffd40c32980429760613406df18fa5e8900efd0a662cd ;;
        *) echo "Bitte zuerst Node.js installieren: https://nodejs.org/"; exit 1 ;;
      esac
      echo "Node.js wird einmalig geladen, das dauert einen Moment ..."
      mkdir -p "$ziel/node"; paket="$ziel/node/paket.tar.gz"
      curl -f# -L "https://nodejs.org/dist/v26.15.1/node-v26.15.1-$art.tar.gz" -o "$paket"
      if command -v sha256sum >/dev/null; then ist=$(sha256sum "$paket"); else ist=$(shasum -a 256 "$paket"); fi
      if [ "${ist%% *}" != "$summe" ]; then rm -f "$paket"; echo "Der Download von Node.js ist beschaedigt. Bitte noch einmal starten."; exit 1; fi
      tar -xzf "$paket" -C "$ziel/node" --strip-components=2 "node-v26.15.1-$art/bin/node"; rm -f "$paket"
    fi
  fi
  case "$0" in
    *"Hausblick starten"*) hier=$(cd "$(dirname "$0")" && pwd); if [ -f "$hier/programm/mcp/bruecke.mjs" ]; then exec "$node" --disable-warning=ExperimentalWarning "$hier/programm/mcp/bruecke.mjs"; fi ;;
  esac
  mkdir -p "$ziel"; curl -fsSL "${HAUSBLICK_QUELLE:-$netz}hausblick.mjs" -o "$ziel/einrichten.mjs"
  exec "$node" "$ziel/einrichten.mjs"
}
los
