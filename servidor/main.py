"""
==============================================================================
  DESAFIANDO A LA PATRIA MILAGRO — servidor/main.py
  Servidor en FastAPI:
    • sirve el juego (carpeta /juego)
    • salas por WebSocket: una "pantalla" (PC/TV) + hasta 4 "controles" (celulares)
    • reenvía los botones del celular a la pantalla y la vibración de vuelta

  Correr en local:
      pip install -r requirements.txt
      uvicorn servidor.main:app --host 0.0.0.0 --port 8000
==============================================================================
"""
import asyncio
import json
import random
import socket
from pathlib import Path

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles

VERSION = "4.2 · escondites, rescates, logros y TransMilenio"

RAIZ = Path(__file__).resolve().parent.parent
JUEGO = RAIZ / "juego"
MAX_JUGADORES = 4
COLORES = ["#ffd23f", "#2f80ed", "#e23b4e", "#2fbf6b"]   # amarillo, azul, rojo, verde (¡como la bandera!)

app = FastAPI(title="Desafiando a la Patria Milagro")


@app.middleware("http")
async def sin_cache_vieja(request: Request, call_next):
    """El navegador SIEMPRE pregunta si hay versión nueva del código (así al
    publicar en Render nadie se queda con el juego viejo guardado). El audio sí
    se guarda un día porque pesa más y casi no cambia."""
    resp = await call_next(request)
    ruta = request.url.path
    if ruta.startswith("/audio/"):
        resp.headers["Cache-Control"] = "public, max-age=86400"
    elif not ruta.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-cache"
    return resp


# ----------------------------------------------------------------------------
#  Salas
# ----------------------------------------------------------------------------
class Sala:
    def __init__(self, codigo: str, pantalla: WebSocket):
        self.codigo = codigo
        self.pantalla = pantalla
        self.controles: dict[int, WebSocket] = {}
        self.nombres: dict[int, str] = {}

    def puesto_libre(self) -> int | None:
        for i in range(MAX_JUGADORES):
            if i not in self.controles:
                return i
        return None


salas: dict[str, Sala] = {}


def nuevo_codigo() -> str:
    letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"        # sin O/0/I/1 para que no se confundan
    while True:
        c = "".join(random.choice(letras) for _ in range(4))
        if c not in salas:
            return c


async def enviar(ws: WebSocket, datos: dict):
    try:
        await ws.send_text(json.dumps(datos))
    except Exception:
        pass


# ----------------------------------------------------------------------------
#  Info para el QR: en local, el celular necesita la IP de la red, no "localhost"
# ----------------------------------------------------------------------------
def ip_local() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


@app.get("/api/info")
def info(request: Request):
    host = request.headers.get("host", "")
    base = str(request.base_url).rstrip("/")
    if host.startswith(("localhost", "127.0.0.1", "0.0.0.0")):
        puerto = host.split(":")[1] if ":" in host else "80"
        base = f"http://{ip_local()}:{puerto}"
    return {"base": base, "salas": len(salas)}


@app.get("/api/salud")
def salud():
    return {"ok": True, "version": VERSION}


# ----------------------------------------------------------------------------
#  WebSocket de la PANTALLA (el PC donde se ve el juego)
# ----------------------------------------------------------------------------
@app.websocket("/ws/pantalla")
async def ws_pantalla(ws: WebSocket):
    await ws.accept()
    codigo = nuevo_codigo()
    sala = Sala(codigo, ws)
    salas[codigo] = sala
    await enviar(ws, {"tipo": "sala", "codigo": codigo})
    try:
        while True:
            datos = json.loads(await ws.receive_text())
            # la pantalla le habla a un control (vibrar, puntaje) o a todos
            destino = datos.get("para")
            if destino is None:
                for c in list(sala.controles.values()):
                    await enviar(c, datos)
            elif destino in sala.controles:
                await enviar(sala.controles[destino], datos)
    except (WebSocketDisconnect, RuntimeError, json.JSONDecodeError):
        pass
    finally:
        salas.pop(codigo, None)
        for c in list(sala.controles.values()):
            await enviar(c, {"tipo": "fin", "motivo": "La pantalla se cerró"})
            try:
                await c.close()
            except Exception:
                pass


# ----------------------------------------------------------------------------
#  WebSocket del CONTROL (el celular)
# ----------------------------------------------------------------------------
@app.websocket("/ws/control/{codigo}")
async def ws_control(ws: WebSocket, codigo: str, nombre: str = "Jugador"):
    await ws.accept()
    sala = salas.get(codigo.upper())
    if not sala:
        await enviar(ws, {"tipo": "error", "mensaje": "Esa sala no existe. Revisa el código."})
        await ws.close()
        return
    puesto = sala.puesto_libre()
    if puesto is None:
        await enviar(ws, {"tipo": "error", "mensaje": "La sala está llena (máximo 4 jugadores)."})
        await ws.close()
        return

    nombre = "".join(ch for ch in nombre if ch.isprintable())[:14] or f"Jugador {puesto + 1}"
    sala.controles[puesto] = ws
    sala.nombres[puesto] = nombre
    await enviar(ws, {"tipo": "bienvenido", "jugador": puesto, "color": COLORES[puesto], "nombre": nombre})
    await enviar(sala.pantalla, {"tipo": "entra", "jugador": puesto, "nombre": nombre, "color": COLORES[puesto]})
    try:
        while True:
            texto = await ws.receive_text()
            if len(texto) > 300:          # nada de mensajes gigantes
                continue
            datos = json.loads(texto)
            datos["jugador"] = puesto
            await enviar(sala.pantalla, datos)
    except (WebSocketDisconnect, RuntimeError, json.JSONDecodeError):
        pass
    finally:
        if sala.controles.get(puesto) is ws:
            sala.controles.pop(puesto, None)
            sala.nombres.pop(puesto, None)
            await enviar(sala.pantalla, {"tipo": "sale", "jugador": puesto})


# Render "duerme" los servicios gratis: este ping ayuda a mantener viva la conexión
@app.on_event("startup")
async def latido():
    async def ciclo():
        while True:
            await asyncio.sleep(25)
            for sala in list(salas.values()):
                await enviar(sala.pantalla, {"tipo": "ping"})
                for c in list(sala.controles.values()):
                    await enviar(c, {"tipo": "ping"})
    asyncio.create_task(ciclo())


# el juego se sirve al final para no tapar las rutas /api y /ws
app.mount("/", StaticFiles(directory=JUEGO, html=True), name="juego")
