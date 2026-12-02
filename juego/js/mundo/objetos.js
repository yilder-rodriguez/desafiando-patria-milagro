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

  willys() {
    const g = new THREE.Group();
    g.add(caja(1.6, 0.8, 3.2, mat("#3a6b3a"), 0, 0.9, 0));
    g.add(caja(1.5, 0.6, 1.1, mat("#3a6b3a"), 0, 1.6, 0.6));
    g.add(caja(1.4, 0.05, 0.5, mat("#9fd3ff", { metalness: 0.5 }), 0, 1.65, 1.2));
    for (let i = 0; i < 4; i++) g.add(caja(0.6, 0.35, 0.45, mat("#a57a4a"), (i % 2) * 0.6 - 0.3, 1.5 + Math.floor(i / 2) * 0.35, -0.9));   // bultos de café
    g.add(rueda(-0.85, 0.4, 1.1, 0.42), rueda(0.85, 0.4, 1.1, 0.42), rueda(-0.85, 0.4, -1.1, 0.42), rueda(0.85, 0.4, -1.1, 0.42));
    return { grupo: g, clase: "bloque", largo: 3.4 };
  },

  coche() {
    const g = new THREE.Group();
    // caballo
    const blanco = mat("#ece6dc");
    g.add(caja(0.6, 0.7, 1.4, blanco, 0, 1.4, 1.6));
    g.add(caja(0.35, 0.8, 0.4, blanco, 0, 1.9, 2.3));
    g.add(caja(0.3, 0.3, 0.55, blanco, 0, 2.2, 2.6));
    for (const [x, z] of [[-0.2, 2.1], [0.2, 2.1], [-0.2, 1.1], [0.2, 1.1]]) g.add(caja(0.12, 1.0, 0.12, blanco, x, 0.55, z));
    // coche de Cartagena
    g.add(caja(1.5, 0.9, 1.8, mat("#1b1b1b", { metalness: 0.4 }), 0, 1.3, -0.4));
    g.add(caja(1.6, 0.08, 2.0, mat("#d4a64a", { metalness: 0.8 }), 0, 2.4, -0.4));
    for (const x of [-0.7, 0.7]) g.add(caja(0.05, 0.6, 0.05, mat("#d4a64a", { metalness: 0.8 }), x, 2.05, -1.2), caja(0.05, 0.6, 0.05, mat("#d4a64a", { metalness: 0.8 }), x, 2.05, 0.4));
    g.add(rueda(-0.8, 0.55, -0.9, 0.55), rueda(0.8, 0.55, -0.9, 0.55));
    return { grupo: g, clase: "bloque", largo: 4.0 };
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

  cono() {
    const g = new THREE.Group();
    for (const x of [-0.6, 0, 0.6]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 10), mat("#ff6a00"));
      c.position.set(x, 0.38, 0);
      g.add(c);
      const franja = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.1, 10), mat("#ffffff", { emissive: new THREE.Color("#555") }));
      franja.position.set(x, 0.45, 0);
      g.add(franja, caja(0.45, 0.05, 0.45, mat("#222"), x, 0.03, 0));
    }
    return { grupo: g, clase: "bajo", largo: 0.6 };
  },

  valla() {
    const g = new THREE.Group();
    for (const y of [0.45, 0.8]) {
      const tabla = caja(2.0, 0.22, 0.1, mat("#f4f4f4"), 0, y, 0);
      g.add(tabla);
      for (let i = 0; i < 4; i++) g.add(caja(0.25, 0.23, 0.11, mat("#e23b4e"), -0.75 + i * 0.5, y, 0));
    }
    g.add(caja(0.1, 0.95, 0.1, mat("#666"), -0.9, 0.47, 0), caja(0.1, 0.95, 0.1, mat("#666"), 0.9, 0.47, 0));
    return { grupo: g, clase: "bajo", largo: 0.4 };
  },

  hueco() {
    const g = new THREE.Group();
    const hueco = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), new THREE.MeshBasicMaterial({ color: 0x0b0b0b }));
    hueco.rotation.x = -Math.PI / 2;
    hueco.position.y = 0.03;
    hueco.scale.set(1.1, 0.75, 1);
    g.add(hueco);
    for (let i = 0; i < 7; i++) {
      const p = caja(0.25, 0.1, 0.2, mat("#55524c"), Math.cos(i) * 1.0, 0.05, Math.sin(i) * 0.75);
      p.rotation.y = i;
      g.add(p);
    }
    // el letrerito clásico: "HUECO"
    const letrero = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: texturaTexto("¡HUECO!", "#ffd23f", "#111", 256, 96), side: THREE.DoubleSide }));
    letrero.position.set(0.9, 0.9, 0.3);
    g.add(letrero, caja(0.04, 0.8, 0.04, mat("#555"), 0.9, 0.4, 0.3));
    return { grupo: g, clase: "bajo", largo: 1.4 };
  },

  costal() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const c = caja(0.65, 0.45, 0.5, mat("#a57a4a"), -0.65 + i * 0.65, 0.25, 0);
      c.rotation.y = (Math.random() - 0.5) * 0.4;
      g.add(c);
    }
    g.add(caja(0.6, 0.4, 0.5, mat("#8f6a40"), 0, 0.68, 0));
    return { grupo: g, clase: "bajo", largo: 0.6 };
  },

  barril() {
    const g = new THREE.Group();
    for (const x of [-0.55, 0.55]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.85, 12), mat("#2f80ed"));
      b.position.set(x, 0.43, 0);
      g.add(b);
      for (const y of [0.15, 0.7]) {
        const aro = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.03, 6, 16), mat("#d0d0d0", { metalness: 0.8 }));
        aro.rotation.x = Math.PI / 2;
        aro.position.set(x, y, 0);
        g.add(aro);
      }
    }
    return { grupo: g, clase: "bajo", largo: 0.8 };
  },

  tronco() {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.1, 10), mat("#6b4524"));
    t.rotation.z = Math.PI / 2;
    t.position.y = 0.37;
    g.add(t);
    return { grupo: g, clase: "bajo", largo: 0.8 };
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

  pasacalle() {
    const g = new THREE.Group();
    const textos = ["¡BIENVENIDOS!", "¡FERIA Y FIESTA!", "¡VAMOS COLOMBIA!", "¡ÚLTIMA HORA!", "¡GRAN BAZAR!"];
    const fondos = ["#e23b4e", "#2f80ed", "#ffd23f", "#2fbf6b"];
    const fondo = fondos[(Math.random() * fondos.length) | 0];
    const tela = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.7, 0.06),
      new THREE.MeshStandardMaterial({ map: texturaTexto(textos[(Math.random() * textos.length) | 0], fondo, fondo === "#ffd23f" ? "#111" : "#fff"), roughness: 0.9 })
    );
    tela.position.y = 1.65;
    tela.castShadow = true;
    g.add(tela, caja(0.08, 2.1, 0.08, mat("#555"), -1.2, 1.05, 0), caja(0.08, 2.1, 0.08, mat("#555"), 1.2, 1.05, 0));
    return { grupo: g, clase: "alto", largo: 0.4 };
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
export function crearColeccionable(tipo) {
  const g = new THREE.Group();
  if (tipo === "moneda") {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 18), mat("#ffcc33", { metalness: 0.9, roughness: 0.25, emissive: new THREE.Color("#5a3a00") }));
    m.rotation.x = Math.PI / 2;
    g.add(m);
  } else if (tipo === "arepa") {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18), mat("#f0c45a", { emissive: new THREE.Color("#4a3000") }));
    a.rotation.x = Math.PI / 2;
    g.add(a);
    for (const [x, y] of [[-0.15, 0.1], [0.12, -0.08], [0.05, 0.18], [-0.08, -0.15]]) {
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.02), mat("#8a5a20"));      // marquitas de la parrilla
      q.position.set(x, y, 0.08);
      q.rotation.z = 0.6;
      g.add(q);
    }
    const queso = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.03), mat("#fff8e0"));
    queso.position.z = 0.085;
    g.add(queso);
  } else if (tipo === "tinto") {
    const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 12), mat("#f4f4f4"));
    const cafe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), mat("#3b1d0e"));
    cafe.position.y = 0.15;
    const oreja = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 12), mat("#f4f4f4"));
    oreja.position.x = 0.25;
    const vapor = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    vapor.position.y = 0.35;
    g.add(taza, cafe, oreja, vapor);
    g.scale.setScalar(1.4);
  } else if (tipo === "sombrero") {
    const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 18), mat("#f1e7cf"));
    const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.26, 14), mat("#1a1410"));
    copa.position.y = 0.14;
    g.add(ala, copa);
    g.rotation.x = 0.4;
  }
  // brillo alrededor para que se vea de lejos
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 20), new THREE.MeshBasicMaterial({
    color: { moneda: 0xffd23f, arepa: 0xffb020, tinto: 0xff7a1a, sombrero: 0x7dffb0 }[tipo], transparent: true, opacity: 0.6, side: THREE.DoubleSide,
  }));
  g.add(halo);
  g.userData.tipo = tipo;
  return g;
}
