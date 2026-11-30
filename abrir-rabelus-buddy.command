#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
docker compose up -d --wait
node scripts/docker/inventory.mjs --once
node scripts/bd.mjs serve --cmd 'node scripts/docker/inventory.mjs' --name inventario-mac
url="$(docker compose exec -T buddy-fenix node scripts/docker/ticket.mjs)"
open "$url"
