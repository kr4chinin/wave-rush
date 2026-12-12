#!/bin/bash
set -eu
cd "$(dirname "$0")"
for node_path in "$(command -v node || true)" /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.nvm/versions/node/v*/bin/node; do
  if [ -x "$node_path" ] && "$node_path" -e 'process.exit(Number(process.versions.node.split(".")[0])>=24 ? 0 : 1)'; then
    export HOST=0.0.0.0
    exec "$node_path" ./server.mjs
  fi
done
printf '%s\n' 'Install Node.js 24 or later to host shared scores. You can also play index.html offline.'
exit 1
