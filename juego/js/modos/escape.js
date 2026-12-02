/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — modos/escape.js
   MODO ESCAPE EN BOGOTÁ (primera persona, pantalla dividida):
   recojan entre todos las arepas del barrio y lleguen a la estación de
   TransMilenio mientras los persiguen. 5 barrios, de día y de noche.
   ===================================================================== */
import * as THREE from "three";
import { crearBogota, LIMITE } from "../mundo/bogota.js";
import { crearColeccionable, crearTinto } from "../mundo/objetos.js";
import { NIVELES_ESCAPE } from "../mundo/niveles.js";
import { crearJugadorFP } from "../fp/jugadorFP.js";
import { crearPerseguidores } from "../fp/ia.js";
import { crearTranseuntes, crearTrafico } from "../mundo/npc.js";
import { crearMusicos } from "../mundo/musicos.js";
import { crearEspuma } from "../fp/espuma.js";
import { crearDoctor } from "../mundo/personajes.js";
import { AJUSTES } from "../ajustes.js";
import { compactar } from "../mundo/humanoide.js";

const ESPUMA_MAX = 12;        // chorros en la lata
const ESPUMA_RECARGA = 1.2;   // segundos por chorro que se recarga solo
const ESPUMA_CADENCIA = 0.16; // segundos entre chorro y chorro si dejas oprimido

/** voz de El Doctor (la voz del navegador, en español) */
function decir(texto, { pitch = 0.6, rate = 0.92 } = {}) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    const voces = s.getVoices().filter((v) => v.lang?.toLowerCase().startsWith("es"));
    u.voice = voces.find((v) => /co|mx|us|419/i.test(v.lang)) || voces[0] || null;
    u.lang = u.voice?.lang || "es-CO";
    u.pitch = pitch;
    u.rate = rate;
    u.volume = 1;
    s.speak(u);
  } catch { /* sin voz: solo el letrero */ }
}
const GRITOS_POLICIA = ["¡Alto ahí!", "¡Quieto, policía!", "¡Deténgase!", "¡Por allá va!", "¡Pare, pare!"];
const MAX_REFUERZOS = 4;
const FRASES_DOCTOR = [
  "¿Creíste que podías contra la Patria Milagro?",
  "¡Aquí mando yo! ¡Atrápenlos!",
  "Nadie se escapa de la Patria Milagro.",
  "¿Ustedes otra vez? ¡Refuerzos, ya!",
];

export function crearModoEscape({ motor, audio, red, hud, jugadores, nivelInicial = 0, alTerminar, alPausar }) {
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
  let gente = null;
  let trafico = null;
  let musicos = null;
  let espuma = null;
  let doctor = null;            // { modelo, vida, habla }
  let proximoDoctor = 55;
  let luzDoctor = null;
  let tintos = [];
  let vozLibre = 0;                 // para que los policías no hablen todos a la vez
  let consejos = [];                // consejos del primer barrio

  // ambiente sonoro
  const corazon = audio.bucle("latido");
  const jadeo = audio.bucle("respiracion");
  const ciudad = audio.bucle("ciudad");
  const murmullo = audio.bucle("gente");

  /* estado de cada jugador que dura entre niveles */
  const js = jugadores.map((d, i) => ({
    d, i, fp: null, vidas: 3, puntos: 0, arepas: 0, sustos: 0,
    fuera: false, salvo: false, invencible: 0, susto: 0, cazador: null, flash: 0, sangre: 0,
    espuma: ESPUMA_MAX, recarga: 0, cadencia: 0, espumazos: 0,
  }));

  /* =====================================================================
     NIVEL
     ===================================================================== */
  function cargarNivel(idx) {
    nivelIdx = idx;
    nivel = NIVELES_ESCAPE[idx];
    limpiarNivel();
    mundo = crearBogota(scene, { estilo: nivel.estilo, hora: nivel.hora, renderer: motor.renderer });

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
      for (let intento = 0; intento < 60; intento++) {
        const q = mundo.puntoLibre(inicio, 20);
        // regadas por todo el mapa, pero no a más de 170 m del inicio la primera
        if (arepas.every((a) => a.pos.distanceTo(q) > 32) && (k > 0 || q.distanceTo(inicio) < 70)) { p = q; break; }
        p = q;
      }
      const g = molde.clone();
      g.add(haz.clone());
      g.position.set(p.x, 1.1, p.z);
      g.scale.setScalar(1.3);
      scene.add(g);
      arepas.push({ g, pos: p, tomada: false });
    }

    // tintos (café): energía al máximo y turbo
    tintos = [];
    for (let k = 0; k < 6; k++) {
      const g = crearTinto();
      const p = mundo.puntoLibre(inicio, 15);
      g.position.set(p.x, 1.0, p.z);
      scene.add(g);
      tintos.push({ g, pos: p, espera: 0 });
    }

    // consejos en el primer barrio
    consejos = idx === 0 ? [
      [1.5, "🫓 Sigue la flecha amarilla: lleva a la arepa más cercana"],
      [8, js.some((j) => j.d.fuente === "teclado") ? "🏃 Corre con Shift · 🫧 dispara espuma con E o clic" : "🏃 Corre con RT (o empuja el joystick a fondo) · 🫧 X dispara espuma"],
      [16, "☕ Los tintos te llenan la energía y te dan turbo"],
      [24, "🎶 Busca los aros morados: los músicos hacen bailar a los tombos"],
    ] : [];

    // perseguidores, lejos de los jugadores
    perseguidores = crearPerseguidores({
      scene, mundo, tipos: nivel.tipos, dificultad: nivel.dificultad, audio, noche: mundo.noche,
      alDetectar: (p) => {
        // los policías y el agente gritan cuando te ven
        if ((p.tipo === "policia" || p.tipo === "agente") && vozLibre <= 0 && !doctor) {
          vozLibre = 9 + Math.random() * 6;
          decir(GRITOS_POLICIA[(Math.random() * GRITOS_POLICIA.length) | 0], { pitch: 1.0, rate: 1.15 });
        }
      },
    });
    for (const p of perseguidores.lista) {
      // ni encima ni tan lejos que nunca lleguen
      let q = mundo.puntoLibre(inicio, 45);
      for (let k = 0; k < 30 && q.distanceTo(inicio) > 110; k++) q = mundo.puntoLibre(inicio, 45);
      p.pos.copy(q);
    }

    // la ciudad viva: gente en los andenes y carros en la calle
    gente = crearTranseuntes({ scene, mundo, cantidad: (mundo.noche ? 45 : 110) * (AJUSTES.calidad === "baja" ? 0.5 : 1) | 0, lluvia: nivel.hora === "lluvia", audio });
    trafico = crearTrafico({ scene, mundo, cantidad: mundo.noche ? 12 : 20, noche: mundo.noche, audio });
    musicos = crearMusicos({ scene, mundo, audio, hud });
    espuma = crearEspuma({ scene, mundo, audio });
    // el reflector de El Doctor existe desde el comienzo (apagado) para que no se trabe al aparecer
    luzDoctor = new THREE.SpotLight(0xfff2d0, 0, 25, 0.45, 0.5, 1.2);
    luzDoctor.position.set(0, -50, 0);
    scene.add(luzDoctor, luzDoctor.target);
    proximoDoctor = 45 + Math.random() * 25;

    prepararMapa();
    hud.nivel(`Nivel ${idx + 1} · ${nivel.barrio}`, nivel.frase);
    audio.musica(nivel.musica);
    ciudad.volumen(mundo.noche ? 0.15 : 0.35);
    murmullo.volumen(mundo.noche ? 0.06 : 0.22);
    estado = "cuenta";
    reloj = 0;
    ultimaCuenta = null;
    red?.todos({ tipo: "juego", modo: "escape", nivel: nivel.barrio });
  }

  function limpiarNivel() {
    for (const a of arepas) scene.remove(a.g);
    arepas = [];
    for (const tz of tintos) scene.remove(tz.g);
    tintos = [];
    gente?.destruir();
    trafico?.destruir();
    musicos?.destruir();
    espuma?.destruir();
    quitarDoctor();
    if (luzDoctor) { scene.remove(luzDoctor, luzDoctor.target); luzDoctor.dispose(); luzDoctor = null; }
    gente = trafico = musicos = espuma = null;
    perseguidores?.destruir();
    mundo?.destruir();
  }

  /* ---------- minimapa: calles dibujadas una sola vez ---------- */
  const TAM_MAPA = 600;
  const escalaMapa = TAM_MAPA / (LIMITE * 2);
  function prepararMapa() {
    const c = document.createElement("canvas");
    c.width = c.height = TAM_MAPA;
    const g = c.getContext("2d");
    g.fillStyle = mundo.noche ? "#151a26" : "#3a3f4a";
    g.fillRect(0, 0, TAM_MAPA, TAM_MAPA);
    g.fillStyle = mundo.noche ? "#2b2420" : "#8a5a44";
    const s = escalaMapa;
    for (const b of mundo.solidos) {
      if (b.maxX - b.minX > LIMITE) continue;            // los muros del borde no
      g.fillRect((b.minX + LIMITE) * s, (b.minZ + LIMITE) * s, (b.maxX - b.minX) * s, (b.maxZ - b.minZ) * s);
    }
    mapaFondo = c;
  }

  /** minimapa: chiquito = centrado en ti (70 m alrededor); grande (Select) = todo Bogotá */
  function dibujarMapa(i, j) {
    const g = hud.mapa(i);
    if (!g || !mapaFondo) return;
    const grande = document.querySelectorAll(".vista")[i]?.classList.contains("mapaGrande");
    const W = g.canvas.width;
    const radio = grande ? LIMITE : 70;                  // metros que caben de centro a borde
    const cx = grande ? 0 : j.fp.pos.x;
    const cz = grande ? 0 : j.fp.pos.z;
    const k = W / (radio * 2);                           // píxeles por metro
    const X = (x) => (x - cx) * k + W / 2;
    const Z = (z) => (z - cz) * k + W / 2;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, W);
    g.drawImage(mapaFondo, (cx - radio + LIMITE) * escalaMapa, (cz - radio + LIMITE) * escalaMapa, radio * 2 * escalaMapa, radio * 2 * escalaMapa, 0, 0, W, W);
    const pinta = (x, z, r, color) => {
      let px = X(x);
      let pz = Z(z);
      // lo que queda fuera del mapa chiquito se pega al borde (como flecha)
      if (!grande) {
        const dx = px - W / 2;
        const dz = pz - W / 2;
        const d = Math.hypot(dx, dz);
        if (d > W / 2 - 6) { px = W / 2 + (dx / d) * (W / 2 - 6); pz = W / 2 + (dz / d) * (W / 2 - 6); }
      }
      g.fillStyle = color;
      g.beginPath();
      g.arc(px, pz, r, 0, 7);
      g.fill();
    };
    // estación
    pinta(mundo.salida.x, mundo.salida.z, 6, mundo.estacion.abierta ? "#4cff7a" : "#c8102e");
    for (const a of arepas) if (!a.tomada) pinta(a.pos.x, a.pos.z, 4, "#ffb020");
    for (const mu of musicos?.lista || []) pinta(mu.pos.x, mu.pos.z, 4, mu.espera > 0 ? "rgba(176,106,255,.4)" : "#b06aff");
    // perseguidores: solo se ven si te están persiguiendo (o buscando)
    for (const p of perseguidores.lista) {
      if (p.estado === "patrulla") continue;
      pinta(p.pos.x, p.pos.z, 4.5, p.estado === "persigue" ? "#ff2a2a" : "rgba(255,80,80,.5)");
    }
    for (const o of js) if (!o.fuera && o !== j) pinta(o.fp.pos.x, o.fp.pos.z, 4, o.d.color);
    // yo: flecha hacia donde miro
    g.save();
    g.translate(X(j.fp.pos.x), Z(j.fp.pos.z));
    g.rotate(-j.fp.yaw + Math.PI);
    g.fillStyle = j.d.color;
    g.strokeStyle = "#000";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 9); g.lineTo(-6.5, -6); g.lineTo(6.5, -6);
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

    /* --- músicos de la calle (antes que los jugadores: el X cerca de ellos pide canción) --- */
    if (estado !== "cuenta") musicos?.actualizar(dt, t, js, perseguidores);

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
      // la lata se recarga sola
      if (j.espuma < ESPUMA_MAX) {
        j.recarga += dt;
        if (j.recarga >= ESPUMA_RECARGA) { j.recarga = 0; j.espuma++; }
      }
      j.cadencia = Math.max(0, j.cadencia - dt);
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

      // X: disparar ESPUMA DE CARNAVAL (si lo dejas oprimido sale chorro seguido)
      if (j.pidioCancion) { if (!c.sostiene("x")) j.pidioCancion = false; }   // ese X fue para el músico
      else if (c.sostiene("x") && j.cadencia <= 0) {
        if (j.espuma > 0) {
          j.espuma--;
          j.cadencia = ESPUMA_CADENCIA;
          j.fp.retroceso = 1;
          espuma.disparar(j.fp);
          if (c.oprimio("x")) red?.vibrar(j.d.id, 25);
        } else if (c.oprimio("x")) {
          hud.flotante(j.i, "🫧 ¡Se acabó la espuma! Espera que se recargue");
          j.cadencia = 0.6;
        }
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

      // tomarse un tinto
      for (const tz of tintos) {
        if (tz.espera > 0) continue;
        if (Math.hypot(tz.pos.x - j.fp.pos.x, tz.pos.z - j.fp.pos.z) < 1.4) {
          tz.espera = 40;                          // vuelve a aparecer en otro lado
          tz.g.visible = false;
          j.fp.energia = 1;
          j.fp.agotado = false;
          j.fp.turbo = 7;
          j.puntos += 30;
          audio.efecto("arepa", 0.7, 0.8);
          red?.vibrar(j.d.id, 60);
          hud.flotante(j.i, "☕ ¡Tintico! Energía al máximo y turbo 7 s");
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

    /* --- espuma: ¿a quién le pegó? --- */
    espuma?.actualizar(dt, perseguidores.lista, gente?.gente, (p, fp) => {
      const j = js.find((o) => o.fp === fp);
      p.golpes = (p.golpes || 0) + 1;
      p.ultimoGolpe = t;
      const fuerte = p.golpes >= 3;                 // 3 espumazos seguidos = queda ciego más rato
      p.aturdido = Math.max(p.aturdido, fuerte ? 5 : 1.6);
      p.baila = false;
      p.embestida = 0;
      if (fuerte) p.golpes = 0;
      audio.efecto("plop", 0.7, 0.9 + Math.random() * 0.2);
      if (j) {
        j.puntos += fuerte ? 75 : 25;
        j.espumazos++;
        hud.flotante(j.i, fuerte ? `🫧 ¡ESPUMADO! ${p.cfg.nombre} no ve nada` : "🫧 ¡Espumazo! +25");
      }
    });
    for (const p of perseguidores.lista) if (p.golpes && t - (p.ultimoGolpe || 0) > 4) p.golpes = 0;

    /* --- tintos --- */
    vozLibre -= dt;
    for (const tz of tintos) {
      if (tz.espera > 0) {
        tz.espera -= dt;
        if (tz.espera <= 0) {
          tz.pos.copy(mundo.puntoLibre(js[0].fp.pos, 20));
          tz.g.position.set(tz.pos.x, 1.0, tz.pos.z);
          tz.g.visible = true;
        }
        continue;
      }
      tz.g.rotation.y += dt * 1.5;
      tz.g.position.y = 1.0 + Math.sin(t * 2.5 + tz.pos.x) * 0.12;
    }
    // consejos del primer barrio
    while (consejos.length && estado !== "cuenta" && reloj - 3.6 > consejos[0][0]) {
      const [, texto] = consejos.shift();
      for (const j of js) if (!j.fuera) hud.flotante(j.i, texto);
    }
    // los refuerzos de El Doctor se van después de un rato
    for (const p of [...perseguidores.lista]) {
      if (!p.refuerzo) continue;
      p.refuerzo -= dt;
      if (p.refuerzo <= 0 && p.estado !== "persigue") perseguidores.quitar(p);
    }

    /* --- El Doctor aparece de vez en cuando --- */
    if (estado === "jugando" || estado === "estacion") {
      proximoDoctor -= dt;
      if (proximoDoctor <= 0 && !doctor) aparecerDoctor(t);
    }
    if (doctor) {
      doctor.vida -= dt;
      doctor.modelo.animar(t, 0);
      // mira al jugador al que le habla
      const o = doctor.objetivo.pos;
      doctor.modelo.grupo.rotation.y = Math.atan2(o.x - doctor.modelo.grupo.position.x, o.z - doctor.modelo.grupo.position.z);
      doctor.luz.intensity = 25 + Math.sin(t * 6) * 5;
      if (doctor.vida < 0.6) doctor.modelo.grupo.scale.setScalar(Math.max(0.01, doctor.vida / 0.6));
      if (doctor.vida <= 0) quitarDoctor();
    }

    /* --- la ciudad viva --- */
    const pers = perseguidores.lista;
    const fpsActivos = js.filter((j) => !j.fuera && !j.salvo).map((j) => j.fp);
    gente?.actualizar(dt, t, fpsActivos, pers);
    const otros = pers.map((p) => p.pos);
    if (doctor) otros.push(doctor.modelo.grupo.position);
    const golpes = trafico?.actualizar(dt, t, fpsActivos, otros) || [];
    for (const { jugador, dir, fuerza } of golpes) {
      const j = js.find((o) => o.fp === jugador);
      if (!j || j.susto > 0) continue;
      jugador.vel.addScaledVector(dir, fuerza * 1.3);
      jugador.vy = 3;
      jugador.enSuelo = false;
      jugador.temblor = 0.35;
      jugador.energia = Math.max(0, jugador.energia - 0.3);
      j.flash = 0.5;
      hud.flotante(j.i, "🚕 ¡Uy! ¡Casi te atropellan!");
      red?.vibrar(j.d.id, 300);
    }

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
        espuma: j.fuera || j.salvo ? null : j.espuma, espumaMax: ESPUMA_MAX,
        linterna: j.fp.linternaOn, atras: j.fp.mirandoAtras,
        peligro: j.fuera || j.salvo ? 0 : j.peligro, flash: j.flash, sangre: j.sangre,
        fuera: j.fuera, salvo: j.salvo,
      });
      if ((cuadro + j.i) % 3 === 0 && !j.fuera) dibujarMapa(j.i, j);
    }
    if (cuadro % 30 === 0) {
      for (const j of js) red?.estado(j.d.id, { vidas: j.vidas, puntos: j.puntos, fuera: j.fuera, nivel: nivel.barrio, espuma: j.espuma, turbo: j.fp.turbo > 0 });
    }
  }

  /* =====================================================================
     EL DOCTOR: llega, suelta su frase y manda refuerzos (dos policías)
     ===================================================================== */
  function aparecerDoctor(t) {
    const vivos = js.filter((j) => !j.fuera && !j.salvo && j.susto <= 0);
    if (!vivos.length) { proximoDoctor = 10; return; }
    const j = vivos[(Math.random() * vivos.length) | 0];
    // un punto libre ~14 m delante del jugador (para que lo vea)
    const frente = new THREE.Vector3(-Math.sin(j.fp.yaw), 0, -Math.cos(j.fp.yaw));
    let pos = null;
    for (let d = 16; d > 6 && !pos; d -= 1.5) {
      for (const lado of [0, 3, -3, 6, -6]) {
        const q = j.fp.pos.clone().addScaledVector(frente, d).add(new THREE.Vector3(-frente.z * lado, 0, frente.x * lado));
        if (!mundo.solidos.some((b) => q.x > b.minX - 0.6 && q.x < b.maxX + 0.6 && q.z > b.minZ - 0.6 && q.z < b.maxZ + 0.6)) { pos = q; break; }
      }
    }
    if (!pos) { proximoDoctor = 8; return; }
    const modelo = crearDoctor();
    compactar(modelo.grupo);
    modelo.grupo.position.set(pos.x, 0, pos.z);
    modelo.grupo.scale.setScalar(1.05);
    scene.add(modelo.grupo);
    // reflector sobre él (entrada de "jefe")
    const luz = luzDoctor;
    luz.position.set(pos.x, 9, pos.z + 2);
    luz.target.position.set(pos.x, 0, pos.z);
    luz.intensity = 30;
    const frase = FRASES_DOCTOR[(Math.random() * FRASES_DOCTOR.length) | 0];
    doctor = { modelo, luz, vida: 7, objetivo: j.fp };
    audio.efecto("doctor", 0.9);
    setTimeout(() => decir(frase), 900);
    for (const o of js) if (!o.fuera) hud.aviso(o.i, "🕴️ EL DOCTOR", `«${frase}»`, 4200);
    // refuerzos
    for (const lado of [-1.6, 1.6]) {
      const q = pos.clone().add(new THREE.Vector3(-frente.z * lado, 0, frente.x * lado));
      if (perseguidores.lista.filter((p) => p.refuerzo).length >= MAX_REFUERZOS) break;   // ya hay muchos
      const nuevo = perseguidores.agregar("policia", q, j.fp);
      nuevo.aturdido = 1.2;          // arrancan después de que él hable
      nuevo.refuerzo = 70;           // segundos antes de irse
    }
    proximoDoctor = 75 + Math.random() * 45;
  }

  function quitarDoctor() {
    if (!doctor) return;
    scene.remove(doctor.modelo.grupo);
    doctor.luz.intensity = 0;
    doctor = null;
  }

  function abrirEstacion() {
    mundo.estacion.abrir();
    estado = "estacion";
    audio.efecto("estacion", 1);
    audio.efecto("nivel", 0.7);
    audio.musica("vallenato_puya");          // ¡a correr con puya!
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
    murmullo.volumen(0);
    audio.pararMusica(1);
    audio.efecto(resultado === "victoria" ? "victoria" : "derrota", 1);
    setTimeout(() => alTerminar({
      resultado,
      nivel: nivelIdx + 1,
      ciudad: nivel.barrio,
      jugadores: js.map((j) => ({ nombre: j.d.nombre, color: j.d.color, puntos: j.puntos, detalle: `🫓 ${j.arepas} arepas · 😱 ${j.sustos} sustos` })),
    }), 1800);
  }

  cargarNivel(Math.max(0, Math.min(NIVELES_ESCAPE.length - 1, nivelInicial)));

  return {
    actualizar,
    get js() { return js; },
    get perseguidores() { return perseguidores; },
    get mundo() { return mundo; },
    get musicos() { return musicos; },
    doctorYa() { proximoDoctor = 0; },          // para probar desde la consola
    get estado() { return estado; },
    arepasPendientes: () => arepas.filter((a) => !a.tomada).map((a) => a.pos),
    destruir() {
      limpiarNivel();
      for (const j of js) j.fp?.destruir();
      corazon.parar();
      jadeo.parar();
      ciudad.parar();
      murmullo.parar();
      scene.fog = null;
      motor.unaVista();
    },
  };
}
