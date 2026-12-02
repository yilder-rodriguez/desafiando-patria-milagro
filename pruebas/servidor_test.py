"""Caja negra del servidor: WebSockets con mensajes buenos y malos."""
import asyncio, json
import websockets
from comun import WS
U = WS
fallas = []
def chequea(cond, msg):
    print(("✔ " if cond else "✘ ") + msg)
    if not cond: fallas.append(msg)

async def recibir(ws, t=1.5):
    try: return json.loads(await asyncio.wait_for(ws.recv(), t))
    except Exception: return None

async def drenar(ws, t=0.6):
    out = []
    while True:
        m = await recibir(ws, t)
        if m is None: return out
        out.append(m)

async def main():
    p = await websockets.connect(U + "/ws/pantalla")
    sala = await recibir(p); chequea(sala and sala["tipo"] == "sala" and len(sala["codigo"]) == 4, "la pantalla recibe código de 4 letras")
    cod = sala["codigo"]
    # sala inexistente
    c = await websockets.connect(U + "/ws/control/ZZZZ")
    m = await recibir(c); chequea(m and m["tipo"] == "error", "código malo da error")
    # 4 jugadores + 1 que sobra
    cs = []
    for i in range(4):
        c = await websockets.connect(U + f"/ws/control/{cod.lower()}?nombre=Bot{i}")
        m = await recibir(c); chequea(m and m["tipo"] == "bienvenido" and m["jugador"] == i, f"jugador {i} entra (código en minúscula)")
        cs.append(c)
    ent = await drenar(p); chequea(sum(1 for x in ent if x["tipo"] == "entra") == 4, "la pantalla ve entrar a 4")
    c5 = await websockets.connect(U + f"/ws/control/{cod}")
    m = await recibir(c5); chequea(m and m["tipo"] == "error" and "llena" in m["mensaje"], "el 5° no cabe")
    # nombre con caracteres raros y larguísimo
    await cs[3].close(); await drenar(p)
    c = await websockets.connect(U + f"/ws/control/{cod}?nombre=" + "%3Cscript%3E%0A" + "x" * 50)
    m = await recibir(c); chequea(m and len(m["nombre"]) <= 14 and "\n" not in m["nombre"], f"nombre recortado y limpio: {m and m['nombre']!r}")
    cs[3] = c; await drenar(p)
    # mensajes malos: no deben tumbar la conexión
    for malo in ["no es json", "[1,2,3]", "5", "null", '"texto"', "{" * 200, json.dumps({"tipo": "input", "lx": "NaN"})]:
        await cs[0].send(malo)
    await cs[0].send(json.dumps({"tipo": "input", "lx": 0.5, "btn": 1}))
    rec = await drenar(p)
    chequea(any(x.get("tipo") == "input" and x.get("lx") == 0.5 for x in rec), "tras basura, el celular sigue conectado y manda input")
    # suplantación: un celular no debe poder fingir 'entra' / 'sale' / 'sala'
    await cs[1].send(json.dumps({"tipo": "entra", "jugador": 3, "nombre": "Falso", "color": "#000"}))
    await cs[1].send(json.dumps({"tipo": "sala", "codigo": "HACK"}))
    rec = await drenar(p)
    chequea(not any(x.get("tipo") in ("entra", "sala", "sale") for x in rec), "el servidor no deja pasar 'entra'/'sala' falsos")
    # mensaje gigante se ignora
    await cs[2].send(json.dumps({"tipo": "input", "relleno": "x" * 1000}))
    rec = await drenar(p); chequea(not rec, "mensaje gigante ignorado")
    # pantalla manda basura: no debe cerrar la sala
    for malo in ["[]", "7", "nada", json.dumps({"para": "x"})]:
        await p.send(malo)
    await p.send(json.dumps({"tipo": "vibrar", "para": 0, "ms": 50}))
    m = None
    for x in await drenar(cs[0]):
        if x.get("tipo") == "vibrar": m = x
    chequea(m is not None, "tras basura de la pantalla, la sala sigue viva y vibra al celular 0")
    # cerrar pantalla: los celulares se enteran
    await p.close()
    rec = await drenar(cs[0], 1.5)
    chequea(any(x.get("tipo") == "fin" for x in rec), "al cerrar la pantalla los celulares reciben 'fin'")
    print("FALLAS:", len(fallas))

asyncio.run(main())
