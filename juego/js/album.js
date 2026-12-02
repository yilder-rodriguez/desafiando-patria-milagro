/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — album.js
   Álbum de monas de Colombia: 3 escondidas en cada barrio. Las que
   consigues quedan pegadas en este navegador (y salen repetidas).
   ===================================================================== */
import * as THREE from "three";

const CLAVE = "patriaMilagro.album";

export const MONAS = [
  // La Candelaria
  { id: "vueltiao", nivel: 0, icono: "👒", nombre: "Sombrero vueltiao", color: "#f4e3b5" },
  { id: "cafe", nivel: 0, icono: "☕", nombre: "Café de Colombia", color: "#c98a5a" },
  { id: "orquidea", nivel: 0, icono: "🌸", nombre: "La orquídea", color: "#f2a9d8" },
  // Chapinero
  { id: "condor", nivel: 1, icono: "🦅", nombre: "Cóndor de los Andes", color: "#9fb7d9" },
  { id: "monserrate", nivel: 1, icono: "⛰️", nombre: "Monserrate", color: "#8ccf9a" },
  { id: "chiva", nivel: 1, icono: "🚌", nombre: "La chiva", color: "#ffd23f" },
  // Centro
  { id: "arepa", nivel: 2, icono: "🫓", nombre: "Arepa con queso", color: "#ffe08a" },
  { id: "tejo", nivel: 2, icono: "🎯", nombre: "El tejo", color: "#e9967a" },
  { id: "mochila", nivel: 2, icono: "👜", nombre: "Mochila wayuu", color: "#ff9fb2" },
  // Candelaria de noche
  { id: "acordeon", nivel: 3, icono: "🪗", nombre: "Acordeón vallenato", color: "#e85d5d" },
  { id: "silleta", nivel: 3, icono: "💐", nombre: "La silleta", color: "#ffb86b" },
  { id: "cartagena", nivel: 3, icono: "🏰", nombre: "Cartagena", color: "#ffd9a0" },
  // Centro a medianoche
  { id: "canocristales", nivel: 4, icono: "🌈", nombre: "Caño Cristales", color: "#ff7aa8" },
  { id: "rana", nivel: 4, icono: "🐸", nombre: "Rana dorada", color: "#ffd23f" },
  { id: "ruana", nivel: 4, icono: "🧣", nombre: "La ruana", color: "#b98cff" },
];

let pegadas = {};
try { pegadas = JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch { /* */ }

export const monasDelNivel = (n) => MONAS.filter((m) => m.nivel === n);
export const totalPegadas = () => MONAS.filter((m) => pegadas[m.id]).length;

/** pega una mona en el álbum; devuelve true si era nueva (false = repetida) */
export function pegarMona(id) {
  if (pegadas[id]) { pegadas[id]++; guardar(); return false; }
  pegadas[id] = 1;
  guardar();
  return true;
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(pegadas)); } catch { /* */ }
}

/** la lámina que flota en la calle: tarjetica con brillo que gira */
const texturas = new Map();
function texturaMona(m) {
  if (texturas.has(m.id)) return texturas.get(m.id);
  const c = document.createElement("canvas");
  c.width = 192; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 192, 256);
  const grad = g.createLinearGradient(0, 0, 192, 256);
  grad.addColorStop(0, m.color);
  grad.addColorStop(1, "#ffffff");
  g.fillStyle = grad; g.fillRect(10, 10, 172, 236);
  g.fillStyle = "#fcd116"; g.fillRect(10, 10, 172, 14);
  g.fillStyle = "#003893"; g.fillRect(10, 24, 172, 7);
  g.fillStyle = "#ce1126"; g.fillRect(10, 31, 172, 7);
  g.font = "96px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(m.icono, 96, 125);
  g.fillStyle = "#1a1a22"; g.font = `900 19px "Arial Black", sans-serif`;
  g.fillText(m.nombre.toUpperCase(), 96, 214, 160);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texturas.set(m.id, t);
  return t;
}

export function crearMona3D(m) {
  const g = new THREE.Group();
  const frente = new THREE.MeshBasicMaterial({ map: texturaMona(m) });
  const canto = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lamina = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.03), [canto, canto, canto, canto, frente, frente]);
  g.add(lamina);
  // brillo morado que se ve de lejos (como las arepas, pero de otro color)
  const haz = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.4, 10, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xc070ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  haz.position.y = 5;
  g.add(haz);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  g.add(aro);
  g.userData = { lamina, aro };
  return g;
}

/** pinta el álbum en la sala */
export function pintarAlbum(caja) {
  caja.innerHTML = `<summary>📒 Álbum de monas (${totalPegadas()}/${MONAS.length})</summary>
    <p class="album__nota">Hay 3 monas escondidas en cada barrio: búscalas por el brillo morado.</p>
    <ul class="album"></ul>`;
  const ul = caja.querySelector("ul");
  MONAS.forEach((m, i) => {
    const li = document.createElement("li");
    const tiene = pegadas[m.id];
    li.className = tiene ? "pegada" : "";
    if (tiene) li.style.background = `linear-gradient(160deg, ${m.color}, #fff)`;
    li.innerHTML = `<span></span><b></b>${tiene > 1 ? `<i>×${tiene}</i>` : ""}`;
    li.querySelector("span").textContent = tiene ? m.icono : i + 1;
    li.querySelector("b").textContent = tiene ? m.nombre : "¿?";
    ul.appendChild(li);
  });
}
