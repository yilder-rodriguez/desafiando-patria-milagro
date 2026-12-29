/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — modos/escape.js
   MODO ESCAPE EN BOGOTÁ (primera persona, pantalla dividida):
   recojan entre todos las arepas del barrio y lleguen a la estación de
   TransMilenio mientras los persiguen. 5 barrios, de día y de noche.
   ===================================================================== */
import * as THREE from "three";
import { crearBogota, crearBus, LIMITE } from "../mundo/bogota.js";
import { ganarLogro } from "../logros.js";
import { crearColeccionable, crearTinto } from "../mundo/objetos.js";
import { NIVELES_ESCAPE } from "../mundo/niveles.js";
import { crearJugadorFP } from "../fp/jugadorFP.js";
import { crearPerseguidores } from "../fp/ia.js";
import { crearTranseuntes, crearTrafico } from "../mundo/npc.js";
import { crearMusicos } from "../mundo/musicos.js";
import { crearEspuma } from "../fp/espuma.js";
import { crearArmas, ARMAS } from "../fp/armas.js";
import { crearDoctor } from "../mundo/personajes.js";
import { AJUSTES, dificultadActual } from "../ajustes.js";
import { monasDelNivel, pegarMona, crearMona3D, totalPegadas, MONAS } from "../album.js";
import { compactar } from "../mundo/humanoide.js";
import { liberar } from "../mundo/liberar.js";


const PREGONES = [
  "¡Lleve el aguacate, a mil!", "¡Arepas, arepas calienticas!", "¡Minutos, minutos a doscientos!",
  "¡Mango biche con sal y limón!", "¡A la orden, veci! ¿Qué va a llevar?", "¡Lleve las empanadas, a dos mil!",
  "¡Obleas, obleas con arequipe!", "¡Tinto, aromática, tinto!",
];
const GRITOS_POLICIA = ["¡Alto ahí!", "¡Quieto, policía!", "¡Deténgase!", "¡Por allá va!", "¡Pare, pare!"];
const MAX_REFUERZOS = 4;
const FRASES_DOCTOR = [
  "¿Creíste que podías desafiar al Estado? Te faltó el formulario de escapatoria.",
  "¡Quieto! Su permiso para correr venció hace cinco segundos.",
  "Orden presidencial: queda suspendida la persecución... durante la hora del tinto.",
  "Esa arepa queda bajo custodia del Estado. Es por seguridad nacional.",
  "¡Refuerzos! Y que alguien traiga el sello, que sin sello no hay captura.",
  "La ley es dura, parcero, pero el trámite para escapar tiene tres pasos.",
  "Queda usted detenido por correr sin radicar la solicitud correspondiente.",
  "Yo no persigo a nadie: coordino una caminata institucional a toda velocidad.",
  "El escape fue aprobado. Le falta una firma, dos copias y llegar a la estación.",
  "¡Alto ahí! Este operativo tiene más vueltas que una fila en ventanilla.",
  "Declaro oficialmente que ese escondite no aparece en el formulario.",
  "No corra, ciudadano: el sistema está cargando su orden de captura.",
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
  let armas = null;
  let reapariciones = [];          // perseguidores noqueados que vuelven después de un rato
  let doctor = null;            // { modelo, vida, habla }
  let proximoDoctor = 55;
  let luzDoctor = null;
  let tintos = [];
  let vozLibre = 0;                 // para que los policías no hablen todos a la vez
  let consejos = [];                // consejos del primer barrio
  let bus = null;                   // el TransMilenio que llega al final
  let monas = [];                   // láminas del álbum escondidas en el barrio
  let cronometro = 0;               // tiempo jugado en este barrio
  let tiempoSalvo = null;           // cuándo llegó el primero a la estación
  const dif = dificultadActual();   // fácil / normal / berraco (se fija al empezar)
  const RECORDS = "patriaMilagro.tiempos";
  const TIPS_CARGA = [
    "💡 Escóndete en una caneca o cabina con X si te vienen pisando los talones",
    "💡 El tejo explota: si caen dos con uno, logro asegurado",
    "💡 Los músicos hacen bailar a los perseguidores: pídeles una canción con X",
    "💡 Un tintico te llena la energía y te da turbo",
    "💡 Las monas brillan morado: hay 3 en cada barrio",
    "💡 Si atrapan a tu parcero, párate en su bandera para rescatarlo",
  ];

  // ambiente sonoro
  const corazon = audio.bucle("latido");
  const jadeo = audio.bucle("respiracion");
  const ciudad = audio.bucle("ciudad");
  const murmullo = audio.bucle("gente");

  /* estado de cada jugador que dura entre niveles */
  const js = jugadores.map((d, i) => ({
    d, i, fp: null, vidas: dif.vidas, puntos: 0, arepas: 0, sustos: 0, monas: 0,
    fuera: false, salvo: false, invencible: 0, susto: 0, cazador: null, flash: 0, sangre: 0,
    arma: 0, municion: ARMAS.map((a) => a.max), recargas: ARMAS.map(() => 0), cadencia: 0, espumazos: 0, noqueados: 0, golpe: 0,
    escondite: null, bandera: null, rescatando: 0, tintos: 0, sustosNivel: 0,
  }));

  /* =====================================================================
     NIVEL
     ===================================================================== */
  function cargarNivel(idx) {
    nivelIdx = idx;
    nivel = NIVELES_ESCAPE[idx];
    limpiarNivel();
    mundo = crearBogota(scene, { estilo: nivel.estilo, hora: nivel.hora, renderer: motor.renderer });
    // la pólvora de diciembre suena a lo lejos, del lado donde estalla
    mundo.alPolvora = (p) => {
      const f = js.find((j) => j.fp && !j.fuera)?.fp;
      if (!f) return;
      const ang = Math.atan2(p.x - f.pos.x, p.z - f.pos.z) - (f.yaw + Math.PI);
      audio.efecto3d("polvora", 0.32, -Math.sin(ang) * 0.8, 0.85 + Math.random() * 0.3);
    };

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
      j.fp = crearJugadorFP({ scene, mundo, color: j.d.color, indice: j.i, audio, noche: mundo.noche, perfil: j.d.perfil });
      j.salvo = false;
      j.susto = 0;
      j.escondite = null;
      j.sustosNivel = 0;
      j.invencible = 4;
      // lado a lado (no uno delante del otro)
      const lado = (j.i - (js.length - 1) / 2) * 1.8;
      let p = inicio.clone().add(new THREE.Vector3(Math.cos(yaw) * lado, 0, -Math.sin(yaw) * lado));
      if (mundo.solidos.some((b) => p.x > b.minX - 0.4 && p.x < b.maxX + 0.4 && p.z > b.minZ - 0.4 && p.z < b.maxZ + 0.4)) p = inicio.clone();
      j.fp.colocar(p, yaw);
      j.fp.modelo.grupo.visible = !j.fuera;
    }
    // la pantalla se parte en tantas vistas como jugadores
    const vistas = motor.dividir(js.map((j) => j.fp.camara));
    // en pantalla dividida cada jugador necesita SU sombra (y su lluvia): se recalculan por vista
    if (vistas.length > 1) {
      if (vistas.length > 2) mundo.sol.shadow.mapSize.set(1024, 1024);
      for (const v of vistas) {
        v.antesDeDibujar = () => {
          mundo.centrarEn(v.camara.position);
          motor.renderer.shadowMap.needsUpdate = mundo.sol.castShadow;
        };
      }
    }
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

    // monas del álbum: lejitos del inicio, para premiar al que explora
    monas = monasDelNivel(idx).map((m) => {
      const p = mundo.puntoLibre(inicio, 55);
      const g = crearMona3D(m);
      g.position.set(p.x, 1.3, p.z);
      scene.add(g);
      return { m, g, pos: p, tomada: false };
    });
    cronometro = 0;
    tiempoSalvo = null;

    // consejos en el primer barrio
    consejos = idx === 0 ? [
      [1.5, "🫓 Sigue la flecha amarilla: lleva a la arepa más cercana"],
      [8, js.some((j) => j.d.fuente === "teclado") ? "🏃 Corre con Shift · 🫧 dispara con E o clic · 🔁 cambia de arma con R o la ruedita" : "🏃 Corre con RT (o empuja el joystick a fondo) · X dispara · RB cambia de arma"],
      [12, "🎯 La cauchera duele más y 💥 el tejo explota: ¡noquéalos!"],
      [16, "☕ Los tintos te llenan la energía y te dan turbo"],
      [24, "🎶 Busca los aros morados: los músicos hacen bailar a los tombos"],
      [34, "📒 Hay 3 monas del álbum escondidas: búscalas por el brillo morado"],
    ] : [];

    // perseguidores, lejos de los jugadores
    perseguidores = crearPerseguidores({
      scene, mundo, tipos: nivel.tipos, dificultad: nivel.dificultad, audio, noche: mundo.noche,
      factorVel: dif.vel, factorVida: dif.vida,
      alDerrotar: (p) => {
        // los de El Doctor no vuelven; los demás regresan en 45 s
        if (!p.refuerzo) reapariciones.push({ tipo: p.tipo, t: 45 });
      },
      alDetectar: (p) => {
        // los policías y el agente gritan cuando te ven
        if ((p.tipo === "policia" || p.tipo === "agente") && vozLibre <= 0 && !doctor) {
          vozLibre = 9 + Math.random() * 6;
          audio.hablar(GRITOS_POLICIA[(Math.random() * GRITOS_POLICIA.length) | 0], { pitch: 1.0, rate: 1.15 });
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
    armas = crearArmas({ scene, mundo, audio });
    reapariciones = [];
    // el reflector de El Doctor existe desde el comienzo (apagado) para que no se trabe al aparecer
    luzDoctor = new THREE.SpotLight(0xfff2d0, 0, 25, 0.45, 0.5, 1.2);
    luzDoctor.position.set(0, -50, 0);
    scene.add(luzDoctor, luzDoctor.target);
    proximoDoctor = (45 + Math.random() * 25) * dif.doctor;

    prepararMapa();
    hud.nivel(`Nivel ${idx + 1} · ${nivel.barrio}`, nivel.frase);
    audio.musicaAleatoria();
    ciudad.volumen(mundo.noche ? 0.15 : 0.35);
    murmullo.volumen(mundo.noche ? 0.06 : 0.22);
    estado = "cuenta";
    reloj = 0;
    ultimaCuenta = null;
    red?.todos({ tipo: "juego", modo: "escape", nivel: nivel.barrio });
  }

  function limpiarNivel() {
    liberar(...arepas.map((a) => a.g), ...tintos.map((tz) => tz.g), ...monas.map((m) => m.g));
    arepas = [];
    tintos = [];
    monas = [];
    for (const j of js) { liberar(j.bandera?.g); j.bandera = null; }
    liberar(bus?.g);
    bus = null;
    gente?.destruir();
    trafico?.destruir();
    musicos?.destruir();
    espuma?.destruir();
    armas?.destruir();
    quitarDoctor();
    if (luzDoctor) { scene.remove(luzDoctor, luzDoctor.target); luzDoctor.dispose(); luzDoctor = null; }
    gente = trafico = musicos = espuma = armas = null;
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
      if (p.estado === "patrulla" || p.derrotado > 0) continue;
      pinta(p.pos.x, p.pos.z, 4.5, p.estado === "persigue" ? "#ff2a2a" : "rgba(255,80,80,.5)");
    }
    for (const o of js) if (!o.fuera && o !== j) pinta(o.fp.pos.x, o.fp.pos.z, 4, o.d.color);
    for (const o of js) if (o.bandera) { pinta(o.bandera.pos.x, o.bandera.pos.z, 6, "#4cff7a"); pinta(o.bandera.pos.x, o.bandera.pos.z, 3.5, o.d.color); }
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
    if (j.susto > 0 || j.fuera || j.salvo) return;
    if (j.invencible > 0 && !j.sacado) return;
    j.sacado = false;
    j.susto = 1.8;
    j.cazador = p;
    j.sustos++;
    j.sustosNivel++;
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
      // deja una BANDERA: si un compañero se queda a su lado 3 s, lo revive
      const g = new THREE.Group();
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
      palo.position.y = 1.3;
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: j.d.color, side: THREE.DoubleSide }));
      tela.position.set(0.47, 2.25, 0);
      const aro = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.2, 32), new THREE.MeshBasicMaterial({ color: 0x4cff7a, transparent: true, opacity: 0.5 }));
      aro.rotation.x = -Math.PI / 2;
      aro.position.y = 0.25;
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 20, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x4cff7a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      haz.position.y = 10;
      g.add(palo, tela, aro, haz);
      g.position.set(j.fp.pos.x, 0, j.fp.pos.z);
      scene.add(g);
      j.bandera = { g, tela, pos: j.fp.pos.clone().setY(0), progreso: 0 };
      hud.aviso(j.i, "ELIMINADO", "Un compañero te puede rescatar en tu bandera 🚩", 3500);
      for (const o of js) if (o !== j && !o.fuera && !o.salvo) hud.flotante(o.i, `🚩 ¡Atraparon a ${j.d.nombre}! Ve a su bandera para rescatarlo`);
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
    if (estado === "cargando") return;         // armando el siguiente barrio
    reloj += dt;
    cuadro++;
    if (estado === "jugando" || estado === "estacion") cronometro += dt;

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
      if (nivelIdx + 1 < NIVELES_ESCAPE.length) pasarAlSiguiente();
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
        j.fp.brazos.visible = false;          // el dron no tiene manos
        continue;
      }
      if (j.salvo) {
        j.fp.camara.position.set(mundo.salida.x - 1.2, 1.7, mundo.salida.z);
        j.fp.camara.rotation.set(-0.1, Math.PI / 2 + Math.sin(t * 0.4) * 0.6, 0);
        j.fp.brazos.visible = false;
        continue;
      }
      if (estado === "cuenta") {
        j.fp.quieto = true;
        j.fp.actualizar(dt, c, t);
        j.fp.quieto = false;
        continue;
      }
      if (j.escondite) {
        // ESCONDIDO: puedes mirar por la rendija, pero no moverte
        const e = j.escondite;
        j.fp.quieto = true;
        j.fp.actualizar(dt, c, t);
        j.fp.quieto = false;
        j.fp.pos.set(e.pos.x, 0, e.pos.z);
        j.fp.brazos.visible = false;
        // La caneca es una caja sólida; dejar la cámara en su centro la metía
        // dentro de la geometría. La ponemos frente a la salida y miramos afuera.
        const distanciaVista = e.tipo === "caneca" ? 0.95 : 0.35;
        j.fp.camara.position.set(e.pos.x + Math.sin(e.rumbo) * distanciaVista, e.tipo === "caneca" ? 1.25 : 1.6, e.pos.z + Math.cos(e.rumbo) * distanciaVista);
        if (e.tipo === "caneca") j.fp.camara.rotation.set(0, e.rumbo + Math.PI, 0);
        j.fp.energia = Math.min(1, j.fp.energia + dt * 0.15);
        recargar(j, dt);
        // ¿te vieron entrar? ese perseguidor viene a sacarte…
        const p = e.descubierto;
        if (p && lista().includes(p) && p.aturdido <= 0) {
          p.estado = "busca";
          p.ultimoVisto = e.pos.clone();
          if (Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < 2.2) {
            salirEscondite(j);
            hud.aviso(j.i, "¡TE VIERON ENTRAR!", "", 1200);
            j.sacado = true;
            atrapar(j, p);
            continue;
          }
        }
        if (c.oprimio("x") || c.oprimio("a") || c.oprimio("b") || Math.hypot(c.movimiento.x, c.movimiento.y) > 0.9) salirEscondite(j);
        continue;
      }
      j.fp.actualizar(dt, c, t);
      j.invencible = Math.max(0, j.invencible - dt);
      // la lata se recarga sola
      recargar(j, dt);
      j.golpe = Math.max(0, j.golpe - dt);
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

      // ¿hay un escondite al lado?
      let cercano = null;
      for (const e of mundo.escondites) {
        if (e.ocupado) continue;
        if (Math.hypot(e.pos.x - j.fp.pos.x, e.pos.z - j.fp.pos.z) < 1.9) { cercano = e; break; }
      }
      if (cercano && j.avisoEsc !== cercano) {
        j.avisoEsc = cercano;
        hud.flotante(j.i, cercano.tipo === "caneca" ? "🗑️ X: ¡métete a la caneca!" : "📞 X: ¡escóndete en la cabina!");
      }
      if (!cercano) j.avisoEsc = null;

      // X: disparar ESPUMA DE CARNAVAL (si lo dejas oprimido sale chorro seguido)
      if (j.pidioCancion) { if (!c.sostiene("x")) j.pidioCancion = false; }   // ese X fue para el músico
      else if (cercano && c.oprimio("x")) { entrarEscondite(j, cercano); j.pidioCancion = true; continue; }
      else {
        // cambiar de arma: RB / ruedita / cruceta (↑ espuma, ↓ cauchera, ← tejo, → la siguiente)
        let nueva = j.arma;
        if (c.oprimio("rb") || c.oprimio("der")) nueva = (j.arma + 1) % ARMAS.length;
        if (c.oprimio("arriba")) nueva = 0;
        if (c.oprimio("abajo")) nueva = 1;
        if (c.oprimio("izq")) nueva = 2;
        if (nueva !== j.arma) {
          j.arma = nueva;
          j.fp.ponerArma(ARMAS[nueva].id);
          audio.efecto("linterna", 0.5, 0.8);
          hud.flotante(j.i, `${ARMAS[nueva].icono} ${ARMAS[nueva].nombre}`);
        }
        const arma = ARMAS[j.arma];
        const quiere = arma.id === "tejo" ? c.oprimio("x") : c.sostiene("x");      // el tejo se tira de a uno
        if (quiere && j.cadencia <= 0) {
          if (j.municion[j.arma] > 0) {
            j.municion[j.arma]--;
            j.cadencia = arma.cadencia;
            j.fp.retroceso = arma.id === "espuma" ? 1 : 1.6;
            if (arma.id === "espuma") espuma.disparar(j.fp);
            else armas.disparar(j.fp, arma.id);
            if (c.oprimio("x")) red?.vibrar(j.d.id, arma.id === "tejo" ? 60 : 25);
          } else if (c.oprimio("x")) {
            hud.flotante(j.i, `${arma.icono} ¡Sin munición! Se recarga sola · RB cambia de arma`);
            j.cadencia = 0.6;
          }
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
          if (++j.tintos >= 5) ganarLogro("tintiadicto", j.d.nombre);
          audio.efecto("arepa", 0.7, 0.8);
          red?.vibrar(j.d.id, 60);
          hud.flotante(j.i, "☕ ¡Tintico! Energía al máximo y turbo 7 s");
        }
      }

      // ¡una mona del álbum!
      for (const mo of monas) {
        if (mo.tomada || Math.hypot(mo.pos.x - j.fp.pos.x, mo.pos.z - j.fp.pos.z) > 1.6) continue;
        mo.tomada = true;
        scene.remove(mo.g);
        j.monas++;
        const nueva = pegarMona(mo.m.id);
        j.puntos += nueva ? 250 : 100;
        audio.efecto("mona", 0.9);
        red?.vibrar(j.d.id, 80);
        hud.aviso(j.i, `${mo.m.icono} ${nueva ? "¡MONA NUEVA!" : "¡Repetida!"}`, `${mo.m.nombre} · álbum ${totalPegadas()}/${MONAS.length} · +${nueva ? 250 : 100}`, 2600);
        ganarLogro("primeramona", j.d.nombre);
        if (totalPegadas() === MONAS.length) ganarLogro("albumlleno", j.d.nombre);
      }

      // ¿llegó a la estación?
      if (mundo.estacion.abierta && Math.abs(j.fp.pos.x - (mundo.salida.x - 3)) < 3.2 && Math.abs(j.fp.pos.z - mundo.salida.z) < 7.5) {
        j.salvo = true;
        if (tiempoSalvo === null) tiempoSalvo = cronometro;
        j.puntos += 500 + j.vidas * 100;
        j.fp.modelo.grupo.visible = false;
        audio.efecto("estacion", 0.9);
        hud.aviso(j.i, "¡A SALVO!", "Te subiste al TransMilenio 🚌", 3500);
        ganarLogro("primeraruta", j.d.nombre);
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
    espuma?.actualizar(dt, perseguidores.lista.filter((p) => p.derrotado <= 0), gente?.gente, (p, fp) => {
      const j = js.find((o) => o.fp === fp);
      if (golpear(p, j, ARMAS[0].dano, "espuma")) return;
      p.golpes = (p.golpes || 0) + 1;
      p.ultimoGolpe = t;
      const fuerte = p.golpes >= 3;                 // 3 espumazos seguidos = queda ciego más rato
      p.aturdido = Math.max(p.aturdido, fuerte ? 5 : 1.6);
      p.baila = false;
      p.embestida = 0;
      if (fuerte) p.golpes = 0;
      audio.efecto("plop", 0.7, 0.9 + Math.random() * 0.2);
      if (j) {
        ganarLogro("carnavalero", j.d.nombre);
        if (fuerte) ganarLogro("ciego", j.d.nombre);
        if (p.refuerzo) ganarLogro("doctor", j.d.nombre);
        j.puntos += fuerte ? 75 : 25;
        j.espumazos++;
        hud.flotante(j.i, fuerte ? `🫧 ¡ESPUMADO! ${p.cfg.nombre} no ve nada` : "🫧 ¡Espumazo! +25");
      }
    });
    for (const p of perseguidores.lista) if (p.golpes && t - (p.ultimoGolpe || 0) > 4) p.golpes = 0;

    /* --- cauchera y tejo --- */
    armas?.actualizar(dt, perseguidores.lista, gente?.gente,
      (p, fp, dano, tipo, empujon) => {
        const j = js.find((o) => o.fp === fp);
        if (!golpear(p, j, dano, tipo, empujon)) {
          p.aturdido = Math.max(p.aturdido, 0.35);          // se frena un instante
          if (j) hud.flotante(j.i, `🎯 ¡Pum! -${dano}`);
        }
      },
      (pos, fp) => {
        // ¡PUM! el tejo explota: daño en área según la distancia
        const j = js.find((o) => o.fp === fp);
        let noqueos = 0;
        for (const p of [...perseguidores.lista]) {
          if (p.derrotado > 0) continue;
          const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z);
          if (d > 5) continue;
          const empujon = new THREE.Vector3(p.pos.x - pos.x, 0, p.pos.z - pos.z).normalize().multiplyScalar(1.6 * (1 - d / 5));
          p.aturdido = Math.max(p.aturdido, 1.2);
          if (golpear(p, j, Math.round(ARMAS[2].dano * (1 - d / 6)), "tejo", empujon)) noqueos++;
        }
        if (noqueos >= 2 && j) ganarLogro("tejista", j.d.nombre);
        // a los jugadores cerca los sacude (no les quita vida) y la gente sale corriendo
        for (const o of js) {
          if (o.fuera || o.salvo) continue;
          const d = o.fp.pos.distanceTo(pos);
          if (d < 4) { o.fp.temblor = 0.4; o.fp.energia = Math.max(0, o.fp.energia - 0.25); o.flash = 0.4; }
          else if (d < 25) o.fp.temblor = Math.max(o.fp.temblor, 0.15 * (1 - d / 25));
        }
        for (const g of gente?.gente || []) if (Math.hypot(g.pos.x - pos.x, g.pos.z - pos.z) < 12) g.miedo = 4;
        // ¡si le cae cerca a El Doctor, sale corriendo!
        if (doctor && doctor.vida > 1 && doctor.modelo.grupo.position.distanceTo(pos) < 6) {
          doctor.vida = 0.8;
          audio.hablar("¡Esto no se queda así!", { pitch: 0.7, rate: 1.1 });
          if (j) { j.puntos += 300; hud.aviso(j.i, "🕴️ ¡EL DOCTOR HUYÓ!", "+300", 2200); ganarLogro("sindoctor", j.d.nombre); }
        }
      });

    /* --- los noqueados vuelven después de un rato (lejos de ustedes) --- */
    for (let k = reapariciones.length - 1; k >= 0; k--) {
      const r = reapariciones[k];
      r.t -= dt;
      if (r.t > 0) continue;
      reapariciones.splice(k, 1);
      const cerca = js.find((j) => !j.fuera && !j.salvo) || js[0];
      let q = mundo.puntoLibre(cerca.fp.pos, 50);
      for (let n = 0; n < 20 && q.distanceTo(cerca.fp.pos) > 110; n++) q = mundo.puntoLibre(cerca.fp.pos, 50);
      perseguidores.agregar(r.tipo, q);
    }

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
    for (const mo of monas) {
      if (mo.tomada) continue;
      mo.g.userData.lamina.rotation.y += dt * 2.2;
      mo.g.userData.aro.rotation.set(Math.PI / 2 + Math.sin(t * 1.7) * 0.3, 0, t);
      mo.g.position.y = 1.3 + Math.sin(t * 2 + mo.pos.z) * 0.15;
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

    /* --- rescates: quedarse 3 s junto a la bandera de un compañero --- */
    for (const o of js) o.rescatando = 0;
    for (const j of js) {
      const b = j.bandera;
      if (!b) continue;
      b.tela.rotation.y = Math.sin(t * 3) * 0.3;
      let rescatador = null;
      for (const o of js) {
        if (o === j || o.fuera || o.salvo || o.escondite || o.susto > 0) continue;
        if (Math.hypot(o.fp.pos.x - b.pos.x, o.fp.pos.z - b.pos.z) < 2.2) { rescatador = o; break; }
      }
      b.progreso = rescatador ? b.progreso + dt / 3 : Math.max(0, b.progreso - dt * 0.5);
      if (rescatador) rescatador.rescatando = Math.min(1, b.progreso);
      if (b.progreso >= 1) {
        liberar(b.g);
        j.bandera = null;
        j.fuera = false;
        j.vidas = 1;
        j.invencible = 3;
        j.fp.colocar(b.pos.clone().add(new THREE.Vector3(0.8, 0, 0.8)), j.fp.yaw);
        j.fp.modelo.grupo.visible = true;
        rescatador.puntos += 200;
        audio.efecto("nivel", 0.8);
        hud.aviso(j.i, "¡TE RESCATARON!", `${rescatador.d.nombre} es un parcero 🤝`, 2500);
        hud.aviso(rescatador.i, "¡RESCATE!", `${j.d.nombre} vuelve con 1 vida`, 2500);
        red?.vibrar(j.d.id, [80, 50, 80]);
        ganarLogro("parcero", rescatador.d.nombre);
      }
    }

    /* --- vendedores que pregonan cuando pasas cerca --- */
    for (const v of mundo.vendedores) {
      v.pregon = (v.pregon || Math.random() * 10) - dt;
      if (v.pregon > 0 || vozLibre > 0 || doctor) continue;
      if (js.some((j) => !j.fuera && !j.salvo && Math.hypot(j.fp.pos.x - v.x, j.fp.pos.z - v.z) < 7)) {
        audio.hablar(PREGONES[(Math.random() * PREGONES.length) | 0], { pitch: 1.1 + Math.random() * 0.3, rate: 1.1 });
        v.pregon = 30;
        vozLibre = 6;
      }
    }

    /* --- el TransMilenio llega a recogerlos --- */
    if (bus) {
      bus.t += dt;
      const k = Math.min(1, bus.t / 4);
      const suave = 1 - Math.pow(1 - k, 3);          // frena suavecito al llegar
      bus.g.position.set(mundo.salida.x - 6.2, 0, mundo.salida.z + 75 * (1 - suave));
      for (const j of js) {
        if (!j.salvo) continue;
        j.fp.camara.position.set(mundo.salida.x - 1.8, 1.7, mundo.salida.z - 3);
        j.fp.camara.lookAt(bus.g.position.x, 2, bus.g.position.z + 4);
      }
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
      if (j.escondite) objetivo = "🤫 Escondido · X o muévete para salir";
      else if (!j.fuera && !j.salvo) {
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
        armas: j.fuera || j.salvo ? null : ARMAS.map((a, k) => ({ icono: a.icono, n: j.municion[k], activa: k === j.arma })),
        golpe: j.golpe,
        linterna: j.fp.linternaOn, atras: j.fp.mirandoAtras,
        peligro: j.fuera || j.salvo ? 0 : j.peligro, flash: j.flash, sangre: j.sangre,
        fuera: j.fuera, salvo: j.salvo, escondido: Boolean(j.escondite), rescate: j.rescatando,
      });
      if ((cuadro + j.i) % 3 === 0 && !j.fuera) dibujarMapa(j.i, j);
    }
    if (cuadro % 30 === 0) {
      for (const j of js) red?.estado(j.d.id, { vidas: j.vidas, puntos: j.puntos, fuera: j.fuera, nivel: nivel.barrio, arma: ARMAS[j.arma].icono, municion: j.municion[j.arma], turbo: j.fp.turbo > 0 });
    }
  }

  /* =====================================================================
     ARMAS: recarga y golpes
     ===================================================================== */
  function recargar(j, dt) {
    ARMAS.forEach((a, k) => {
      if (j.municion[k] >= a.max) { j.recargas[k] = 0; return; }
      j.recargas[k] += dt;
      if (j.recargas[k] >= a.recarga) { j.recargas[k] = 0; j.municion[k]++; }
    });
  }
  /** le hace daño a un perseguidor; devuelve true si lo noqueó */
  function golpear(p, j, dano, tipo, empujon) {
    if (!p || p.derrotado > 0) return false;
    if (j) j.golpe = 0.18;                       // marquita roja en la mira
    audio.efecto(tipo === "espuma" ? "plop" : "golpe", 0.7, 0.9 + Math.random() * 0.2);
    const ko = perseguidores.danar(p, dano, j?.fp, empujon);
    if (ko) {
      audio.efecto("noqueo", 0.9);
      const leyenda = ["llorona", "patasola", "mohan", "sombreron"].includes(p.tipo);
      const pts = p.tipo === "toro" || leyenda ? 300 : 150;
      if (j) {
        j.puntos += pts;
        j.noqueados++;
        hud.aviso(j.i, "💫 ¡NOQUEADO!", `${p.cfg.nombre} · +${pts}`, 1800);
        red?.vibrar(j.d.id, [60, 40, 120]);
        if (j.noqueados >= 10) ganarLogro("cazador", j.d.nombre);
        if (p.refuerzo) ganarLogro("doctor", j.d.nombre);
      }
      if (leyenda && vozLibre <= 0) { audio.hablar({ llorona: "¡Ay, mis hijos!", patasola: "¡Grrr, ya volveré!", mohan: "¡Me las pagarán!", sombreron: "Esto no ha terminado…" }[p.tipo], { pitch: 0.5, rate: 0.9 }); vozLibre = 5; }
      else if ((p.tipo === "policia" || p.tipo === "agente") && vozLibre <= 0) { audio.hablar("¡Ay, me noquearon!", { pitch: 1.1, rate: 1.2 }); vozLibre = 5; }
    }
    return ko;
  }

  /* =====================================================================
     ESCONDITES
     ===================================================================== */
  const lista = () => perseguidores.lista;
  function entrarEscondite(j, e) {
    e.ocupado = j;
    e.descubierto = null;
    j.escondite = e;
    j.fp.modelo.grupo.visible = false;
    j.fp.vel.set(0, 0, 0);
    audio.efecto("aterrizaje", 0.5, 1.3);
    // si un perseguidor te estaba viendo de cerca, sabe dónde te metiste
    let cerca = Infinity;
    for (const p of lista()) {
      const d = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
      cerca = Math.min(cerca, d);
      if (p.estado === "persigue" && p.objetivo === j.fp && d < 9 && p.aturdido <= 0) e.descubierto = p;
    }
    if (!e.descubierto && cerca < 10) ganarLogro("invisible", j.d.nombre);
    hud.aviso(j.i, e.tipo === "caneca" ? "🗑️ ESCONDIDO" : "📞 ESCONDIDO", e.descubierto ? "…pero creo que te vieron 😬" : "No hagas ruido…", 1800);
  }
  function salirEscondite(j) {
    const e = j.escondite;
    if (!e) return;
    e.ocupado = null;
    e.descubierto = null;
    j.escondite = null;
    // sale por donde haya espacio (puede haber un carro parqueado al frente)
    let fuera = e.salida.clone();
    const libre = (q) => !mundo.solidos.some((b) => q.x > b.minX - 0.4 && q.x < b.maxX + 0.4 && q.z > b.minZ - 0.4 && q.z < b.maxZ + 0.4);
    if (!libre(fuera)) {
      for (let a = 0; a < 8; a++) {
        const q = e.pos.clone().add(new THREE.Vector3(Math.sin(a * Math.PI / 4) * 1.5, 0, Math.cos(a * Math.PI / 4) * 1.5));
        if (libre(q)) { fuera = q; break; }
      }
    }
    j.fp.colocar(fuera, e.rumbo + Math.PI);
    j.fp.modelo.grupo.visible = true;
    j.pidioCancion = true;            // que el mismo X no dispare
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
    setTimeout(() => audio.hablar(frase, { pitch: 0.72, rate: 0.95 }), 900);
    for (const o of js) if (!o.fuera) hud.aviso(o.i, "🕴️ EL DOCTOR · PARODIA", `Voz sintética ficticia: «${frase}»`, 5200);
    // refuerzos
    for (const lado of [-1.6, 1.6]) {
      const q = pos.clone().add(new THREE.Vector3(-frente.z * lado, 0, frente.x * lado));
      if (perseguidores.lista.filter((p) => p.refuerzo).length >= MAX_REFUERZOS) break;   // ya hay muchos
      const nuevo = perseguidores.agregar("policia", q, j.fp);
      nuevo.aturdido = 1.2;          // arrancan después de que él hable
      nuevo.refuerzo = 70;           // segundos antes de irse
    }
    proximoDoctor = (75 + Math.random() * 45) * dif.doctor;
  }

  function quitarDoctor() {
    if (!doctor) return;
    liberar(doctor.modelo.grupo);
    doctor.luz.intensity = 0;
    doctor = null;
  }

  function abrirEstacion() {
    mundo.estacion.abrir();
    estado = "estacion";
    audio.efecto("estacion", 1);
    audio.efecto("nivel", 0.7);
    audio.musicaAleatoria();                  // otra pista original al abrir la estación
    hud.mensaje("¡LA ESTACIÓN ESTÁ ABIERTA!", "Sigan la flecha y la luz verde. Ellos ahora corren más…", 4000);
    for (const p of perseguidores.lista) {
      p.cfg = { ...p.cfg, persigue: p.cfg.persigue * 1.12, vista: p.cfg.vista * 1.3 };
    }
  }

  function superarNivel() {
    estado = "superado";
    reloj = 0;
    for (const j of js) if (j.salvo && j.sustosNivel === 0) ganarLogro("nimevieron", j.d.nombre);
    // ¡llega el bus rojo!
    const g = crearBus();
    g.position.set(mundo.salida.x - 6.2, 0, mundo.salida.z + 75);
    g.rotation.y = Math.PI;
    scene.add(g);
    bus = { g, t: 0 };
    audio.efecto3d("bocina", 0.7, 0, 0.8);
    audio.efecto("victoria", 0.8);
    for (const j of js) if (j.salvo && j.vidas < Math.max(5, dif.vidas)) j.vidas++;
    // récord de tiempo del barrio
    let lineaTiempo = "";
    if (tiempoSalvo !== null) {
      let records = {};
      try { records = JSON.parse(localStorage.getItem(RECORDS) || "{}"); } catch { /* */ }
      const antes = records[nivelIdx];
      const nuevo = !antes || tiempoSalvo < antes;
      if (nuevo) {
        records[nivelIdx] = tiempoSalvo;
        try { localStorage.setItem(RECORDS, JSON.stringify(records)); } catch { /* */ }
      }
      lineaTiempo = `⏱️ ${reloj2(tiempoSalvo)}${nuevo ? (antes ? " · ¡NUEVO RÉCORD!" : "") : ` · récord ${reloj2(antes)}`}`;
    }
    // los eliminados vuelven con 1 vida en el siguiente barrio (para que nadie se aburra)
    for (const j of js) if (j.fuera) { j.fuera = false; j.vidas = 1; }
    const sig = NIVELES_ESCAPE[nivelIdx + 1];
    hud.mensaje("¡ESCAPARON!", `${lineaTiempo ? lineaTiempo + " · " : ""}${sig ? `+1 vida · Siguiente: ${sig.barrio}` : "¡Sobrevivieron a toda Bogotá!"}`, 4500);
  }

  const cuantos = (n, palabra) => `${n} ${palabra}${n === 1 ? "" : "s"}`;
  const reloj2 = (seg) => `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, "0")}`;

  /** pantalla de "cargando el siguiente barrio" mientras se arma la ciudad */
  function pasarAlSiguiente() {
    estado = "cargando";
    const sig = NIVELES_ESCAPE[nivelIdx + 1];
    const caja = document.getElementById("cargandoBarrio");
    if (caja) {
      caja.querySelector("h2").textContent = `Nivel ${nivelIdx + 2} · ${sig.barrio}`;
      caja.querySelector("p").textContent = sig.frase || "";
      caja.querySelector("small").textContent = TIPS_CARGA[(Math.random() * TIPS_CARGA.length) | 0];
      caja.classList.remove("oculto");
    }
    // dos cuadros para que el navegador alcance a pintar la pantalla de carga
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try { cargarNivel(nivelIdx + 1); } finally { caja?.classList.add("oculto"); }
    }));
  }

  function terminar(resultado) {
    if (estado === "fin") return;
    estado = "fin";
    if (resultado === "victoria") ganarLogro("berraco");
    corazon.volumen(0);
    jadeo.volumen(0);
    murmullo.volumen(0);
    audio.pararMusica(1);
    audio.efecto(resultado === "victoria" ? "victoria" : "derrota", 1);
    setTimeout(() => alTerminar({
      resultado,
      nivel: nivelIdx + 1,
      ciudad: nivel.barrio,
      jugadores: js.map((j) => ({ nombre: j.d.nombre, color: j.d.color, puntos: j.puntos, detalle: [
        `🫓 ${cuantos(j.arepas, "arepa")}`, `💫 ${cuantos(j.noqueados, "noqueado")}`,
        `📒 ${cuantos(j.monas, "mona")}`, `😱 ${cuantos(j.sustos, "susto")}`,
      ].join(" · ") })),
      dificultad: `${dif.icono} ${dif.nombre}`,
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
    monasPendientes: () => monas.filter((m) => !m.tomada).map((m) => m.pos),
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
