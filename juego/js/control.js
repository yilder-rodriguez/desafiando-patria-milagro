/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — control.js
   El celular como un mando de Xbox: 2 joysticks, A B X Y, LB RB, LT RT,
   cruceta, Start y Select. Multitáctil: puedes moverte, mirar y saltar
   al mismo tiempo. Vibra cuando te golpean.
   ===================================================================== */
const $ = (s) => document.querySelector(s);
const BOTONES = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "select", "start", "arriba", "abajo", "izq", "der"];
const q = new URLSearchParams(location.search);
$("#sala").value = (q.get("sala") || "").toUpperCase();
try { $("#nombre").value = localStorage.getItem("nombreJugador") || ""; } catch { /* */ }

let ws = null;
/* perfil del personaje (se guarda en el celular) */
const perfil = { sombrero: "vueltiao", camiseta: "seleccion" };
try { Object.assign(perfil, JSON.parse(localStorage.getItem("perfilJugador") || "{}")); } catch { /* */ }
function pintarPerfil() {
  document.querySelectorAll("[data-perfil]").forEach((g) => g.querySelectorAll("button").forEach((b) => b.classList.toggle("activo", perfil[g.dataset.perfil] === b.dataset.v)));
}
document.querySelectorAll("[data-perfil] button").forEach((b) => b.addEventListener("click", () => {
  perfil[b.parentElement.dataset.perfil] = b.dataset.v;
  try { localStorage.setItem("perfilJugador", JSON.stringify(perfil)); } catch { /* */ }
  pintarPerfil();
}));
pintarPerfil();
let datosConexion = null;
let intentos = 0;
const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const esAndroid = /Android/i.test(navigator.userAgent);
const instalada = window.matchMedia?.("(display-mode: fullscreen)").matches || window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone;
$("#tipIos").hidden = !esIOS || instalada;
$("#tipAndroid").hidden = !esAndroid || instalada;
// iOS: que no haga zoom con dos dedos ni con doble toque
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener("dblclick", (e) => e.preventDefault());
const estado = { lx: 0, ly: 0, rx: 0, ry: 0 };
const presionados = new Set();
let ultimo = "";

/* ---------------- unirse ---------------- */
$("#formUnirse").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = $("#nombre").value.trim() || "Jugador";
  const sala = $("#sala").value.trim().toUpperCase();
  if (sala.length !== 4) return error("El código tiene 4 letras");
  try { localStorage.setItem("nombreJugador", nombre); } catch { /* */ }
  pantallaCompleta();
  conectar(sala, nombre);
});
const error = (t) => ($("#error").textContent = t);

function volverAUnirse(msg) {
  error(msg);
  $("#unirse").classList.remove("oculto");
  $("#control").classList.add("oculto");
}

function conectar(sala, nombre) {
  datosConexion = { sala, nombre };
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/ws/control/${sala}?nombre=${encodeURIComponent(nombre)}`);
  ws.onmessage = (e) => {
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    if (d.tipo === "error") volverAUnirse(d.mensaje);
    if (d.tipo === "bienvenido") {
      intentos = 0;
      $("#reconectando").classList.add("oculto");
      document.documentElement.style.setProperty("--color", d.color);
      $("#miNombre").textContent = d.nombre;
      $("#unirse").classList.add("oculto");
      $("#control").classList.remove("oculto");
      vibrar([60, 40, 60]);
      enviar({ tipo: "perfil", sombrero: perfil.sombrero, camiseta: perfil.camiseta });
    }
    if (d.tipo === "estado") {
      $("#misVidas").textContent = d.fuera ? "" : "❤️".repeat(Math.max(0, d.vidas));
      $("#misPuntos").textContent = Number(d.puntos || 0).toLocaleString("es-CO");
      $("#miEspuma").textContent = d.arma ? `${d.arma}${d.municion}${d.turbo ? " ☕" : ""}` : "";
      $("#fuera").classList.toggle("oculto", !d.fuera);
    }
    if (d.tipo === "vibrar") vibrar(d.ms);
    if (d.tipo === "juego") { $("#espera").classList.add("oculto"); $("#fuera").classList.add("oculto"); }
    if (d.tipo === "resultados") {
      $("#espera").classList.remove("oculto");
      $("#esperaTexto").textContent = d.resultado === "victoria" ? "🏆 ¡GANARON! ¿Otra?" : "😵 Los atraparon… ¿Otra?";
      $("#btnEmpezar").textContent = "↺ JUGAR OTRA VEZ";
    }
    if (d.tipo === "fin") volverAUnirse(d.motivo);
  };
  ws.onclose = () => {
    if ($("#control").classList.contains("oculto")) return;
    // se cayó la conexión (bloqueaste el celular, cambiaste de app, el WiFi…): reintenta solo
    if (intentos < 8 && datosConexion) {
      intentos++;
      $("#reconectando").classList.remove("oculto");
      setTimeout(() => conectar(datosConexion.sala, datosConexion.nombre), 1200);
    } else volverAUnirse("Se perdió la conexión. Vuelve a unirte.");
  };
}
const enviar = (d) => ws?.readyState === 1 && ws.send(JSON.stringify(d));

/* ---------------- ajustes del celular (se guardan) ---------------- */
const aj = { sens: 1, mirar: "joystick", invertir: false, vibrar: true, tam: 1 };
try { Object.assign(aj, JSON.parse(localStorage.getItem("ajustesControl") || "{}")); } catch { /* */ }
function guardarAj() {
  try { localStorage.setItem("ajustesControl", JSON.stringify(aj)); } catch { /* */ }
  $("#oSens").textContent = `${aj.sens.toFixed(2)}×`;
  $("#oTam").textContent = `${Math.round(aj.tam * 100)}%`;
  $("#aSens").value = aj.sens;
  $("#aTam").value = aj.tam;
  $("#aInvertir").checked = aj.invertir;
  $("#aVibrar").checked = aj.vibrar;
  document.querySelectorAll("[data-mirar]").forEach((b) => b.classList.toggle("activo", b.dataset.mirar === aj.mirar));
  $("#zonaMirar").classList.toggle("modo-joystick", aj.mirar === "joystick");
  $("#ayudaMirar").textContent = aj.mirar === "joystick" ? "Joystick para mirar" : "Arrastra aquí para mirar";
  $("#ayudaControl").textContent = aj.mirar === "joystick"
    ? "Stick izquierdo: moverte · derecho: mirar · ABXY: acciones · gatillos: correr y linterna"
    : "Stick izquierdo: moverte · arrastra a la derecha para mirar · ABXY: acciones · gatillos: correr y linterna";
  $("#control").style.setProperty("--tam", aj.tam);
}
$("#aSens").addEventListener("input", (e) => { aj.sens = Number(e.target.value); guardarAj(); });
$("#aTam").addEventListener("input", (e) => { aj.tam = Number(e.target.value); guardarAj(); });
$("#aInvertir").addEventListener("change", (e) => { aj.invertir = e.target.checked; guardarAj(); });
$("#aVibrar").addEventListener("change", (e) => { aj.vibrar = e.target.checked; guardarAj(); });
document.querySelectorAll("[data-mirar]").forEach((b) => b.addEventListener("click", () => { aj.mirar = b.dataset.mirar; guardarAj(); }));
$("#btnAjustes").addEventListener("click", () => $("#panelAjustes").classList.remove("oculto"));
$("#btnCerrarAjustes").addEventListener("click", () => $("#panelAjustes").classList.add("oculto"));
guardarAj();

/* ---------------- moverse: joystick FLOTANTE (aparece donde pones el dedo) ---------------- */
let corriendoBloqueado = false;
/* si el celular se bloquea o cambia de app, los dedos "se pierden": se suelta todo */
const reinicios = [];
function soltarTodo() {
  for (const f of reinicios) f();
  presionados.clear();
  document.querySelectorAll(".presionado").forEach((b) => b.classList.remove("presionado"));
  estado.lx = estado.ly = estado.rx = estado.ry = 0;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) soltarTodo(); });
window.addEventListener("blur", soltarTodo);
/** captura el dedo sin reventar si el navegador no lo permite (pasa en algunos iPhone) */
function capturar(el, id) {
  try { el.setPointerCapture(id); } catch { /* sin captura también funciona */ }
}

function joystickFlotante(zonaEl, stickEl, alMover, alSoltar, habilitado = () => true, fijo = false) {
  const nub = stickEl.querySelector(".stick__nub");
  let dedo = null;
  let cx = 0;
  let cy = 0;
  const radio = () => stickEl.offsetWidth / 2;
  const colocar = (x, y) => {
    const r = zonaEl.getBoundingClientRect();
    stickEl.style.left = `${x - r.left}px`;
    stickEl.style.top = `${y - r.top}px`;
  };
  zonaEl.addEventListener("pointerdown", (e) => {
    if (!habilitado() || dedo !== null) return;
    if (fijo) {
      const r = stickEl.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) > r.width * 0.82) return;
    } else {
      cx = e.clientX;
      cy = e.clientY;
      colocar(cx, cy);
    }
    dedo = e.pointerId;
    capturar(zonaEl, dedo);
    stickEl.classList.add("activo");
    vibrar(8);
  });
  zonaEl.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    const R = radio();
    let dx = (e.clientX - cx) / R;
    let dy = (e.clientY - cy) / R;
    const l = Math.hypot(dx, dy);
    // si el dedo se va muy lejos, el joystick lo sigue (no se "pierde")
    if (l > 1.25 && !fijo) {
      cx += (dx / l) * (l - 1.25) * R;
      cy += (dy / l) * (l - 1.25) * R;
      colocar(cx, cy);
    }
    if (l > 1) { dx /= l; dy /= l; }
    nub.style.transform = `translate(${dx * 60}%, ${dy * 60}%)`;
    alMover(+dx.toFixed(2), +(-dy).toFixed(2), l);
  });
  const soltar = (e) => {
    if (e && e.pointerId !== dedo) return;
    dedo = null;
    nub.style.transform = "";
    stickEl.classList.remove("activo");
    if (!fijo) stickEl.style.left = stickEl.style.top = "";
    alMover(0, 0, 0);
    alSoltar?.();
  };
  zonaEl.addEventListener("pointerup", soltar);
  zonaEl.addEventListener("pointercancel", soltar);
  zonaEl.addEventListener("lostpointercapture", soltar);
  reinicios.push(() => { if (dedo !== null) soltar(); });
}
joystickFlotante($("#zonaMover"), $("#stickL"), (x, y, l) => {
  estado.lx = x;
  estado.ly = y;
  // empujar hacia arriba a fondo = correr (se queda corriendo mientras sigas hacia adelante)
  if (y > 0.9 && l > 1.05 && Math.abs(x) < 0.45) { if (!corriendoBloqueado) vibrar(20); corriendoBloqueado = true; }
  if (y < 0.45) corriendoBloqueado = false;
  $("#stickL").classList.toggle("corriendo", corriendoBloqueado);
  $("#avisoCorrer").classList.toggle("ver", corriendoBloqueado);
}, () => {
  corriendoBloqueado = false;
  $("#stickL").classList.remove("corriendo");
  $("#avisoCorrer").classList.remove("ver");
}, undefined, true);

/* ---------------- mirar: ARRASTRAR (como un mouse) o joystick ---------------- */
const zonaMirar = $("#zonaMirar");
const arrastre = { dedo: null, x: 0, y: 0, mx: 0, my: 0 };
zonaMirar.addEventListener("pointerdown", (e) => {
  if (aj.mirar !== "arrastre" || arrastre.dedo !== null) return;
  arrastre.dedo = e.pointerId;
  capturar(zonaMirar, e.pointerId);
  arrastre.x = e.clientX;
  arrastre.y = e.clientY;
  zonaMirar.classList.add("activa");
});
zonaMirar.addEventListener("pointermove", (e) => {
  if (e.pointerId !== arrastre.dedo) return;
  // se usan todos los eventos intermedios para que se sienta suave
  const eventos = e.getCoalescedEvents?.() || [e];
  for (const ev of eventos) {
    arrastre.mx += (ev.clientX - arrastre.x) * aj.sens;
    arrastre.my += (ev.clientY - arrastre.y) * aj.sens * (aj.invertir ? -1 : 1);
    arrastre.x = ev.clientX;
    arrastre.y = ev.clientY;
  }
});
const soltarMirar = (e) => {
  if (e && e.pointerId !== arrastre.dedo) return;
  arrastre.dedo = null;
  zonaMirar.classList.remove("activa");
};
zonaMirar.addEventListener("pointerup", soltarMirar);
zonaMirar.addEventListener("pointercancel", soltarMirar);
zonaMirar.addEventListener("lostpointercapture", soltarMirar);
reinicios.push(() => soltarMirar());
joystickFlotante(zonaMirar, $("#stickR"), (x, y) => {
  if (aj.mirar !== "joystick") return;
  estado.rx = Math.max(-1, Math.min(1, x * aj.sens));
  estado.ry = Math.max(-1, Math.min(1, y * aj.sens * (aj.invertir ? -1 : 1)));
}, undefined, () => aj.mirar === "joystick", true);

/* ---------------- botones ---------------- */
document.querySelectorAll("[data-b]").forEach((b) => {
  const nombre = b.dataset.b;
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    capturar(b, e.pointerId);
    presionados.add(nombre);
    b.classList.add("presionado");
    vibrar(12);
  });
  const soltar = () => { presionados.delete(nombre); b.classList.remove("presionado"); };
  b.addEventListener("pointerup", soltar);
  b.addEventListener("pointercancel", soltar);
  b.addEventListener("lostpointercapture", soltar);
});
$("#btnEmpezar").addEventListener("click", () => { enviar({ tipo: "empezar" }); vibrar(60); });

/* ---------------- enviar ~30 veces por segundo (solo si cambió) ---------------- */
setInterval(() => {
  let btn = 0;
  BOTONES.forEach((b, i) => { if (presionados.has(b)) btn |= 1 << i; });
  if (corriendoBloqueado) btn |= 1 << BOTONES.indexOf("rt");
  const mx = Math.round(arrastre.mx);
  const my = Math.round(arrastre.my);
  arrastre.mx -= mx;
  arrastre.my -= my;
  const d = { tipo: "input", ...estado, btn, mx, my };
  const s = JSON.stringify({ ...d, mx: 0, my: 0 });
  if (s !== ultimo || estado.rx || estado.ry || mx || my) {      // mirar se manda siempre
    ultimo = s;
    enviar(d);
  }
}, 25);

/* ---------------- extras ---------------- */
function vibrar(p) {
  if (!aj.vibrar) return;
  if (navigator.vibrate) { try { navigator.vibrate(p); } catch { /* */ } return; }
  // iPhone no tiene vibración web: destello de color en el borde
  const ms = Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p;
  if (ms < 40) return;
  const d = $("#destello");
  d.classList.add("ver");
  setTimeout(() => d.classList.remove("ver"), Math.min(400, ms));
}
// al volver a la app (desbloqueaste el celular), reconecta si hace falta y pide pantalla encendida
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  try { navigator.wakeLock?.request("screen"); } catch { /* */ }
  if (datosConexion && ws?.readyState > 1 && !$("#control").classList.contains("oculto")) { intentos = 0; conectar(datosConexion.sala, datosConexion.nombre); }
});
async function pantallaCompleta() {
  try { await document.documentElement.requestFullscreen?.(); } catch { /* */ }
  try { await screen.orientation?.lock?.("landscape"); } catch { /* */ }
  try { await navigator.wakeLock?.request("screen"); } catch { /* */ }
}
document.addEventListener("contextmenu", (e) => e.preventDefault());
