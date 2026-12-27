#!/bin/bash
# Dê dois cliques para abrir o app no navegador. Feche esta janela para desligar.
cd "$(dirname "$0")" || exit 1
(sleep 1; open "http://localhost:8027/") &
exec python3 -m http.server 8027 --bind 127.0.0.1
