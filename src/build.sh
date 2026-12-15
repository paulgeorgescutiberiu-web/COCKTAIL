#!/usr/bin/env bash
# Construiește aplicația (index.html din rădăcina repo-ului) din sursele din src/.
# Rulare: bash src/build.sh   (din rădăcina repo-ului sau din src/)
set -euo pipefail
cd "$(dirname "$0")"
python3 build.py
python3 demo/demo.py
