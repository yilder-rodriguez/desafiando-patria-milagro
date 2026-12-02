"""Estrés del servidor: 40 salas × 4 celulares mandando input a 40 Hz durante 10 s."""
import asyncio, json, time, websockets
from comun import WS
U = WS
async def sala_completa(i, stats):
    p = await websockets.connect(U + "/ws/pantalla", max_queue=None)
    cod = json.loads(await p.recv())["codigo"]
    cels = [await websockets.connect(U + f"/ws/control/{cod}?nombre=B{k}") for k in range(4)]
    for c in cels: await c.recv()
    recibidos = 0
    async def leer():
        nonlocal recibidos
        try:
            async for m in p:
                if '"input"' in m: recibidos += 1
        except Exception: pass
    lector = asyncio.create_task(leer())
    fin = time.time() + 10
    async def mandar(c, k):
        n = 0
        while time.time() < fin:
            await c.send(json.dumps({"tipo": "input", "lx": 0.5, "ly": 0, "rx": 0, "ry": 0, "btn": n % 64, "mx": 1, "my": 0}))
            n += 1
            if n % 50 == 0: await c.send("basura{{{")
            await asyncio.sleep(0.025)
        return n
    enviados = sum(await asyncio.gather(*(mandar(c, k) for k, c in enumerate(cels))))
    await asyncio.sleep(1)
    stats.append((enviados, recibidos))
    for c in cels: await c.close()
    await p.close(); lector.cancel()
async def main():
    stats = []
    t = time.time()
    await asyncio.gather(*(sala_completa(i, stats) for i in range(40)))
    env = sum(s[0] for s in stats); rec = sum(s[1] for s in stats)
    print(f"salas: {len(stats)}  enviados: {env}  recibidos por pantallas: {rec}  pérdida: {100*(1-rec/env):.2f}%  tiempo {time.time()-t:.1f}s")
asyncio.run(main())
