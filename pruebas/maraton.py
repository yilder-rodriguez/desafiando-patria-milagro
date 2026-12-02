"""Estrés: los 5 barrios seguidos con teclas al azar, 2 jugadores, El Doctor,
armas, escondites… y se mide la memoria de la tarjeta de video en cada barrio."""
import asyncio, random
from playwright.async_api import async_playwright
from comun import BASE, lanzar
async def main():
    async with async_playwright() as p:
        b = await lanzar(p)
        pc = await b.new_page(viewport={"width":480,"height":270})
        errores=[]
        pc.on("pageerror", lambda e: errores.append(f"PAGEERR {e}"))
        pc.on("console", lambda m: errores.append(f"{m.type} {m.text[:200]}") if m.type=="error" else None)
        await pc.goto(BASE + "/")
        await pc.evaluate("() => localStorage.setItem('patriaMilagro.ajustes', JSON.stringify({calidad:'baja'}))")
        await pc.reload()
        await pc.wait_for_selector("#portada.lista", timeout=120000)
        await pc.click("#btnJugar", force=True)
        await pc.keyboard.press("KeyK")
        await pc.click("#btnEmpezar")
        teclas = ["KeyW","KeyA","KeyD","KeyS","ShiftLeft","Space","KeyE","KeyR","KeyC","KeyQ","KeyF","Digit1","Digit2","Digit3","Tab"]
        for nivel in range(5):
            await pc.wait_for_function("window.__juego && (__juego.estado === 'jugando' || __juego.estado === 'fin')", timeout=300000, polling=1000)
            if await pc.evaluate("() => __juego.estado") == "fin": break
            mem = await pc.evaluate("() => ({...__motor.renderer.info.memory, heap: Math.round(performance.memory.usedJSHeapSize/1e6), escena: __motor.scene.children.length, calls: __motor.renderer.info.render.calls})")
            print(f"barrio {nivel+1}: {mem}", flush=True)
            await pc.evaluate("() => __juego.doctorYa()")
            for k in range(30):
                t = random.choice(teclas)
                await pc.keyboard.down(t); await pc.wait_for_timeout(random.randint(150,700)); await pc.keyboard.up(t)
                await pc.evaluate("() => { const j = __juego.js[0]; if (j.vidas < 2) j.vidas = 3; }")
            # pasar de barrio: arepas + estación
            for k in range(16):
                listo = await pc.evaluate("""() => { const j = __juego.js[0]; j.invencible = 999; if (j.escondite) return false;
                   const a = __juego.arepasPendientes(); if (!a.length) return true; j.fp.colocar(a[0].clone(), j.fp.yaw); return false; }""")
                await pc.wait_for_timeout(500)
                if listo: break
            await pc.evaluate("""() => { const j = __juego.js[0]; const s = __juego.mundo.salida; j.fp.colocar(new s.constructor(s.x - 3, 0, s.z), 0); }""")
            await pc.wait_for_function("() => ['superado','cargando','fin'].includes(__juego.estado)", timeout=120000, polling=300)
        await pc.wait_for_function("() => __juego === null || !window.__juego || document.querySelector('#resultados:not(.oculto)')", timeout=120000, polling=1000)
        print("resultado:", await pc.inner_text("#resultadoTitulo"))
        print("errores:", len(errores))
        for e in errores[:10]: print(" ", e)
        await b.close()
asyncio.run(main())
