/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — ajustes.js
   Ajustes que se guardan en el navegador: sensibilidad, invertir Y,
   campo de visión, calidad gráfica y volumen.
   ===================================================================== */
const CLAVE = "patriaMilagro.ajustes";

export const AJUSTES = {
  sensMouse: 1,        // 0.2 .. 3
  sensMando: 1,        // 0.2 .. 3 (joystick derecho de mando o celular)
  invertirY: false,
  fov: 75,             // 60 .. 100
  calidad: "alta",     // baja | media | alta
  musica: 0.7,         // 0 .. 1
  mostrarFps: false,
  dificultad: "normal", // facil | normal | dificil
};

/** lo que cambia con la dificultad */
export const DIFICULTADES = {
  facil:   { nombre: "Fácil", icono: "🙂", vidas: 5, vel: 0.85, vida: 0.7, doctor: 1.5 },
  normal:  { nombre: "Normal", icono: "😎", vidas: 3, vel: 1, vida: 1, doctor: 1 },
  dificil: { nombre: "Berraco", icono: "🔥", vidas: 2, vel: 1.15, vida: 1.3, doctor: 0.7 },
};
export const dificultadActual = () => DIFICULTADES[AJUSTES.dificultad] || DIFICULTADES.normal;

try {
  Object.assign(AJUSTES, JSON.parse(localStorage.getItem(CLAVE) || "{}"));
} catch { /* sin almacenamiento: valores por defecto */ }

const oyentes = new Set();
export function alCambiarAjustes(f) { oyentes.add(f); }

export function guardarAjustes(cambios) {
  Object.assign(AJUSTES, cambios);
  try { localStorage.setItem(CLAVE, JSON.stringify(AJUSTES)); } catch { /* */ }
  for (const f of oyentes) f(AJUSTES);
}

/** Pinta el panel de ajustes dentro de un contenedor (sala y pausa usan el mismo) */
export function montarPanelAjustes(caja) {
  caja.innerHTML = `
    <label>🖱️ Sensibilidad del mouse <output data-o="sensMouse"></output>
      <input type="range" min="0.2" max="3" step="0.05" data-k="sensMouse" /></label>
    <label>🎮 Sensibilidad del mando / celular <output data-o="sensMando"></output>
      <input type="range" min="0.2" max="3" step="0.05" data-k="sensMando" /></label>
    <label>👁️ Campo de visión <output data-o="fov"></output>
      <input type="range" min="60" max="100" step="1" data-k="fov" /></label>
    <label>🎵 Volumen de la música <output data-o="musica"></output>
      <input type="range" min="0" max="1" step="0.05" data-k="musica" /></label>
    <label class="fila">↕️ Invertir eje vertical <input type="checkbox" data-k="invertirY" /></label>
    <label class="fila">📈 Mostrar FPS <input type="checkbox" data-k="mostrarFps" /></label>
    <div class="fila">✨ Gráficos
      <span class="opciones">${["baja", "media", "alta"].map((c) => `<button type="button" data-calidad="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join("")}</span>
    </div>
    <div class="fila">😈 Dificultad
      <span class="opciones">${Object.entries(DIFICULTADES).map(([k, d]) => `<button type="button" data-dificultad="${k}" title="${d.vidas} vidas">${d.icono} ${d.nombre}</button>`).join("")}</span>
    </div>`;
  const pintar = () => {
    for (const i of caja.querySelectorAll("[data-k]")) {
      if (i.type === "checkbox") i.checked = AJUSTES[i.dataset.k];
      else i.value = AJUSTES[i.dataset.k];
    }
    for (const o of caja.querySelectorAll("[data-o]")) {
      const v = AJUSTES[o.dataset.o];
      o.textContent = o.dataset.o === "fov" ? `${v}°` : o.dataset.o === "musica" ? `${Math.round(v * 100)}%` : `${Number(v).toFixed(2)}×`;
    }
    for (const b of caja.querySelectorAll("[data-calidad]")) b.classList.toggle("activo", b.dataset.calidad === AJUSTES.calidad);
    for (const b of caja.querySelectorAll("[data-dificultad]")) b.classList.toggle("activo", b.dataset.dificultad === AJUSTES.dificultad);
  };
  caja.addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    guardarAjustes({ [k]: e.target.type === "checkbox" ? e.target.checked : Number(e.target.value) });
    pintar();
  });
  caja.addEventListener("click", (e) => {
    const b = e.target.closest?.("button");
    if (b?.dataset.dificultad) { guardarAjustes({ dificultad: b.dataset.dificultad }); pintar(); return; }
    const c = b?.dataset.calidad;
    if (!c) return;
    guardarAjustes({ calidad: c });
    pintar();
  });
  alCambiarAjustes(pintar);
  pintar();
}
