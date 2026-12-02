"""Casos borde: rescate en bandera, esconderse, celular que se cae en plena partida,
pestaña oculta (pausa sola), y armas noqueando."""
import asyncio
from playwright.async_api import async_playwright
from comun import BASE, lanzar
fallas=[]
def chequea(c, m):
    print(("✔ " if c else "✘ ") + m, flush=True)
    if not c: fallas.append(m)
async def main():
    async with async_playwright() as p:
        b = await lanzar(p)
        pc = await b.new_page(viewport={"width":640,"height":360})
        errores=[]
        pc.on("pageerror", lambda e: errores.append(f"PAGEERR {e} {e.stack[:600] if e.stack else ''}"))
        pc.on("console", lambda m: errores.append(m.text[:200]) if m.type=="error" else None)
        await pc.goto(BASE + "/")
        await pc.evaluate("() => localStorage.clear()")
        await pc.reload()
        await pc.wait_for_selector("#portada.lista", timeout=120000)
        await pc.click("#btnJugar", force=True)
        await pc.wait_for_function("document.querySelector('#codigoSala').textContent.trim().length===4", timeout=20000)
        codigo = (await pc.inner_text("#codigoSala")).strip()
        ctx = await b.new_context(viewport={"width":844,"height":390}, has_touch=True, is_mobile=True)
        cel = await ctx.new_page()
        await cel.goto(f"{BASE}/control.html?sala={codigo}")
        await cel.fill("#nombre", "Cel")
        await cel.click("#formUnirse button[type=submit]")
        await pc.wait_for_timeout(1000)
        await pc.keyboard.press("KeyK")
        await pc.click("#btnEmpezar")
        await pc.wait_for_function("window.__juego && __juego.estado === 'jugando'", timeout=250000, polling=1000)
        await pc.evaluate("() => { for (const p of __juego.perseguidores.lista) p.pos.set(130,0,130); }")
        # 1) eliminar al del celular y rescatarlo con el del teclado
        await pc.evaluate("""() => { const [a, b] = __juego.js; const v = a.d.fuente==='celular' ? a : b; v.vidas = 1; v.invencible = 0;
            const p = __juego.perseguidores.lista[0]; p.pos.set(v.fp.pos.x + 0.6, 0, v.fp.pos.z); p.estado = 'persigue'; p.objetivo = v.fp; p.aturdido = 0; }""")
        await pc.wait_for_function("() => __juego.js.some(j => j.fuera && j.bandera)", timeout=30000, polling=300)
        chequea(True, "el del celular queda eliminado y deja bandera")
        await pc.evaluate("() => { for (const p of __juego.perseguidores.lista) { p.pos.set(130,0,130); p.estado='patrulla'; } }")
        await pc.evaluate("""() => { const v = __juego.js.find(j => j.fuera); const r = __juego.js.find(j => !j.fuera); r.invencible = 999;
            if (!v.bandera) return; r.fp.colocar(v.bandera.pos.clone().add(new v.bandera.pos.constructor(0.5,0,0)), 0); window.__rescate = setInterval(() => { if (!v.bandera) return; r.fp.colocar(v.bandera.pos.clone().add(new v.bandera.pos.constructor(0.5,0,0)), r.fp.yaw); for (const p of __juego.perseguidores.lista) p.pos.set(130,0,130); }, 200); }""")
        await pc.wait_for_function("() => !__juego.js.some(j => j.fuera)", timeout=20000, polling=300)
        await pc.evaluate("() => clearInterval(window.__rescate)")
        ok = await pc.evaluate("() => __juego.js.every(j => !j.fuera && !j.bandera) && __juego.js.some(j => j.vidas === 1)")
        chequea(ok, "rescate en la bandera: vuelve con 1 vida")
        # 2) esconderse en una caneca con E (jugador de teclado)
        await pc.evaluate("""() => { const j = __juego.js.find(j => j.d.fuente === 'teclado'); j.invencible = 999; const e = __juego.mundo.escondites[0];
            j.fp.colocar(e.salida.clone(), 0); }""")
        await pc.wait_for_timeout(600)
        await pc.keyboard.press("KeyE")
        await pc.wait_for_timeout(800)
        esc = await pc.evaluate("() => !!__juego.js.find(j => j.d.fuente === 'teclado').escondite")
        chequea(esc, "E junto a la caneca: se esconde")
        await pc.keyboard.press("KeyE"); await pc.wait_for_timeout(800)
        chequea(not await pc.evaluate("() => !!__juego.js.find(j => j.d.fuente === 'teclado').escondite"), "E otra vez: sale del escondite")
        # 3) el celular empuja el joystick y se cae la conexión: no debe seguir caminando solo
        caja = await cel.locator("#zonaMover").bounding_box()
        x0, y0 = caja["x"] + caja["width"]*0.4, caja["y"] + caja["height"]*0.6
        await cel.mouse.move(x0, y0); await cel.mouse.down(); await cel.mouse.move(x0, y0 - 80)
        await pc.wait_for_timeout(800)
        await ctx.close()
        await pc.wait_for_timeout(1500)
        a = await pc.evaluate("() => { const j = __juego.js.find(j => j.d.fuente === 'celular'); return [j.fp.pos.x, j.fp.pos.z]; }")
        await pc.wait_for_timeout(1500)
        c = await pc.evaluate("() => { const j = __juego.js.find(j => j.d.fuente === 'celular'); return [j.fp.pos.x, j.fp.pos.z]; }")
        d = ((a[0]-c[0])**2 + (a[1]-c[1])**2) ** .5
        chequea(d < 0.3, f"celular desconectado: su jugador se queda quieto ({d:.2f} m)")
        # 4) pestaña oculta -> pausa sola
        await pc.evaluate("() => { Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true}); document.dispatchEvent(new Event('visibilitychange')); }")
        await pc.wait_for_timeout(300)
        chequea(await pc.is_visible("#pausa"), "si cambias de pestaña el juego se pausa")
        await pc.evaluate("() => { Object.defineProperty(document, 'visibilityState', {value: 'visible', configurable: true}); }")
        await pc.click("#btnSeguir")
        # 5) armas: cauchera y tejo noquean (lejos de canecas, si no la E te esconde)
        await pc.evaluate("""() => { const j = __juego.js.find(j => j.d.fuente === 'teclado');
            for (let k = 0; k < 200; k++) { const q = __juego.mundo.puntoLibre(); if (__juego.mundo.escondites.every(e => e.pos.distanceTo(q) > 6)) { j.fp.colocar(q, j.fp.yaw); break; } } }""")
        for arma, tecla in (("cauchera", "Digit2"), ("tejo", "Digit3")):
            await pc.keyboard.press(tecla); await pc.wait_for_timeout(300)
            await pc.evaluate("""() => { const j = __juego.js.find(j => j.d.fuente === 'teclado'); j.invencible = 999; j.municion = j.municion.map(() => 20);
                const p = __juego.perseguidores.lista.find(p => p.derrotado <= 0); window.__blanco = p;
                const yaw = j.fp.yaw; p.pos.set(j.fp.pos.x - Math.sin(yaw) * 7, 0, j.fp.pos.z - Math.cos(yaw) * 7); p.estado = 'patrulla'; p.aturdido = 99; j.fp.pitch = -0.05; }""")
            for k in range(14):
                await pc.evaluate("""() => { const j = __juego.js.find(j => j.d.fuente === 'teclado'); const p = window.__blanco; const yaw = j.fp.yaw;
                    if (p.derrotado <= 0) p.pos.set(j.fp.pos.x - Math.sin(yaw) * 7, 0, j.fp.pos.z - Math.cos(yaw) * 7); }""")
                await pc.keyboard.press("KeyE"); await pc.wait_for_timeout(950)
                if await pc.evaluate("() => window.__blanco.derrotado > 0 || !__juego.perseguidores.lista.includes(window.__blanco)"): break
            chequea(await pc.evaluate("() => window.__blanco.derrotado > 0 || !__juego.perseguidores.lista.includes(window.__blanco)"), f"la {arma} noquea a un perseguidor")
        print("errores consola:", len(errores))
        for e in errores[:8]: print("  ", e)
        if errores: fallas.append("consola")
        print("FALLAS:", len(fallas))
        await b.close()
asyncio.run(main())
