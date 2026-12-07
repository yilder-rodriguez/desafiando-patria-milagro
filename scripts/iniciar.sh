#!/usr/bin/env bash
# =====================================================================
#  DESAFIANDO A LA PATRIA MILAGRO — iniciar.sh
#  Prepara todo y prende el servidor en tu PC:
#      bash scripts/iniciar.sh
# =====================================================================
set -euo pipefail
cd "$(dirname "$0")/.."
PUERTO="${PUERTO:-8000}"

if [ ! -d venv ]; then
  echo "→ Creando entorno de Python..."
  python3 -m venv venv
fi
# shellcheck disable=SC1091
source venv/bin/activate
echo "→ Instalando dependencias..."
pip install -q -r requirements.txt

if [ ! -f juego/audio/cumbia.mp3 ] && [ ! -f juego/audio/cumbia.wav ]; then
  echo "→ Generando sonidos (necesita numpy y ffmpeg)..."
  pip install -q numpy
  python scripts/generar_sonidos.py
fi

IP=$(python3 -c 'import socket; s=socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("10.255.255.255",1)); print(s.getsockname()[0])' 2>/dev/null || echo "TU-IP")
echo ""
echo "  🇨🇴 DESAFIANDO A LA PATRIA MILAGRO"
echo "  ✓ Juego en este PC:     http://localhost:${PUERTO}"
echo "  ✓ Celulares (misma WiFi): http://${IP}:${PUERTO}  (escanean el QR)"
echo "  (Ctrl + C para apagar)"
echo ""
( sleep 1.5 && (xdg-open "http://localhost:${PUERTO}" >/dev/null 2>&1 || true) ) &
exec uvicorn servidor.main:app --host 0.0.0.0 --port "${PUERTO}"
