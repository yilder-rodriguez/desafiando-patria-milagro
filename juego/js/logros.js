/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — logros.js
   Logros que se guardan en este navegador. Cuando ganas uno sale un
   aviso arriba, y en la sala se ve la lista.
   ===================================================================== */
const CLAVE = "patriaMilagro.logros";

export const LOGROS = {
  carnavalero:  { icono: "🫧", nombre: "Carnavalero",        texto: "Dale el primer espumazo a un perseguidor" },
  ciego:        { icono: "😵", nombre: "¡No veo nada!",      texto: "Deja ciego a un perseguidor (3 espumazos seguidos)" },
  doctor:       { icono: "🕴️", nombre: "¿Y qué, Doctor?",    texto: "Espúmale la cara a un refuerzo de El Doctor" },
  quesuene:     { icono: "🎶", nombre: "¡Que suene!",        texto: "Haz bailar a 2 o más perseguidores a la vez" },
  tintiadicto:  { icono: "☕", nombre: "Tintiadicto",        texto: "Tómate 5 tintos en una partida" },
  invisible:    { icono: "🗑️", nombre: "Invisible",          texto: "Escóndete con un perseguidor a menos de 10 m" },
  parcero:      { icono: "🤝", nombre: "Parcero de verdad",  texto: "Rescata a un compañero eliminado" },
  primeraruta:  { icono: "🚌", nombre: "Primera ruta",       texto: "Llega a la estación de TransMilenio" },
  nimevieron:   { icono: "🥷", nombre: "Ni me vieron",       texto: "Pasa un barrio sin que te atrapen" },
  cazador:      { icono: "💫", nombre: "Cazador",            texto: "Noquea a 10 perseguidores en una partida" },
  tejista:      { icono: "💥", nombre: "¡Tejo campeón!",     texto: "Noquea a 2 o más con un solo tejo" },
  sindoctor:    { icono: "🏃", nombre: "Corre, Doctor",      texto: "Hazle tirar un tejo cerca a El Doctor para que huya" },
  berraco:      { icono: "🇨🇴", nombre: "¡Qué berraquera!",  texto: "Escapa de los 5 barrios de Bogotá" },
  primeramona:  { icono: "📒", nombre: "¡Salió la mona!",   texto: "Encuentra tu primera mona del álbum" },
  albumlleno:   { icono: "🏆", nombre: "Álbum lleno",        texto: "Consigue las 15 monas de Colombia" },
};

let ganados = {};
try { ganados = JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch { /* */ }

export const logrosGanados = () => ({ ...ganados });

/** desbloquea un logro (si es nuevo, muestra el aviso y devuelve true) */
export function ganarLogro(id, quien = "") {
  if (!LOGROS[id] || ganados[id]) return false;
  ganados[id] = { fecha: Date.now(), quien };
  try { localStorage.setItem(CLAVE, JSON.stringify(ganados)); } catch { /* */ }
  avisar(LOGROS[id], quien);
  return true;
}

function avisar(l, quien) {
  const el = document.createElement("div");
  el.className = "logro";
  el.innerHTML = `<span class="logro__icono"></span><div><small>🏅 LOGRO DESBLOQUEADO</small><b></b><p></p></div>`;
  el.querySelector(".logro__icono").textContent = l.icono;
  el.querySelector("b").textContent = l.nombre;
  el.querySelector("p").textContent = quien ? `${quien} · ${l.texto}` : l.texto;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("sale"), 3800);
  setTimeout(() => el.remove(), 4600);
}

/** pinta la lista de logros en la sala */
export function pintarLogros(caja) {
  const total = Object.keys(LOGROS).length;
  const n = Object.keys(ganados).length;
  caja.innerHTML = `<summary>🏅 Logros (${n}/${total})</summary><ul class="logros"></ul>`;
  const ul = caja.querySelector("ul");
  for (const [id, l] of Object.entries(LOGROS)) {
    const li = document.createElement("li");
    li.className = ganados[id] ? "ganado" : "";
    li.innerHTML = `<span></span><div><b></b><small></small></div>`;
    li.querySelector("span").textContent = ganados[id] ? l.icono : "🔒";
    li.querySelector("b").textContent = l.nombre;
    li.querySelector("small").textContent = l.texto;
    ul.appendChild(li);
  }
}
