#!/usr/bin/env bash
# Instala EasyCronTab en el menú de aplicaciones (y como lanzador de escritorio) con su icono.
# Sin sudo: escribe solo en ~/.local/share. Funciona en Ubuntu y otros Linux con escritorio freedesktop.
# Abre la web en http://localhost:PORT (PORT de .env, 3000 por defecto); la app debe estar en marcha (PM2 o start.sh).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="$(grep -E '^PORT=' "$ROOT/.env" 2>/dev/null | head -1 | cut -d= -f2 || true)"
PORT="${PORT:-3000}"
DATA="${XDG_DATA_HOME:-$HOME/.local/share}"
ICON_DIR="$DATA/icons/hicolor/512x512/apps"
APPS_DIR="$DATA/applications"
mkdir -p "$ICON_DIR" "$APPS_DIR"
cp "$ROOT/build/icon.png" "$ICON_DIR/easycrontab.png"
cat > "$APPS_DIR/easycrontab.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=EasyCronTab
GenericName=Gestor de crontab
Comment=Crea y edita tareas programadas sin comandos
Exec=xdg-open http://localhost:$PORT
Icon=easycrontab
Terminal=false
Categories=System;
StartupWMClass=EasyCronTab
DESKTOP
chmod +x "$APPS_DIR/easycrontab.desktop"
command -v update-desktop-database >/dev/null && update-desktop-database "$APPS_DIR" || true
command -v gtk-update-icon-cache >/dev/null && gtk-update-icon-cache -q -t "$DATA/icons/hicolor" || true
echo "Listo: busca «EasyCronTab» en el menú de aplicaciones."
echo "Para tenerlo también en el escritorio:  cp \"$APPS_DIR/easycrontab.desktop\" \"\$(xdg-user-dir DESKTOP)/\""
echo "(en GNOME/Ubuntu: clic derecho sobre él → «Permitir lanzar»)"
