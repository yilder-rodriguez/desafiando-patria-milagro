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
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/ws/control/${sala}?nombre=${encodeURIComponent(nombre)}`);
  ws.onmessage = (e) => {
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    if (d.tipo === "error") volverAUnirse(d.mensaje);
    if (d.tipo === "bienvenido") {
      document.documentElement.style.setProperty("--color", d.color);
      $("#miNombre").textContent = d.nombre;
      $("#unirse").classList.add("oculto");
      $("#control").classList.remove("oculto");
      vibrar([60, 40, 60]);
    }
    if (d.tipo === "estado") {
      $("#misVidas").textContent = d.fuera ? "" : "❤️".repeat(Math.max(0, d.vidas));
      $("#misPuntos").textContent = Number(d.puntos || 0).toLocaleString("es-CO");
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
  ws.onclose = () => { if (!$("#control").classList.contains("oculto")) volverAUnirse("Se perdió la conexión. Vuelve a unirte."); };
}
const enviar = (d) => ws?.readyState === 1 && ws.send(JSON.stringify(d));

/* ---------------- joysticks (multitáctil con pointer events) ---------------- */
function joystick(el, alMover) {
  const nub = el.querySelector(".stick__nub");
  let dedo = null;
  const mover = (e) => {
    const r = el.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    nub.style.transform = `translate(${dx * 55}%, ${dy * 55}%)`;
    alMover(+dx.toFixed(2), +(-dy).toFixed(2));
  };
  el.addEventListener("pointerdown", (e) => { dedo = e.pointerId; el.setPointerCapture(dedo); mover(e); vibrar(8); });
  el.addEventListener("pointermove", (e) => e.pointerId === dedo && mover(e));
  const soltar = (e) => {
    if (e.pointerId !== dedo) return;
    dedo = null;
    nub.style.transform = "";
    alMover(0, 0);
  };
  el.addEventListener("pointerup", soltar);
  el.addEventListener("pointercancel", soltar);
}
joystick($("#stickL"), (x, y) => { estado.lx = x; estado.ly = y; });
joystick($("#stickR"), (x, y) => { estado.rx = x; estado.ry = y; });

/* ---------------- botones ---------------- */
document.querySelectorAll("[data-b]").forEach((b) => {
  const nombre = b.dataset.b;
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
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
  const d = { tipo: "input", ...estado, btn };
  const s = JSON.stringify(d);
  if (s !== ultimo || estado.rx || estado.ry) {      // el joystick de mirar se manda siempre
    ultimo = s;
    enviar(d);
  }
}, 33);

/* ---------------- extras ---------------- */
function vibrar(p) { try { navigator.vibrate?.(p); } catch { /* */ } }
async function pantallaCompleta() {
  try { await document.documentElement.requestFullscreen?.(); } catch { /* */ }
  try { await screen.orientation?.lock?.("landscape"); } catch { /* */ }
  try { await navigator.wakeLock?.request("screen"); } catch { /* */ }
}
document.addEventListener("contextmenu", (e) => e.preventDefault());
