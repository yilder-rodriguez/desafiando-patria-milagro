/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — main.js
   Director del juego: portada → sala (QR + jugadores) → juego → resultados.
   ===================================================================== */
import * as THREE from "three";
import { crearMotor } from "./motor.js";
import { crearAudio } from "./audio.js";
import { crearHud } from "./hud.js";
import { Control, teclaInicio, mandosConectados, mandoOprimioA } from "./entrada.js";
import { conectarPantalla, direccionControl } from "./red.js";
import { crearModoEscape } from "./modos/escape.js";
import { NIVELES_ESCAPE } from "./mundo/niveles.js";
import { montarPanelAjustes, montarDificultad, alCambiarAjustes, guardarAjustes, AJUSTES } from "./ajustes.js";
import { pintarLogros } from "./logros.js";
import { pintarAlbum } from "./album.js";
import {
  crearJugador, crearAgenteTransito, crearPerro, crearToro,
  crearLlorona, crearPatasola, crearSombreron, crearPolicia, crearDoctor, mat,
} from "./mundo/personajes.js";

const $ = (s) => document.querySelector(s);
const COLORES = ["#ffd23f", "#2f80ed", "#e23b4e", "#2fbf6b"];
const ICONOS = { celular: "📱", teclado: "⌨️🖱️", mando: "🎮" };

const motor = crearMotor($("#lienzo"));
window.__motor = motor;      // para depurar desde la consola (dibujos, triángulos…)
const audio = crearAudio();
const hud = crearHud();
let red = null;
let pantalla = "portada";       // portada | sala | juego | resultados
let nivelInicial = Math.min(NIVELES_ESCAPE.length, Math.max(1, Number(new URLSearchParams(location.search).get("nivel")) || 1)) - 1;
let juego = null;
let vitrina = null;

/* jugadores: puesto 0..3 → { id, nombre, color, fuente, control } */
const jugadores = new Map();

/* =====================================================================
   VITRINA 3D DE LA PORTADA (personajes desfilando)
   ===================================================================== */
function crearVitrina() {
  const { scene } = motor;
  const camera = motor.camaraMenu;
  motor.unaVista(camera);
  const g = new THREE.Group();
  scene.add(g);
  scene.background = new THREE.Color("#0d1530");
  scene.fog = new THREE.Fog("#0d1530", 18, 45);
  const sol = new THREE.DirectionalLight(0xfff0d8, 2.2);
  sol.position.set(5, 10, 7);
  sol.castShadow = true;
  g.add(sol, new THREE.HemisphereLight(0xbfd4ff, 0x3a2a1a, 1.4));
  // reflector sobre el jugador del centro
  const foco = new THREE.SpotLight(0xffe2a0, 40, 20, 0.35, 0.6, 1);
  foco.position.set(0, 9, 5);
  foco.target.position.set(0, 0, 1.5);
  g.add(foco, foco.target);
  const piso = new THREE.Mesh(new THREE.CircleGeometry(30, 48), mat("#2a3a2a"));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  g.add(piso);
  // franjas de la bandera en el piso
  ["#ffd23f", "#2f80ed", "#e23b4e"].forEach((c, i) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(40, i === 0 ? 2 : 1), mat(c));
    f.rotation.x = -Math.PI / 2;
    f.position.set(0, 0.01 + i * 0.001, 4.5 + (i === 0 ? 0 : i === 1 ? 1.5 : 2.5));
    g.add(f);
  });
  const fila = [crearPolicia(), crearToro(), crearLlorona(), crearAgenteTransito(), crearJugador("#ffd23f"), crearDoctor(), crearPatasola(), crearPerro(), crearSombreron()];
  fila.forEach((p, i) => {
    p.grupo.position.set((i - 4) * 2.3, 0, i === 4 ? 1.5 : -1);
    p.grupo.traverse((o) => (o.castShadow = true));
    g.add(p.grupo);
  });
  return {
    actualizar(dt, t) {
      fila.forEach((p, i) => {
        p.animar(t + i, 0.6, "corre");
        p.grupo.rotation.y = Math.sin(t * 0.6 + i) * 0.5;
        if (p.salta) p.grupo.userData.yBase = 0;
      });
      camera.position.set(Math.sin(t * 0.15) * 3, 1.6, 9.5);
      camera.lookAt(0, 3.1, 0);         // mira arriba: los personajes quedan debajo del título
    },
    destruir() { scene.remove(g); },
  };
}

/** bucle mientras estamos en portada/sala: vitrina + mandos que se unen */
function menu(dt, t) {
  vitrina?.actualizar(dt, t);
  if (pantalla === "portada" && (teclaInicio() || mandosConectados().some(mandoOprimioA))) irASala();
  if (pantalla === "sala") {
    // un mando de Xbox/PlayStation se une oprimiendo A
    for (const idx of mandosConectados()) {
      const ya = [...jugadores.values()].some((j) => j.fuente === "mando" && j.control.indiceMando === idx);
      if (!ya && mandoOprimioA(idx) && t - (menu.ultimo || 0) > 0.6) {
        menu.ultimo = t;
        const i = puestoLibre();
        if (i === null) break;
        jugadores.set(i, { id: i, nombre: `Mando ${idx + 1}`, color: COLORES[i], fuente: "mando", control: new Control("mando", idx) });
        audio.efecto("unirse", 0.8);
        pintarPuestos();
      }
    }
    // START del mando o del celular arranca
    for (const j of jugadores.values()) {
      j.control.actualizar(dt);
      if (j.fuente !== "teclado" && j.control.oprimio("start") && t > 1) empezar();
    }
  }
}

/* =====================================================================
   ARRANQUE
   ===================================================================== */
async function iniciar() {
  // versión publicada (para saber si Render ya tiene lo último)
  fetch("/api/salud", { cache: "no-store" }).then((r) => r.json()).then((d) => {
    const revision = d.commit ? ` · ${d.commit}` : "";
    $("#version").textContent = `v${d.version}${revision}`;
  }).catch(() => {});
  vitrina = crearVitrina();
  motor.usar(menu);
  await audio.cargar((v) => {
    $("#cargaBarra").style.transform = `scaleX(${v})`;
  });
  $("#portada").classList.add("lista");

  red = conectarPantalla({
    alSala: async (codigo) => {
      $("#codigoSala").textContent = codigo;
      const url = await direccionControl(codigo);
      $("#linkControl").textContent = url.replace(/^https?:\/\//, "");
      dibujarQR(url);
    },
    alEntrar: ({ jugador, nombre, color }) => {
      if (pantalla === "juego") return;
      if (jugadores.has(jugador)) {
        // el puesto lo tenía un teclado o mando: se corre a otro
        const otro = jugadores.get(jugador);
        const libre = puestoLibre();
        jugadores.delete(jugador);
        if (libre !== null && libre !== jugador) jugadores.set(libre, { ...otro, id: libre, color: COLORES[libre] });
      }
      const control = new Control("celular");
      jugadores.set(jugador, { id: jugador, nombre, color, fuente: "celular", control });
      audio.efecto("unirse", 0.8);
      pintarPuestos();
    },
    alSalir: (jugador) => {
      // si se cae en pleno juego, se suelta todo (si no, se quedaría corriendo solo)
      if (pantalla === "juego") jugadores.get(jugador)?.control.recibir({ lx: 0, ly: 0, rx: 0, ry: 0, btn: 0 });
      if (jugadores.get(jugador)?.fuente === "celular" && pantalla !== "juego") {
        jugadores.delete(jugador);
        pintarPuestos();
      }
    },
    alInput: (d) => jugadores.get(d.jugador)?.control.recibir(d),
    alComando: (d) => {
      if (d.tipo === "empezar" && (pantalla === "sala" || pantalla === "resultados")) empezar();
      if (d.tipo === "pausa" && pantalla === "juego") alternarPausa();
      if (d.tipo === "perfil" && jugadores.has(d.jugador)) {
        const ok = (v, lista) => (lista.includes(v) ? v : lista[0]);
        jugadores.get(d.jugador).perfil = {
          sombrero: ok(d.sombrero, ["vueltiao", "gorra", "llanero", "ninguno"]),
          camiseta: ok(d.camiseta, ["seleccion", "color", "blanca", "negra"]),
        };
      }
    },
    alError: (msg) => {
      $("#avisoRed").textContent = msg;
      $("#avisoRed").hidden = false;
    },
  });
}

/* =====================================================================
   SALA: QR, código y jugadores
   ===================================================================== */
function irASala() {
  if (pantalla !== "portada" && pantalla !== "resultados") return;
  pintarLogros($("#logrosSala"));
  pintarAlbum($("#albumSala"));
  // Reanudar y arrancar la música en la misma activación del botón/tecla.
  // Si se espera el Promise de resume(), algunos navegadores pierden el gesto.
  void audio.desbloquear();
  pantalla = "sala";
  $("#portada").classList.add("oculto");
  $("#resultados").classList.add("oculto");
  $("#sala").classList.remove("oculto");
  audio.efecto("clic", 0.7);
  audio.musicaAleatoria();
  pintarPuestos();
}

function dibujarQR(url) {
  if (typeof window.qrcode !== "function") return;
  const qr = window.qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const c = $("#qr");
  const celda = 6;
  c.width = c.height = (n + 4) * celda;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#0d1530";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + 2) * celda, (y + 2) * celda, celda, celda);
}

function puestoLibre() {
  // los celulares usan el puesto que les da el servidor (0..3), los demás buscan desde el final
  for (let i = 3; i >= 0; i--) if (!jugadores.has(i)) return i;
  return null;
}

function agregarTeclado() {
  for (const j of jugadores.values()) if (j.fuente === "teclado") { jugadores.delete(j.id); pintarPuestos(); return; }
  const i = puestoLibre();
  if (i === null) return;
  jugadores.set(i, { id: i, nombre: "Teclado + mouse", color: COLORES[i], fuente: "teclado", control: new Control("teclado") });
  audio.efecto("unirse", 0.8);
  pintarPuestos();
}

function pintarPuestos() {
  const lista = $("#puestos");
  lista.replaceChildren();
  for (let i = 0; i < 4; i++) {
    const j = jugadores.get(i);
    const li = document.createElement("li");
    li.className = `puesto ${j ? "lleno" : ""}`;
    li.style.setProperty("--color", j?.color || COLORES[i]);
    li.innerHTML = `<span class="puesto__num">P${i + 1}</span><span class="puesto__nombre"></span><span class="puesto__fuente"></span>`;
    li.querySelector(".puesto__nombre").textContent = j ? j.nombre : "Esperando…";
    li.querySelector(".puesto__fuente").textContent = j ? ICONOS[j.fuente] : "";
    lista.appendChild(li);
  }
  $("#btnEmpezar").disabled = jugadores.size === 0;
  $("#btnTeclado").classList.toggle("activo", [...jugadores.values()].some((j) => j.fuente === "teclado"));
  $("#avisoMando").textContent = mandosConectados().length ? "🎮 Mando detectado: oprime A para unirte" : "🎮 ¿Tienes control de Xbox o PlayStation? Conéctalo y oprime A";
}

/* selector de barrio */
const ICONO_HORA = { tarde: "☀️", lluvia: "🌧️", atardecer: "🌇", noche: "🌙" };
function pintarBarrios() {
  const caja = $("#barrios");
  caja.replaceChildren();
  NIVELES_ESCAPE.forEach((n, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `barrio ${i === nivelInicial ? "activo" : ""} hora-${n.hora}`;
    b.innerHTML = `<span class="barrio__num">${i + 1}</span><b></b><small>${ICONO_HORA[n.hora]} ${n.tipos.length} perseguidores</small>`;
    b.querySelector("b").textContent = n.barrio;
    b.addEventListener("click", () => { nivelInicial = i; audio.efecto("clic", 0.5); pintarBarrios(); });
    caja.appendChild(b);
  });
}
pintarBarrios();
montarPanelAjustes($("#ajustesSala"));
montarDificultad($("#dificultad"));
montarPanelAjustes($("#ajustesPausa"));
alCambiarAjustes((a) => { motor.calidad(a.calidad); audio.volumenMusica?.(a.musica); });

/* =====================================================================
   JUEGO
   ===================================================================== */
function empezar() {
  // ya hay partida (p. ej. Enter + clic en el mismo botón): no se arma la ciudad dos veces
  if (jugadores.size === 0 || pantalla === "juego") return;
  audio.efecto("clic", 0.7);
  vitrina?.destruir();
  vitrina = null;
  juego?.destruir();
  pantalla = "juego";
  $("#sala").classList.add("oculto");
  $("#resultados").classList.add("oculto");
  hud.limpiar();
  hud.mostrar(true);
  red?.todos({ tipo: "juego", modo: "escape" });
  // con teclado se mira con el mouse (bloquea el puntero)
  if ([...jugadores.values()].some((j) => j.fuente === "teclado")) {
    bloquearMouse();
    $("#tipMouse").hidden = false;
  }

  const lista = [...jugadores.values()].sort((a, b) => a.id - b.id);
  juego = crearModoEscape({ motor, audio, red, hud, jugadores: lista, nivelInicial, alTerminar: mostrarResultados, alPausar: alternarPausa });
  motor.usar((dt, t) => juego?.actualizar(dt, t));
  window.__juego = juego;
}

function alternarPausa() {
  if (pantalla !== "juego") return;
  const p = !motor.pausado;
  motor.pausar(p);
  $("#pausa").classList.toggle("oculto", !p);
  if (p) {
    document.exitPointerLock?.();
    requestAnimationFrame(vigilarPausa);
  }
}
/* en pausa el juego no corre, así que aquí se mira si alguien oprime START para seguir */
function vigilarPausa() {
  if (!motor.pausado) return;
  for (const j of jugadores.values()) {
    j.control.actualizar(1 / 60);
    if (j.control.oprimio("start") || j.control.oprimio("a")) { alternarPausa(); return; }
  }
  requestAnimationFrame(vigilarPausa);
}

function mostrarResultados(r) {
  pantalla = "resultados";
  hud.mostrar(false);
  document.exitPointerLock?.();
  $("#tipMouse").hidden = true;
  juego?.destruir();
  juego = null;
  vitrina = crearVitrina();
  motor.usar(menu);
  $("#resultadoSub").textContent = r.resultado === "victoria"
    ? "Escaparon de toda Colombia. ¡Qué berraquera!"
    : `Llegaron hasta el nivel ${r.nivel} · ${r.ciudad}`;
  if (r.resultado === "victoria") $("#resultadoSub").textContent = "Escaparon de toda Bogotá. ¡Qué berraquera!";
  if (r.dificultad) $("#resultadoSub").textContent += ` · ${r.dificultad}`;
  $("#resultadoTitulo").textContent = r.resultado === "victoria" ? "¡LO LOGRARON! 🇨🇴" : "¡LOS ATRAPARON! 😱";
  // récord guardado en este navegador
  const mejor = Math.max(...r.jugadores.map((j) => j.puntos));
  let record = 0;
  try { record = Number(localStorage.getItem("patriaMilagro.record")) || 0; } catch { /* */ }
  if (mejor > record) {
    try { localStorage.setItem("patriaMilagro.record", String(mejor)); } catch { /* */ }
    $("#resultadoSub").textContent += ` · 🏆 ¡NUEVO RÉCORD! ${mejor.toLocaleString("es-CO")} pts`;
  } else if (record) $("#resultadoSub").textContent += ` · Récord: ${record.toLocaleString("es-CO")} pts`;
  const podio = $("#podio");
  podio.replaceChildren();
  r.jugadores.sort((a, b) => b.puntos - a.puntos).forEach((j, i) => {
    const li = document.createElement("li");
    li.style.setProperty("--color", j.color);
    li.innerHTML = `<span class="podio__pos">${["🥇", "🥈", "🥉", "4°"][i]}</span><b></b><span>${j.puntos.toLocaleString("es-CO")} pts</span><small></small>`;
    li.querySelector("b").textContent = j.nombre;
    li.querySelector("small").textContent = j.detalle;
    podio.appendChild(li);
  });
  $("#resultados").classList.remove("oculto");
  red?.todos({ tipo: "resultados", resultado: r.resultado });
}

/* =====================================================================
   BOTONES Y TECLAS
   ===================================================================== */
$("#btnJugar").addEventListener("click", irASala);
$("#btnTeclado").addEventListener("click", agregarTeclado);
function bloquearMouse() {
  const c = $("#lienzo");
  // movimiento "crudo" del mouse (sin aceleración de Windows) cuando el navegador lo permite
  // (si el navegador no deja, por ejemplo porque arrancó desde el celular sin clic,
  //  no pasa nada: el aviso "haz clic para mirar con el mouse" queda en pantalla)
  const intentar = (opc) => {
    try {
      const p = opc ? c.requestPointerLock?.(opc) : c.requestPointerLock?.();
      return p?.catch ? p : Promise.resolve();
    } catch (e) { return Promise.reject(e); }
  };
  intentar({ unadjustedMovement: true }).catch(() => intentar().catch(() => {}));
}
const hayTeclado = () => [...jugadores.values()].some((j) => j.fuente === "teclado");
$("#btnSeguir").addEventListener("click", () => {
  alternarPausa();
  if (hayTeclado()) bloquearMouse();
});
$("#btnSalir").addEventListener("click", () => {
  // salir de la partida y volver a la sala (los jugadores siguen conectados)
  motor.pausar(false);
  $("#pausa").classList.add("oculto");
  hud.mostrar(false);
  hud.limpiar();
  juego?.destruir();
  juego = null;
  audio.pararMusica?.(0.5);
  red?.todos({ tipo: "resultados", resultado: "salir" });
  vitrina = crearVitrina();
  motor.usar(menu);
  pantalla = "resultados";
  irASala();
});
$("#btnEmpezar").addEventListener("click", empezar);
$("#btnOtraVez").addEventListener("click", empezar);
$("#btnMenu").addEventListener("click", () => {
  pantalla = "portada";
  irASala();
});
// clic en el juego: vuelve a capturar el mouse
$("#lienzo").addEventListener("click", () => {
  if (pantalla === "juego" && !motor.pausado && hayTeclado()) bloquearMouse();
});
let pausaPorMouse = false;
// si cambias de pestaña o minimizas, el juego se pausa solo (no te atrapan mientras no miras)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && pantalla === "juego" && !motor.pausado) alternarPausa();
});
document.addEventListener("pointerlockchange", () => {
  const bloqueado = Boolean(document.pointerLockElement);
  $("#tipMouse").classList.toggle("bloqueado", bloqueado);
  // con Esc el navegador suelta el mouse: eso también pausa
  if (!bloqueado && pantalla === "juego" && !motor.pausado) { pausaPorMouse = true; alternarPausa(); setTimeout(() => (pausaPorMouse = false), 300); }
});
$("#btnSonido").addEventListener("click", () => ($("#btnSonido").textContent = audio.alternarSilencio() ? "🔇" : "🔊"));
$("#btnAudioSala").addEventListener("click", async () => {
  const boton = $("#btnAudioSala");
  boton.disabled = true;
  boton.textContent = "Activando sonido…";
  // Un volumen guardado en cero deja la música muda aunque AudioContext esté activo.
  if (Number(AJUSTES.musica) === 0) guardarAjustes({ musica: 0.7 });
  const activo = await audio.activar();
  boton.disabled = false;
  boton.textContent = !audio.hayMusica()
    ? "No se pudo cargar la música; revisa la conexión"
    : activo ? "🔊 Sonido activado" : "Toca otra vez para activar el sonido";
  if (activo) audio.hablar("Sonido activado. ¡A jugar!", { pitch: 1, rate: 1 });
});
$("#btnCopiar").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(`http://${$("#linkControl").textContent}`); $("#btnCopiar").textContent = "¡Copiado!"; } catch { /* */ }
});
window.addEventListener("keydown", (e) => {
  if (pantalla === "portada" && e.code === "Enter") irASala();
  if (e.code === "Escape" && !pausaPorMouse) alternarPausa();
  if (pantalla === "sala" && e.code === "KeyK") agregarTeclado();
  if (pantalla === "sala" && e.code === "Enter" && jugadores.size) empezar();
});

// Algunos navegadores suspenden Web Audio después de una pestaña en segundo
// plano. Reintentar en la siguiente interacción permite recuperar la música.
const reanudarAudio = () => { void audio.desbloquear(true); };
document.addEventListener("pointerdown", reanudarAudio, { capture: true, passive: true });
document.addEventListener("keydown", reanudarAudio, { capture: true });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void audio.desbloquear();
});

// contador de FPS (si está prendido en Ajustes)
setInterval(() => {
  const el = $("#fps");
  el.hidden = !AJUSTES.mostrarFps;
  if (AJUSTES.mostrarFps) el.textContent = `${motor.fps} FPS · ${Math.round(motor.resolucion * 100)}%`;
}, 500);

iniciar();
