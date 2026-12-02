"""Caja negra del juego: todo el recorrido como lo haría un jugador."""
import asyncio, json, urllib.request
from playwright.async_api import async_playwright
from comun import BASE, lanzar
fallas=[]
def chequea(c, m):
    print(("✔ " if c else "✘ ") + m, flush=True)
    if not c: fallas.append(m)
async def main():
    async with async_playwright() as p:
        b = await lanzar(p)
        pc = await b.new_page(viewport={"width":800,"height":450})
        errores=[]
        pc.on("pageerror", lambda e: errores.append(f"PAGEERR {e}"))
        pc.on("console", lambda m: errores.append(f"{m.type} {m.text[:200]}") if m.type=="error" else None)
        await pc.goto(BASE + "/")
        await pc.evaluate("() => localStorage.clear()")
        await pc.reload()
        await pc.wait_for_selector("#portada.lista", timeout=120000)
        ver = json.load(urllib.request.urlopen(BASE + "/api/salud"))["version"]
        txt = await pc.inner_text("#version")
        chequea(ver.split(" ")[0] in txt, f"versión visible ({txt!r})")
        await pc.click("#btnJugar", force=True)
        await pc.wait_for_function("!document.querySelector('#codigoSala').textContent.includes('·') && document.querySelector('#codigoSala').textContent.trim().length===4", timeout=20000)
        codigo = (await pc.inner_text("#codigoSala")).strip()
        chequea(len(codigo)==4, f"código de sala {codigo}")
        chequea(await pc.is_disabled("#btnEmpezar"), "Empezar deshabilitado sin jugadores")
        # celular
        ctx = await b.new_context(viewport={"width":844,"height":390}, has_touch=True, is_mobile=True)
        cel = await ctx.new_page()
        cel.on("pageerror", lambda e: errores.append(f"CEL {e}"))
        await cel.goto(f"{BASE}/control.html?sala={codigo}")
        await cel.fill("#nombre", "Cel<b>")
        await cel.click("#formUnirse button[type=submit]")
        await pc.wait_for_timeout(1200)
        nombres = await pc.eval_on_selector_all(".puesto.lleno .puesto__nombre", "els => els.map(e => e.textContent)")
        chequea(nombres == ["Cel<b>"], f"el celular aparece en la sala con su nombre tal cual (sin HTML): {nombres}")
        chequea(not await pc.is_disabled("#btnEmpezar"), "Empezar se habilita")
        await pc.keyboard.press("KeyK")
        await pc.wait_for_timeout(300)
        n = await pc.eval_on_selector_all(".puesto.lleno", "els => els.length")
        chequea(n==2, "teclado se une con K (2 jugadores)")
        await pc.keyboard.press("KeyK"); await pc.wait_for_timeout(200)
        chequea(await pc.eval_on_selector_all(".puesto.lleno", "els => els.length")==1, "K otra vez lo saca")
        await pc.keyboard.press("KeyK"); await pc.wait_for_timeout(200)
        # dificultad
        await pc.click("#dificultad [data-dificultad=dificil]")
        aj = await pc.evaluate("() => JSON.parse(localStorage.getItem('patriaMilagro.ajustes')).dificultad")
        chequea(aj=="dificil", "dificultad Berraco se guarda")
        # barrio 2
        await pc.click("#barrios .barrio >> nth=1")
        await pc.click("#btnEmpezar")
        await pc.wait_for_function("window.__juego && __juego.estado !== 'cuenta'", timeout=250000, polling=1000)
        info = await pc.evaluate("() => ({barrio: __juego.mundo && document.querySelector('.hud') ? 1:1, vidas: __juego.js.map(j=>j.vidas), n: __juego.js.length})")
        chequea(info["vidas"]==[2,2] and info["n"]==2, f"arranca con 2 jugadores y 2 vidas (berraco): {info}")
        # el celular recibe estado
        await cel.wait_for_timeout(1500)
        # pausa
        await pc.keyboard.press("KeyP"); await pc.wait_for_timeout(500)
        chequea(await pc.is_visible("#pausa"), "P pausa el juego")
        await pc.click("#btnSeguir"); await pc.wait_for_timeout(500)
        chequea(not await pc.is_visible("#pausa"), "Seguir quita la pausa")
        # el celular manda movimiento: el jugador del celular se mueve
        p0 = await pc.evaluate("() => { const j = __juego.js.find(j=>j.d.fuente==='celular'); j.invencible=999; return [j.fp.pos.x, j.fp.pos.z]; }")
        caja = await cel.locator("#zonaMover").bounding_box()
        x0, y0 = caja["x"] + caja["width"]*0.4, caja["y"] + caja["height"]*0.6
        await cel.mouse.move(x0, y0); await cel.mouse.down()
        for k in range(6): await cel.mouse.move(x0, y0 - 15*(k+1)); await cel.wait_for_timeout(30)
        await pc.wait_for_timeout(2500)
        await cel.mouse.up()
        p1 = await pc.evaluate("() => { const j = __juego.js.find(j=>j.d.fuente==='celular'); return [j.fp.pos.x, j.fp.pos.z]; }")
        mov = ((p1[0]-p0[0])**2+(p1[1]-p0[1])**2)**.5
        chequea(mov > 1, f"el joystick del celular mueve al jugador ({mov:.1f} m)")
        # salir al menú y volver
        await pc.keyboard.press("KeyP"); await pc.wait_for_timeout(400)
        await pc.click("#btnSalir"); await pc.wait_for_timeout(1500)
        chequea(await pc.is_visible("#sala"), "Salir al menú vuelve a la sala")
        n = await pc.eval_on_selector_all(".puesto.lleno", "els => els.length")
        chequea(n==2, "los jugadores siguen en la sala")
        # derrota forzada en barrio 1
        await pc.click("#barrios .barrio >> nth=0")
        await pc.click("#btnEmpezar")
        await pc.wait_for_function("window.__juego && __juego.estado === 'jugando'", timeout=250000, polling=1000)
        for k in range(40):
            fin = await pc.evaluate("""() => { if (__juego.estado === 'fin') return true;
               for (const j of __juego.js) { if (j.fuera) continue; j.vidas = 1; j.invencible = 0; if (j.escondite) continue;
                 for (const p of __juego.perseguidores.lista) { if (p.derrotado>0) continue; p.pos.set(j.fp.pos.x+0.6, 0, j.fp.pos.z); p.estado='persigue'; p.objetivo=j.fp; p.aturdido=0; break; } }
               return false; }""")
            if fin: break
            await pc.wait_for_timeout(700)
        await pc.wait_for_selector("#resultados:not(.oculto)", timeout=30000)
        tit = await pc.inner_text("#resultadoTitulo")
        chequea("ATRAPARON" in tit, f"pantalla de derrota: {tit}")
        det = await pc.eval_on_selector_all("#podio small", "els => els.map(e=>e.textContent)")
        chequea(len(det)==2 and all("mona" in d and "noquead" in d for d in det), f"resultados con datos: {det[:1]}")
        sub = await pc.inner_text("#resultadoSub")
        chequea("Berraco" in sub, f"muestra la dificultad: {sub}")
        await pc.click("#btnOtraVez")
        await pc.wait_for_function("window.__juego && __juego.estado", timeout=250000, polling=1000)
        chequea(await pc.evaluate("() => __juego.js.every(j=>j.vidas===2 && j.puntos===0)"), "Otra vez reinicia vidas y puntos")
        print("errores consola:", len(errores))
        for e in errores[:10]: print("  ", e)
        if errores: fallas.append("errores de consola")
        print("FALLAS:", len(fallas))
        await b.close()
asyncio.run(main())
