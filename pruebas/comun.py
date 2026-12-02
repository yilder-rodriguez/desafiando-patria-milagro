"""Configuración compartida de las pruebas.
   PATRIA_URL  = dirección del juego (por defecto http://localhost:8000)
   CHROME      = ruta de Chrome (opcional; si no, usa el Chromium de Playwright)"""
import os
BASE = os.environ.get("PATRIA_URL", "http://localhost:8000").rstrip("/")
WS = BASE.replace("http", "ws", 1)
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox",
        "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"]


async def lanzar(p):
    ruta = os.environ.get("CHROME")
    return await p.chromium.launch(args=ARGS, **({"executable_path": ruta} if ruta else {}))
