#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
xdg-open "index.html" >/dev/null 2>&1 || sensible-browser "index.html" >/dev/null 2>&1 || echo "Abre index.html manualmente."
