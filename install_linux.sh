#!/usr/bin/env bash
set -e
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
DESKTOP_FILE="$HOME/.local/share/applications/revophotocleaner-web-pro.desktop"
mkdir -p "$HOME/.local/share/applications"
cat > "$DESKTOP_FILE" <<EOD
[Desktop Entry]
Type=Application
Name=RevoPhotoCleaner Web Pro
Comment=Editor local premium para limpiar imágenes
Exec=xdg-open $APP_DIR/index.html
Icon=$APP_DIR/assets/app-icon.svg
Terminal=false
Categories=Graphics;Photography;
EOD
chmod +x "$DESKTOP_FILE"
echo "Instalado acceso de aplicación: $DESKTOP_FILE"
