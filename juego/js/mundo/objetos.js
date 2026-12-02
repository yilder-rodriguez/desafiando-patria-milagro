/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — objetos.js
   Obstáculos colombianos y cosas para recoger.

   clase "bloque" → hay que cambiarse de carril
   clase "bajo"   → hay que saltar
   clase "alto"   → hay que deslizarse por debajo
   ===================================================================== */
import * as THREE from "three";
import { mat } from "./personajes.js";

function caja(w, h, d, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
function rueda(x, y, z, r = 0.38) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 12), mat("#121212"));
  o.rotation.z = Math.PI / 2;
  o.position.set(x, y, z);
  return o;
}

/* ---------- texto pintado (letreros, pasacalles) ---------- */
const cacheTex = new Map();
export function texturaTexto(texto, fondo = "#e23b4e", color = "#fff", ancho = 512, alto = 96) {
  const k = texto + fondo + color;
  if (cacheTex.has(k)) return cacheTex.get(k);
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  const g = c.getContext("2d");
  g.fillStyle = fondo;
  g.fillRect(0, 0, ancho, alto);
  g.fillStyle = color;
  g.font = `900 ${alto * 0.55}px "Arial Black", Impact, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(texto, ancho / 2, alto / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cacheTex.set(k, t);
  return t;
}

/* =====================================================================
   OBSTÁCULOS
   ===================================================================== */
const FABRICA = {
  buseta() {
    const g = new THREE.Group();
    const color = ["#f2f2f2", "#2f80ed", "#2fbf6b"][(Math.random() * 3) | 0];
    g.add(caja(1.9, 2.1, 5.2, mat(color), 0, 1.35, 0));
    g.add(caja(1.92, 0.25, 5.22, mat("#e23b4e"), 0, 1.0, 0));
    g.add(caja(1.92, 0.12, 5.22, mat("#ffd23f"), 0, 1.25, 0));
    g.add(caja(1.8, 0.7, 0.05, mat("#203040", { metalness: 0.6, roughness: 0.2 }), 0, 1.9, 2.61));     // parabrisas
    for (let i = -2; i <= 1; i++) g.add(caja(1.93, 0.55, 0.8, mat("#203040", { metalness: 0.6, roughness: 0.2 }), 0, 1.95, i * 1.1));
    const letrero = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), new THREE.MeshBasicMaterial({ map: texturaTexto("RUTA 7 · CENTRO", "#111", "#ffd23f") }));
    letrero.position.set(0, 2.55, 2.62);
    g.add(letrero);
    g.add(rueda(-0.95, 0.38, 1.7), rueda(0.95, 0.38, 1.7), rueda(-0.95, 0.38, -1.7), rueda(0.95, 0.38, -1.7));
    return { grupo: g, clase: "bloque", largo: 5.2 };
  },

  chiva() {
    const g = new THREE.Group();
    const colores = ["#e23b4e", "#ffd23f", "#2f80ed", "#2fbf6b", "#ff7a1a", "#9b5de5"];
    g.add(caja(2.0, 1.3, 5.6, mat("#ffd23f"), 0, 1.1, 0));
    for (let i = 0; i < 6; i++) g.add(caja(2.02, 0.12, 5.62, mat(colores[i]), 0, 0.6 + i * 0.16, 0));
    for (let i = -2; i <= 2; i++) g.add(caja(0.1, 1.0, 0.1, mat("#6b3a1e"), -0.95, 2.2, i * 1.2), caja(0.1, 1.0, 0.1, mat("#6b3a1e"), 0.95, 2.2, i * 1.2));
    g.add(caja(2.1, 0.15, 5.7, mat("#e23b4e"), 0, 2.75, 0));                                               // techo
    g.add(caja(1.5, 0.5, 2.0, mat("#8a5a2b"), 0, 3.05, -0.8));                                             // trasteo en el techo
    g.add(caja(0.8, 0.4, 0.8, mat("#2fbf6b"), 0.3, 3.0, 1.2));
    g.add(caja(1.7, 0.9, 1.4, mat("#e23b4e"), 0, 1.0, 3.2));                                               // trompa
    g.add(rueda(-1.0, 0.4, 2.2), rueda(1.0, 0.4, 2.2), rueda(-1.0, 0.4, -1.9), rueda(1.0, 0.4, -1.9));
    return { grupo: g, clase: "bloque", largo: 6.6 };
  },

  carreta() {
    const g = new THREE.Group();
    g.add(caja(1.7, 0.5, 2.2, mat("#7a4a22"), 0, 0.9, 0));
    const frutas = ["#ffd23f", "#e23b4e", "#2fbf6b", "#ff7a1a", "#9b5de5"];
    for (let i = 0; i < 14; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(frutas[i % 5]));
      f.position.set((Math.random() - 0.5) * 1.3, 1.3 + Math.random() * 0.2, (Math.random() - 0.5) * 1.8);
      g.add(f);
    }
    const sombrilla = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 8), mat("#e23b4e"));
    sombrilla.position.y = 2.8;
    g.add(sombrilla, caja(0.06, 1.6, 0.06, mat("#ddd"), 0, 2.0, 0));
    g.add(rueda(-0.9, 0.42, 0, 0.42), rueda(0.9, 0.42, 0, 0.42));
    return { grupo: g, clase: "bloque", largo: 2.4 };
  },

  silleta() {
    const g = new THREE.Group();
    g.add(caja(1.4, 1.0, 0.3, mat("#7a4a22"), 0, 0.5, 0));
    const colores = ["#e23b4e", "#ffd23f", "#ff7ad9", "#ffffff", "#ff7a1a", "#9b5de5"];
    for (let i = 0; i < 18; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), mat(colores[i % 6]));
      f.position.set((Math.random() - 0.5) * 1.3, 0.3 + Math.random() * 0.8, 0.2);
      g.add(f);
    }
    return { grupo: g, clase: "bajo", largo: 0.5 };
  },
};

export function crearObstaculo(tipo) {
  const o = FABRICA[tipo]();
  o.tipo = tipo;
  return o;
}

/* =====================================================================
   COLECCIONABLES
   ===================================================================== */
export function crearColeccionable(tipo = "arepa") {
  const g = new THREE.Group();
  // arepa con queso y marcas de la parrilla
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18), mat("#f0c45a", { emissive: new THREE.Color("#4a3000") }));
  a.rotation.x = Math.PI / 2;
  g.add(a);
  for (const [x, y] of [[-0.15, 0.1], [0.12, -0.08], [0.05, 0.18], [-0.08, -0.15]]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.02), mat("#8a5a20"));
    q.position.set(x, y, 0.08);
    q.rotation.z = 0.6;
    g.add(q);
  }
  const queso = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.03), mat("#fff8e0"));
  queso.position.z = 0.085;
  g.add(queso);
  // brillo alrededor para que se vea de lejos
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 20), new THREE.MeshBasicMaterial({
    color: 0xffb020, transparent: true, opacity: 0.6, side: THREE.DoubleSide,
  }));
  g.add(halo);
  g.userData.tipo = tipo;
  return g;
}

/** Tinto (café colombiano): energía al máximo y turbo */
export function crearTinto() {
  const g = new THREE.Group();
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 14), mat("#f4f4f4"));
  const cafe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), mat("#3b1d0e"));
  cafe.position.y = 0.15;
  const oreja = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), mat("#f4f4f4"));
  oreja.position.x = 0.25;
  const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.03, 16), mat("#f4f4f4"));
  plato.position.y = -0.17;
  g.add(taza, cafe, oreja, plato);
  for (let k = 0; k < 3; k++) {
    const vapor = new THREE.Mesh(new THREE.SphereGeometry(0.07 + k * 0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 - k * 0.1 }));
    vapor.position.set(Math.sin(k) * 0.05, 0.3 + k * 0.15, 0);
    g.add(vapor);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 20), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.2;
  g.add(halo);
  g.scale.setScalar(1.3);
  return g;
}
