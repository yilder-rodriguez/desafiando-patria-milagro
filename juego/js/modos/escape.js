/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — modos/escape.js
   MODO ESCAPE EN BOGOTÁ (primera persona, pantalla dividida):
   recojan entre todos las arepas del barrio y lleguen a la estación de
   TransMilenio mientras los persiguen. 5 barrios, de día y de noche.
   ===================================================================== */
import * as THREE from "three";
import { crearBogota, LIMITE } from "../mundo/bogota.js";
import { crearColeccionable } from "../mundo/objetos.js";
import { NIVELES_ESCAPE } from "../mundo/niveles.js";
import { crearJugadorFP } from "../fp/jugadorFP.js";
import { crearPerseguidores } from "../fp/ia.js";

const AJI_ESPERA = 12;

export function crearModoEscape({ motor, audio, red, hud, jugadores, alTerminar, alPausar }) {
  const { scene } = motor;
  let nivelIdx = 0;
  let nivel;
  let mundo = null;
  let perseguidores = null;
  let estado = "cuenta";
  let reloj = 0;
  let arepas = [];
  let recogidas = 0;
  let mapaFondo = null;
  let cuadro = 0;
  let ultimaCuenta = null;

  // ambiente sonoro
  const corazon = audio.bucle("latido");
  const jadeo = audio.bucle("respiracion");
  const ciudad = audio.bucle("ciudad");

  /* estado de cada jugador que dura entre niveles */
  const js = jugadores.map((d, i) => ({
    d, i, fp: null, vidas: 3, puntos: 0, arepas: 0, sustos: 0,
    fuera: false, salvo: false, invencible: 0, susto: 0, cazador: null, aji: 0, flash: 0, sangre: 0,
  }));

  /* =====================================================================
     NIVEL
     ===================================================================== */
  function cargarNivel(idx) {
    nivelIdx = idx;
    nivel = NIVELES_ESCAPE[idx];
    limpiarNivel();
    mundo = crearBogota(scene, { estilo: nivel.estilo, hora: nivel.hora });

    // punto de salida de los jugadores: lejos de la estación
    const inicio = mundo.puntoLibre(mundo.salida, LIMITE * 1.15);
    // mirar hacia la dirección más despejada (que no empiece mirando una pared)
    let yaw = 0;
    let mejor = -1;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      let d = 0;
      while (d < 40 && !mundo.solidos.some((b) => { const x = inicio.x - Math.sin(a) * d; const z = inicio.z - Math.cos(a) * d; return x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ; })) d += 1;
      if (d > mejor) { mejor = d; yaw = a; }
    }
    for (const j of js) {
      j.fp?.destruir();
      j.fp = crearJugadorFP({ scene, mundo, color: j.d.color, indice: j.i, audio, noche: mundo.noche });
      j.salvo = false;
      j.susto = 0;
      j.invencible = 4;
      // lado a lado (no uno delante del otro)
      const lado = (j.i - (js.length - 1) / 2) * 1.8;
      let p = inicio.clone().add(new THREE.Vector3(Math.cos(yaw) * lado, 0, -Math.sin(yaw) * lado));
      if (mundo.solidos.some((b) => p.x > b.minX - 0.4 && p.x < b.maxX + 0.4 && p.z > b.minZ - 0.4 && p.z < b.maxZ + 0.4)) p = inicio.clone();
      j.fp.colocar(p, yaw);
      j.fp.modelo.grupo.visible = !j.fuera;
    }
    // la pantalla se parte en tantas vistas como jugadores
    motor.dividir(js.map((j) => j.fp.camara));
    hud.prepararVistas(motor.rectangulosHud(), js.map((j) => j.d));

    // arepas regadas por el barrio
    recogidas = 0;
    arepas = [];
    const molde = crearColeccionable("arepa");
    const haz = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 14, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    haz.position.y = 7;
    for (let k = 0; k < nivel.arepas; k++) {
      let p = null;
      for (let intento = 0; intento < 40; intento++) {
        const q = mundo.puntoLibre(inicio, 18);
        if (arepas.every((a) => a.pos.distanceTo(q) > 22)) { p = q; break; }
        p = q;
      }
      const g = molde.clone();
      g.add(haz.clone());
      g.position.set(p.x, 1.1, p.z);
      g.scale.setScalar(1.3);
      scene.add(g);
      arepas.push({ g, pos: p, tomada: false });
    }

    // perseguidores, lejos de los jugadores
    perseguidores = crearPerseguidores({ scene, mundo, tipos: nivel.tipos, dificultad: nivel.dificultad, audio, noche: mundo.noche });
    for (const p of perseguidores.lista) p.pos.copy(mundo.puntoLibre(inicio, 40));

    prepararMapa();
    hud.nivel(`Nivel ${idx + 1} · ${nivel.barrio}`, nivel.frase);
    hud.progreso(null);
    audio.musica(nivel.musica);
    ciudad.volumen(mundo.noche ? 0.15 : 0.35);
    estado = "cuenta";
    reloj = 0;
    ultimaCuenta = null;
    red?.todos({ tipo: "juego", modo: "escape", nivel: nivel.barrio });
  }

  function limpiarNivel() {
    for (const a of arepas) scene.remove(a.g);
    arepas = [];
    perseguidores?.destruir();
    mundo?.destruir();
  }

  /* ---------- minimapa: calles dibujadas una sola vez ---------- */
  function prepararMapa() {
    const c = document.createElement("canvas");
    c.width = c.height = 150;
    const g = c.getContext("2d");
    g.fillStyle = mundo.noche ? "#151a26" : "#3a3f4a";
    g.fillRect(0, 0, 150, 150);
    g.fillStyle = mundo.noche ? "#2b2420" : "#8a5a44";
    const s = 150 / (LIMITE * 2);
    for (const b of mundo.solidos) {
      if (b.maxX - b.minX > LIMITE) continue;            // los muros del borde no
      g.fillRect((b.minX + LIMITE) * s, (b.minZ + LIMITE) * s, (b.maxX - b.minX) * s, (b.maxZ - b.minZ) * s);
    }
    mapaFondo = c;
  }

  function dibujarMapa(i, j) {
    const g = hud.mapa(i);
    if (!g || !mapaFondo) return;
    const s = 150 / (LIMITE * 2);
    const X = (x) => (x + LIMITE) * s;
    g.drawImage(mapaFondo, 0, 0);
    // estación
    g.fillStyle = mundo.estacion.abierta ? "#4cff7a" : "#c8102e";
    g.fillRect(X(mundo.salida.x) - 4, X(mundo.salida.z) - 8, 8, 16);
    // arepas
    g.fillStyle = "#ffb020";
    for (const a of arepas) if (!a.tomada) { g.beginPath(); g.arc(X(a.pos.x), X(a.pos.z), 3, 0, 7); g.fill(); }
    // perseguidores: solo se ven si te están persiguiendo (o te están buscando)
    for (const p of perseguidores.lista) {
      if (p.estado === "patrulla") continue;
      g.fillStyle = p.estado === "persigue" ? "#ff2a2a" : "rgba(255,80,80,.5)";
      g.beginPath();
      g.arc(X(p.pos.x), X(p.pos.z), 3.5, 0, 7);
      g.fill();
    }
    // compañeros
    for (const o of js) {
      if (o.fuera || o === j) continue;
      g.fillStyle = o.d.color;
      g.beginPath();
      g.arc(X(o.fp.pos.x), X(o.fp.pos.z), 3, 0, 7);
      g.fill();
    }
    // yo: flecha hacia donde miro
    g.save();
    g.translate(X(j.fp.pos.x), X(j.fp.pos.z));
    g.rotate(-j.fp.yaw + Math.PI);
    g.fillStyle = j.d.color;
    g.strokeStyle = "#000";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 6); g.lineTo(-4.5, -4); g.lineTo(4.5, -4);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  /* =====================================================================
     SUSTO (te atrapan)
     ===================================================================== */
  function atrapar(j, p) {
    if (j.invencible > 0 || j.susto > 0 || j.fuera || j.salvo) return;
    j.susto = 1.8;
    j.cazador = p;
    j.sustos++;
    j.flash = 1;
    j.fp.congelado = true;
    j.fp.linternaOn = true;
    // el perseguidor se te pone en la cara
    const frente = new THREE.Vector3(-Math.sin(j.fp.yaw), 0, -Math.cos(j.fp.yaw));
    p.pos.copy(j.fp.pos).addScaledVector(frente, 1.0);
    p.rumbo = Math.atan2(-frente.x, -frente.z);
    const caja = new THREE.Box3().setFromObject(p.modelo.grupo);
    j.fp.mirarHacia = new THREE.Vector3(p.pos.x, Math.max(1.2, caja.max.y - 0.35), p.pos.z);
    audio.efecto("susto", 1);
    audio.efecto(p.cfg.sonido, 1);
    red?.vibrar(j.d.id, 900);
    hud.aviso(j.i, "¡TE ATRAPÓ!", p.cfg.nombre, 1700);
  }

  function despuesDelSusto(j) {
    j.fp.congelado = false;
    j.fp.mirarHacia = null;
    j.fp.linternaOn = mundo.noche;
    j.vidas--;
    if (j.vidas <= 0) {
      j.fuera = true;
      j.fp.modelo.grupo.visible = false;
      hud.aviso(j.i, "ELIMINADO", "Ahora miras desde el cielo", 3500);
      return;
    }
    // reaparece lejos de todos los perseguidores
    let mejor = null;
    let mejorD = -1;
    for (let k = 0; k < 25; k++) {
      const q = mundo.puntoLibre();
      const d = Math.min(...perseguidores.lista.map((p) => p.pos.distanceTo(q)));
      if (d > mejorD) { mejorD = d; mejor = q; }
    }
    j.fp.colocar(mejor, j.fp.yaw);
    j.invencible = 3;
    j.sangre = 1;
    hud.flotante(j.i, `Te quedan ${j.vidas} ${j.vidas === 1 ? "vida" : "vidas"}`);
  }

  /* =====================================================================
     BUCLE
     ===================================================================== */
  function actualizar(dt, t) {
    reloj += dt;
    cuadro++;

    for (const j of js) {
      j.d.control.actualizar(dt);
      if (j.d.control.oprimio("start")) alPausar?.();
    }

    if (estado === "cuenta") {
      const n = 3 - Math.floor(reloj);
      if (n !== ultimaCuenta) {
        ultimaCuenta = n;
        if (n > 0) { hud.cuenta(String(n)); audio.efecto("cuenta", 0.8); }
        else { hud.cuenta("¡CORRAN!"); audio.efecto("ya", 0.9); }
      }
      if (reloj > 3.6) { estado = "jugando"; hud.cuenta(""); }
    }

    if (estado === "superado" && reloj > 5) {
      if (nivelIdx + 1 < NIVELES_ESCAPE.length) cargarNivel(nivelIdx + 1);
      else terminar("victoria");
      return;
    }

    /* --- jugadores --- */
    const activos = [];
    for (const j of js) {
      const c = j.d.control;
      if (j.fuera) {
        // espectador: cámara de dron sobre el grupo
        const vivos = js.filter((o) => !o.fuera);
        const centro = vivos.length ? vivos[0].fp.pos : new THREE.Vector3();
        j.fp.camara.position.set(centro.x + Math.sin(t * 0.2) * 25, 45, centro.z + Math.cos(t * 0.2) * 25);
        j.fp.camara.lookAt(centro);
        continue;
      }
      if (j.salvo) {
        j.fp.camara.position.set(mundo.salida.x - 1.2, 1.7, mundo.salida.z);
        j.fp.camara.rotation.set(-0.1, Math.PI / 2 + Math.sin(t * 0.4) * 0.6, 0);
        continue;
      }
      if (estado === "cuenta") {
        j.fp.quieto = true;
        j.fp.actualizar(dt, c, t);
        j.fp.quieto = false;
        continue;
      }
      j.fp.actualizar(dt, c, t);
      j.invencible = Math.max(0, j.invencible - dt);
      j.aji = Math.max(0, j.aji - dt);
      j.flash = Math.max(0, j.flash - dt * 1.4);
      j.sangre = Math.max(0, j.sangre - dt * 0.4);

      if (j.susto > 0) {
        j.susto -= dt;
        // el perseguidor se abalanza
        if (j.cazador) {
          j.cazador.modelo.grupo.position.lerp(j.fp.camara.position.clone().setY(0), dt * 1.5);
          j.fp.temblor = 0.15;
        }
        if (j.susto <= 0) despuesDelSusto(j);
        continue;
      }

      // X: echar ají a los ojos (aturde a los que estén enfrente)
      if (c.oprimio("x") && j.aji <= 0) {
        j.aji = AJI_ESPERA;
        const n = perseguidores.aturdir(j.fp);
        audio.efecto("choque", 0.6, 1.6);
        hud.flotante(j.i, n ? `🌶️ ¡Ají en los ojos! (${n})` : "🌶️ Le echaste ají al aire…");
        red?.vibrar(j.d.id, 60);
      }
      // SELECT: mapa grande
      if (c.oprimio("select")) document.querySelectorAll(".vista")[j.i]?.classList.toggle("mapaGrande");

      // recoger arepas
      for (const a of arepas) {
        if (a.tomada) continue;
        if (Math.hypot(a.pos.x - j.fp.pos.x, a.pos.z - j.fp.pos.z) < 1.5) {
          a.tomada = true;
          scene.remove(a.g);
          recogidas++;
          j.arepas++;
          j.puntos += 100;
          j.fp.energia = Math.min(1, j.fp.energia + 0.4);
          audio.efecto("arepa", 0.9);
          red?.vibrar(j.d.id, 50);
          hud.flotante(j.i, `🫓 ¡Arepa! ${recogidas}/${nivel.arepas} (+energía)`);
          if (recogidas === nivel.arepas) abrirEstacion();
        }
      }

      // ¿llegó a la estación?
      if (mundo.estacion.abierta && Math.abs(j.fp.pos.x - (mundo.salida.x - 3)) < 3.2 && Math.abs(j.fp.pos.z - mundo.salida.z) < 7.5) {
        j.salvo = true;
        j.puntos += 500 + j.vidas * 100;
        j.fp.modelo.grupo.visible = false;
        audio.efecto("estacion", 0.9);
        hud.aviso(j.i, "¡A SALVO!", "Te subiste al TransMilenio 🚌", 3500);
        red?.vibrar(j.d.id, 200);
        continue;
      }

      if (j.invencible <= 0) activos.push(j.fp);
    }

    /* --- perseguidores --- */
    if (estado === "jugando" || estado === "estacion") {
      const capturas = perseguidores.actualizar(dt, t, activos);
      for (const { p, j: fp } of capturas) {
        const j = js.find((o) => o.fp === fp);
        if (j) atrapar(j, p);
      }
    } else {
      perseguidores.actualizar(0, t, []);
    }

    /* --- fin del nivel / del juego --- */
    const enJuego = js.filter((j) => !j.fuera && !j.salvo);
    if ((estado === "jugando" || estado === "estacion") && enJuego.length === 0) {
      if (js.some((j) => j.salvo)) superarNivel();
      else terminar("derrota");
    }

    /* --- sonido de tensión --- */
    let peligroMax = 0;
    let algunoAgotado = false;
    for (const j of js) {
      if (j.fuera || j.salvo) continue;
      j.peligro = j.susto > 0 ? 1 : perseguidores.peligroPara(j.fp);
      peligroMax = Math.max(peligroMax, j.peligro);
      if (j.fp.agotado || (j.fp.energia < 0.25 && j.fp.corriendo)) algunoAgotado = true;
    }
    corazon.volumen(peligroMax > 0.15 ? 0.25 + peligroMax * 0.75 : 0);
    corazon.velocidad(0.85 + peligroMax * 0.75);
    jadeo.volumen(algunoAgotado ? 0.55 : 0);
    audio.ritmo(1 + peligroMax * 0.06);

    /* --- sombras y lluvia siguen al grupo --- */
    const vivo = js.find((j) => !j.fuera && !j.salvo) || js[0];
    mundo.actualizar(t, vivo.fp.pos);
    for (const a of arepas) {
      a.g.rotation.y += dt * 2;
      a.g.position.y = 1.1 + Math.sin(t * 3 + a.pos.x) * 0.15;
    }

    /* --- HUD --- */
    for (const j of js) {
      let objetivo = "";
      let brujula = null;
      let distancia = 0;
      if (!j.fuera && !j.salvo) {
        let destino = null;
        if (mundo.estacion.abierta) {
          destino = new THREE.Vector3(mundo.salida.x - 3, 0, mundo.salida.z);
          objetivo = "🚌 ¡Corre a la estación de TransMilenio!";
        } else {
          let dmin = Infinity;
          for (const a of arepas) {
            if (a.tomada) continue;
            const d = a.pos.distanceTo(j.fp.pos);
            if (d < dmin) { dmin = d; destino = a.pos; }
          }
          objetivo = `🫓 Arepas ${recogidas}/${nivel.arepas}`;
        }
        if (destino) {
          const dx = destino.x - j.fp.pos.x;
          const dz = destino.z - j.fp.pos.z;
          const rel = Math.atan2(dx, dz) - (j.fp.yaw + Math.PI);
          brujula = -rel;
          distancia = Math.round(Math.hypot(dx, dz));
        }
      } else if (j.salvo) objetivo = "✅ A salvo · esperando a los demás";
      else objetivo = "💀 Eliminado";

      hud.vista(j.i, {
        vidas: j.vidas, puntos: j.puntos, objetivo, brujula, distancia,
        energia: j.fuera || j.salvo ? null : j.fp.energia, agotado: j.fp.agotado,
        aji: j.fuera || j.salvo ? null : Math.ceil(j.aji),
        linterna: j.fp.linternaOn, atras: j.fp.mirandoAtras,
        peligro: j.fuera || j.salvo ? 0 : j.peligro, flash: j.flash, sangre: j.sangre,
        fuera: j.fuera, salvo: j.salvo,
      });
      if ((cuadro + j.i) % 3 === 0 && !j.fuera) dibujarMapa(j.i, j);
    }
    if (cuadro % 30 === 0) {
      for (const j of js) red?.estado(j.d.id, { vidas: j.vidas, puntos: j.puntos, fuera: j.fuera, nivel: nivel.barrio });
    }
  }

  function abrirEstacion() {
    mundo.estacion.abrir();
    estado = "estacion";
    audio.efecto("estacion", 1);
    audio.efecto("nivel", 0.7);
    hud.mensaje("¡LA ESTACIÓN ESTÁ ABIERTA!", "Sigan la flecha y la luz verde. Ellos ahora corren más…", 4000);
    for (const p of perseguidores.lista) {
      p.cfg = { ...p.cfg, persigue: p.cfg.persigue * 1.12, vista: p.cfg.vista * 1.3 };
    }
  }

  function superarNivel() {
    estado = "superado";
    reloj = 0;
    audio.efecto("victoria", 0.8);
    for (const j of js) if (j.salvo && j.vidas < 5) j.vidas++;
    // los eliminados vuelven con 1 vida en el siguiente barrio (para que nadie se aburra)
    for (const j of js) if (j.fuera) { j.fuera = false; j.vidas = 1; }
    const sig = NIVELES_ESCAPE[nivelIdx + 1];
    hud.mensaje("¡ESCAPARON!", sig ? `+1 vida · Siguiente: ${sig.barrio}` : "¡Sobrevivieron a toda Bogotá!", 4500);
  }

  function terminar(resultado) {
    if (estado === "fin") return;
    estado = "fin";
    corazon.volumen(0);
    jadeo.volumen(0);
    audio.pararMusica(1);
    audio.efecto(resultado === "victoria" ? "victoria" : "derrota", 1);
    setTimeout(() => alTerminar({
      resultado,
      nivel: nivelIdx + 1,
      ciudad: nivel.barrio,
      jugadores: js.map((j) => ({ nombre: j.d.nombre, color: j.d.color, puntos: j.puntos, detalle: `🫓 ${j.arepas} arepas · 😱 ${j.sustos} sustos` })),
    }), 1800);
  }

  // ?nivel=4 en la URL arranca en otro barrio (para probar)
  const inicial = Math.min(NIVELES_ESCAPE.length, Math.max(1, Number(new URLSearchParams(location.search).get("nivel")) || 1)) - 1;
  cargarNivel(inicial);

  return {
    actualizar,
    get js() { return js; },
    get perseguidores() { return perseguidores; },
    get mundo() { return mundo; },
    get estado() { return estado; },
    destruir() {
      limpiarNivel();
      for (const j of js) j.fp?.destruir();
      corazon.parar();
      jadeo.parar();
      ciudad.parar();
      scene.fog = null;
      motor.unaVista();
    },
  };
}
