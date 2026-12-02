/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — personajes.js
   Todos los personajes en 3D estilo "low poly" (como juegos de 64 bits),
   hechos con formas simples y animados con código.

   Jugador ............ colombiano con sombrero vueltiao (cuerpo de humanoide.js)
   Caos de la calle ... policía, agente de tránsito, perro callejero, cobrador en moto
   El Doctor .......... el jefe de la Patria Milagro (aparece de vez en cuando)
   Corraleja .......... toro bravo
   Leyendas ........... La Llorona, La Patasola, El Mohán, El Sombrerón
   ===================================================================== */
import * as THREE from "three";
import { crearHumanoide, gorra, piel } from "./humanoide.js";
import { texturaTexto } from "./objetos.js";

/* ---------- utilidades ---------- */
const cacheMat = new Map();
export function mat(color, extra = {}) {
  const k = `${color}|${JSON.stringify(extra)}`;
  if (!cacheMat.has(k)) cacheMat.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...extra }));
  return cacheMat.get(k);
}
export function caja(w, h, d, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
export function cil(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 10) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
export function bola(r, m, x = 0, y = 0, z = 0, seg = 10) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
/** pivote para articulaciones (brazos, piernas) */
export function articulacion(x, y, z, ...hijos) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  for (const h of hijos) p.add(h);
  return p;
}

/* ---------- textura del sombrero vueltiao (franjas blancas y negras) ---------- */
let texVueltiao = null;
function texturaVueltiao() {
  if (texVueltiao) return texVueltiao;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#f1e7cf";
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = "#1a1410";
  for (let y = 0; y < 256; y += 32) {
    g.fillRect(0, y + 10, 64, 12);
    for (let x = 0; x < 64; x += 16) g.fillRect(x, y + 4, 8, 4);        // dibujito de "pintas"
  }
  texVueltiao = new THREE.CanvasTexture(c);
  texVueltiao.colorSpace = THREE.SRGBColorSpace;
  texVueltiao.wrapS = texVueltiao.wrapT = THREE.RepeatWrapping;
  texVueltiao.repeat.set(8, 1);
  return texVueltiao;
}

export function sombreroVueltiao(escala = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: texturaVueltiao(), roughness: 0.9, flatShading: true });
  const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * escala, 0.46 * escala, 0.04, 20, 1, false), m);
  const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * escala, 0.21 * escala, 0.22 * escala, 16), m);
  copa.position.y = 0.12 * escala;
  ala.castShadow = copa.castShadow = true;
  g.add(ala, copa);
  return g;
}

/* =====================================================================
   JUGADOR
   ===================================================================== */
export function crearJugador(color = "#ffd23f", perfil = {}) {
  const { sombrero = "vueltiao", camiseta = "seleccion" } = perfil || {};
  const camisa = { seleccion: "#ffd23f", color, blanca: "#f2f2f2", negra: "#1c1c22" }[camiseta] || color;
  const h = crearHumanoide({ tez: "#c98e67", camisa, pantalon: camiseta === "seleccion" ? "#1f4fa0" : "#2b3f6b", zapatos: "#f4f4f4" });
  const g = h.grupo;
  // camiseta de la Selección: cuello azul y rojo, y el número 10 atrás; las otras llevan franja tricolor
  if (camiseta === "seleccion") {
    const cuello = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 16), piel("#1f4fa0"));
    cuello.rotation.x = Math.PI / 2;
    cuello.position.y = 0.6;
    const borde = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.03, 16), piel("#e23b4e"));
    borde.scale.set(1, 1, 0.66);
    borde.position.y = 0.02;
    const numero = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.22), new THREE.MeshBasicMaterial({ map: texturaTexto("10", "#1f4fa0", "#ffd23f", 128, 128), transparent: true }));
    numero.position.set(0, 0.34, -0.14);
    numero.rotation.y = Math.PI;
    h.torso.add(cuello, borde, numero);
  } else {
    const franja = new THREE.Group();
    [["#ffd23f", 0.04], ["#2f80ed", 0], ["#e23b4e", -0.035]].forEach(([c, y]) => {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.2, 0.035, 16), piel(c));
      f.scale.set(1, 1, 0.66);
      f.position.y = y;
      franja.add(f);
    });
    franja.position.y = 0.14;
    h.torso.add(franja);
  }
  // mochila wayuu
  const mochila = caja(0.3, 0.36, 0.12, mat("#d9367a"), 0, 0.3, -0.19);
  mochila.add(caja(0.3, 0.07, 0.13, mat("#ffb020"), 0, -0.08, 0));
  h.torso.add(mochila);
  // sombrero elegido en el celular
  if (sombrero === "vueltiao") {
    const s = sombreroVueltiao(0.85);
    s.position.y = 0.2;
    h.cabeza.add(s);
  } else if (sombrero === "gorra") {
    h.cabeza.add(gorra(color, "#1a1a1a"));
  } else if (sombrero === "llanero") {
    const s = new THREE.Group();
    s.add(cil(0.3, 0.32, 0.03, mat("#d8c088"), 0, 0.2, 0, 20), cil(0.12, 0.135, 0.13, mat("#d8c088"), 0, 0.27, 0, 14), cil(0.137, 0.137, 0.035, mat("#3a2414"), 0, 0.23, 0, 14));
    h.cabeza.add(s);
  }
  // anillo de color del jugador en el piso (para reconocerse)
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.y = 0.03;
  g.add(anillo);
  return { grupo: g, cabeza: h.cabeza, animar: h.animar };
}

/* =====================================================================
   CAOS DE LA CALLE (gente de uniforme)
   ===================================================================== */
/** chaleco reflectivo encima del pecho */
function chaleco(h, color, texto) {
  const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.178, 0.26, 4, 12), piel(color, { emissive: new THREE.Color(color).multiplyScalar(0.25) }));
  c.scale.set(1.28, 0.95, 0.82);
  c.position.y = 0.3;
  c.castShadow = true;
  h.torso.add(c);
  const banda = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.04, 16), piel("#e8e8e8", { emissive: new THREE.Color("#555") }));
  banda.scale.set(1, 1, 0.64);
  banda.position.y = 0.24;
  h.torso.add(banda);
  if (texto) {
    const letrero = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), new THREE.MeshBasicMaterial({ map: texturaTexto(texto, "#1a1a1a", "#fff", 256, 60), transparent: true }));
    letrero.position.set(0, 0.36, -0.15);
    letrero.rotation.y = Math.PI;
    h.torso.add(letrero);
  }
}

export function crearAgenteTransito() {
  const h = crearHumanoide({ tez: "#b07a55", camisa: "#c6f000", pantalon: "#1d2a3a", zapatos: "#111" });
  chaleco(h, "#c6f000", "TRÁNSITO");
  const gorro = gorra("#f2f2f2", "#111");
  h.cabeza.add(gorro);
  h.cabeza.add(caja(0.05, 0.03, 0.04, mat("#c0c0c0", { metalness: 0.8 }), 0, 0.03, 0.12));   // pito en la boca
  return {
    grupo: h.grupo,
    nombre: "Agente de tránsito",
    ojos: { y: 1.79, z: 0.12 },
    animar(t, vel = 1, estado) {
      h.animar(t, vel, estado);
      if (estado !== "atrapado") {
        h.brazos[0].rotation.x = -2.6 + Math.sin(t * 9) * 0.4;     // brazo arriba: "¡pare!"
        h.brazos[0].userData.codo.rotation.x = 0;
      }
      h.cabeza.rotation.z = Math.sin(t * 5) * 0.08;
    },
  };
}

/** Policía (los "tombos"): uniforme verde y chaleco fosforescente */
export function crearPolicia() {
  const h = crearHumanoide({ tez: ["#c08a5c", "#9a6a44", "#d9a878"][(Math.random() * 3) | 0], camisa: "#3d5a3a", mangas: "larga", pantalon: "#2f4a2c", zapatos: "#111" });
  chaleco(h, "#9cff2e", "POLICÍA");
  h.cabeza.add(gorra("#2f4a2c", "#1a1a1a"));
  // bolillo en la mano
  const bolillo = cil(0.025, 0.025, 0.5, mat("#111"), 0, -0.3, 0.12, 8);
  bolillo.rotation.x = Math.PI / 2;
  h.brazos[1].userData.codo.add(bolillo);
  return {
    grupo: h.grupo,
    nombre: "el Policía",
    ojos: { y: 1.79, z: 0.12 },
    animar(t, vel = 1, estado) {
      h.animar(t, vel, estado);
      if (estado !== "atrapado" && vel > 0.5) h.brazos[1].rotation.x = -1.6 + Math.sin(t * 8) * 0.5;     // agita el bolillo
    },
  };
}

/** El Doctor: el "jefe" de la Patria Milagro (personaje inventado) */
export function crearDoctor() {
  const h = crearHumanoide({ tez: "#e0b48c", camisa: "#1c1c22", mangas: "larga", pantalon: "#1c1c22", zapatos: "#0a0a0a", pelo: "corto", colorPelo: "#8a8a8a", grueso: 1.08 });
  // camisa blanca, corbata roja y gafas oscuras
  const camisa = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.3), piel("#f4f4f4"));
  camisa.position.set(0, 0.36, 0.138);
  const corbata = caja(0.045, 0.26, 0.02, mat("#c8102e"), 0, 0.34, 0.145);
  h.torso.add(camisa, corbata);
  // gafas oscuras: dos lentes y el puente
  const lente = piel("#050505", { metalness: 0.9, roughness: 0.1 });
  for (const lx of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 14), lente);
    l.rotation.x = Math.PI / 2;
    l.position.set(lx * 0.043, 0.13, 0.12);
    h.cabeza.add(l);
  }
  h.cabeza.add(caja(0.03, 0.008, 0.008, lente, 0, 0.135, 0.122));
  // banda tricolor en el pecho
  const banda = caja(0.06, 0.5, 0.02, mat("#ffd23f"), 0.08, 0.32, 0.14);
  banda.rotation.z = 0.6;
  h.torso.add(banda);
  return {
    grupo: h.grupo,
    nombre: "El Doctor",
    animar(t, vel = 0, estado) {
      h.animar(t, vel, estado);
      if (vel < 0.2) {
        // señala con el dedo mientras habla
        h.brazos[1].rotation.x = -1.5 + Math.sin(t * 3) * 0.15;
        h.brazos[1].userData.codo.rotation.x = 0;
        h.brazos[0].rotation.z = 0.15;
        h.cabeza.rotation.y = Math.sin(t * 1.5) * 0.25;
      }
    },
  };
}

/* =====================================================================
   PIEZAS REDONDEADAS (para animales y leyendas)
   ===================================================================== */
const suave = (color, extra = {}) => piel(color, extra);
function cap(r, largo, m, x = 0, y = 0, z = 0, seg = 8) {
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, largo, 3, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
function esf(r, m, x = 0, y = 0, z = 0, seg = 12) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.75 | 0)), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
/** ojo que brilla (no le afecta la luz) */
function ojoBrillo(color, r, x, y, z) {
  return esf(r, new THREE.MeshBasicMaterial({ color }), x, y, z, 8);
}
/** pata de 2 segmentos (muslo → rodilla → pata) para animales de 4 patas */
function pataAnimal(m, mPezuna, x, y, z, largo, grosor) {
  const cadera = new THREE.Group();
  cadera.position.set(x, y, z);
  cadera.add(cap(grosor, largo * 0.45, m, 0, -largo * 0.25, 0));
  const rodilla = new THREE.Group();
  rodilla.position.y = -largo * 0.5;
  rodilla.add(cap(grosor * 0.7, largo * 0.4, m, 0, -largo * 0.22, 0));
  rodilla.add(cil(grosor * 0.85, grosor, largo * 0.1, mPezuna, 0, -largo * 0.48, 0.01, 8));
  cadera.add(rodilla);
  cadera.userData.rodilla = rodilla;
  return cadera;
}
/** tela que ondula (vestidos y capas de fantasma): perfil de torno con borde irregular */
function vestidoFantasma(radioArriba, radioAbajo, alto, m, irregular = 0.12) {
  const pts = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    pts.push(new THREE.Vector2(radioArriba + (radioAbajo - radioArriba) * Math.pow(t, 1.4), alto * (1 - t)));
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  // borde de abajo rasgado
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0.01) pos.setY(i, -Math.random() * irregular * alto);
  }
  geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m);
  o.castShadow = true;
  return o;
}

/* =====================================================================
   PERRO CRIOLLO
   ===================================================================== */
export function crearPerro(color = "#8a5a2b") {
  const g = new THREE.Group();
  const m = suave(color);
  const mancha = suave("#f0e6d2");
  const oscuro = suave("#2a1a10");
  const cuerpo = new THREE.Group();
  cuerpo.position.y = 0.55;
  const tronco = cap(0.17, 0.42, m, 0, 0, 0);
  tronco.rotation.x = Math.PI / 2;
  tronco.scale.set(1, 1, 0.92);
  cuerpo.add(tronco, esf(0.19, m, 0, 0.02, 0.25), esf(0.08, mancha, 0.1, 0.06, 0.05, 8), esf(0.07, mancha, -0.08, 0.1, -0.15, 8));
  // collar rojo con placa
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 16), suave("#e23b4e"));
  collar.position.set(0, 0.16, 0.36);
  collar.rotation.x = 1.1;
  cuerpo.add(collar, esf(0.025, suave("#ffd23f", { metalness: 0.8 }), 0, 0.08, 0.43, 8));
  g.add(cuerpo);
  const patas = [[-0.1, 0.27], [0.1, 0.27], [-0.1, -0.25], [0.1, -0.25]].map(([x, z]) => {
    const pa = pataAnimal(m, oscuro, x, 0.5, z, 0.5, 0.05);
    g.add(pa);
    return pa;
  });
  // cabeza
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.8, 0.45);
  cabeza.add(esf(0.13, m, 0, 0, 0));
  const hocico = cap(0.065, 0.1, m, 0, -0.04, 0.13);
  hocico.rotation.x = Math.PI / 2;
  cabeza.add(hocico, esf(0.035, oscuro, 0, -0.02, 0.24, 8));
  for (const lx of [-1, 1]) {
    cabeza.add(esf(0.025, suave("#1a1008"), lx * 0.06, 0.04, 0.1, 8));
    const oreja = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 6), suave("#5a3818"));
    oreja.position.set(lx * 0.09, 0.1, -0.02);
    oreja.rotation.z = -lx * 0.9;
    cabeza.add(oreja);
  }
  const lengua = cap(0.025, 0.05, suave("#e85a6e"), 0, -0.1, 0.17);
  cabeza.add(lengua);
  g.add(cabeza);
  // cola parada que se menea
  const cola = new THREE.Group();
  cola.position.set(0, 0.62, -0.38);
  const c1 = cap(0.03, 0.18, m, 0, 0.1, -0.03);
  c1.rotation.x = -0.6;
  cola.add(c1);
  g.add(cola);
  return {
    grupo: g,
    nombre: "Perro callejero",
    animar(t, vel = 1) {
      const f = t * 15 * Math.max(0.3, vel);
      const a = 0.75 * Math.min(1, vel);
      patas[0].rotation.x = patas[3].rotation.x = Math.sin(f) * a;
      patas[1].rotation.x = patas[2].rotation.x = -Math.sin(f) * a;
      patas.forEach((pa, i) => (pa.userData.rodilla.rotation.x = Math.max(0, Math.sin(f + (i % 3 ? Math.PI : 0))) * -a * 0.9));
      cuerpo.position.y = 0.55 + Math.abs(Math.sin(f)) * 0.04 * vel;
      cola.rotation.z = Math.sin(t * 18) * 0.7;
      cabeza.rotation.x = Math.sin(f) * 0.08;
      lengua.scale.y = 1 + Math.sin(t * 12) * 0.2;      // jadea
    },
    ojos: { y: 0.84, z: 0.56 },
    sinOjos: true,
  };
}

/* =====================================================================
   COBRADOR "GOTA A GOTA" EN MOTO
   ===================================================================== */
export function crearCobradorMoto() {
  const g = new THREE.Group();
  const llanta = suave("#141414", { roughness: 0.9 });
  const cromo = suave("#c8c8c8", { metalness: 0.9, roughness: 0.25 });
  const rojo = suave("#c8102e", { metalness: 0.4, roughness: 0.35 });
  const ruedas = [0.68, -0.68].map((z) => {
    const r = new THREE.Group();
    r.position.set(0, 0.34, z);
    const goma = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 20), llanta);
    goma.rotation.y = Math.PI / 2;
    const rin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), cromo);
    rin.rotation.z = Math.PI / 2;
    r.add(goma, rin);
    g.add(r);
    return r;
  });
  // chasis
  const tanque = cap(0.16, 0.35, rojo, 0, 0.78, 0.18);
  tanque.rotation.x = Math.PI / 2 - 0.15;
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.4), suave("#2a2a2e", { metalness: 0.6 }));
  motor.position.set(0, 0.48, 0);
  const sillin = cap(0.11, 0.4, suave("#111"), 0, 0.82, -0.3);
  sillin.rotation.x = Math.PI / 2;
  sillin.scale.set(1.2, 1, 0.6);
  const horquilla = cil(0.025, 0.025, 0.7, cromo, 0, 0.62, 0.58, 6);
  horquilla.rotation.x = -0.35;
  const manubrio = cil(0.02, 0.02, 0.7, cromo, 0, 1.0, 0.48, 6);
  manubrio.rotation.z = Math.PI / 2;
  const farola = esf(0.09, new THREE.MeshBasicMaterial({ color: 0xfff3c0 }), 0, 0.88, 0.66, 10);
  const exhosto = cil(0.04, 0.05, 0.6, cromo, 0.16, 0.38, -0.35, 8);
  exhosto.rotation.x = Math.PI / 2 - 0.15;
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshBasicMaterial({ map: texturaTexto("PLATA 777", "#111", "#ffd23f", 128, 64), side: THREE.DoubleSide }));
  placa.position.set(0, 0.6, -0.86);
  placa.rotation.y = Math.PI;
  g.add(tanque, motor, sillin, horquilla, manubrio, farola, exhosto, placa);
  // el conductor (sentado)
  const h = crearHumanoide({ tez: "#a8724f", camisa: "#f2f2f2", pantalon: "#2a3a5a", zapatos: "#1a1a1a", pelo: "calvo" });
  h.grupo.position.set(0, -0.12, -0.3);
  h.piernas.forEach((pa) => { pa.rotation.x = -1.35; pa.userData.rodilla.rotation.x = 1.5; pa.rotation.z = (pa.position.x > 0 ? -1 : 1) * 0.15; });
  h.brazos[0].rotation.x = -1.25;
  h.brazos[0].userData.codo.rotation.x = -0.2;
  h.torso.rotation.x = 0.25;
  // casco brillante con visor y canguro
  const casco = esf(0.16, suave("#1b1b1b", { metalness: 0.5, roughness: 0.2 }), 0, 0.12, 0);
  casco.scale.set(1, 1.05, 1.1);
  const visor = esf(0.13, suave("#6fb7ff", { metalness: 0.7, roughness: 0.05 }), 0, 0.1, 0.06);
  visor.scale.set(1.1, 0.6, 1);
  h.cabeza.add(casco, visor);
  h.torso.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), suave("#3b2a1a")).translateY(0.05).translateZ(0.14));
  // la libreta de cobros en la otra mano
  const libreta = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.03), suave("#f4e9c8"));
  libreta.position.set(0, -0.32, 0.06);
  h.brazos[1].userData.codo.add(libreta);
  g.add(h.grupo);
  return {
    grupo: g,
    nombre: "Cobrador gota a gota",
    animar(t, vel = 1) {
      ruedas.forEach((r) => (r.rotation.x = t * 22 * vel));
      g.rotation.z = Math.sin(t * 3) * 0.05;
      h.brazos[1].rotation.x = -2.2 + Math.sin(t * 7) * 0.5;     // agita la libreta: "¡me debe!"
      h.brazos[1].userData.codo.rotation.x = -0.5;
      h.cabeza.rotation.y = Math.sin(t * 2) * 0.25;
    },
    ojos: { y: 1.7, z: 0 },
    sinOjos: true,
  };
}

/* =====================================================================
   TORO DE CORRALEJA
   ===================================================================== */
export function crearToro() {
  const g = new THREE.Group();
  const negro = suave("#1c1410", { roughness: 0.55 });
  const hueso = suave("#efe6d0", { roughness: 0.4 });
  const pezuna = suave("#0a0a0a");
  const cuerpo = new THREE.Group();
  cuerpo.position.y = 1.05;
  const tronco = cap(0.45, 0.95, negro);
  tronco.rotation.x = Math.PI / 2;
  tronco.scale.set(1, 1, 1.05);
  cuerpo.add(tronco);
  cuerpo.add(esf(0.5, negro, 0, 0.18, 0.45, 14));                  // joroba/morrillo
  cuerpo.add(esf(0.42, negro, 0, -0.05, -0.55, 12));               // anca
  const papada = cap(0.15, 0.3, negro, 0, -0.35, 0.65);
  cuerpo.add(papada);
  g.add(cuerpo);
  const patas = [[-0.27, 0.58], [0.27, 0.58], [-0.27, -0.58], [0.27, -0.58]].map(([x, z]) => {
    const pa = pataAnimal(negro, pezuna, x, 0.85, z, 0.85, 0.12);
    g.add(pa);
    return pa;
  });
  // cabeza con cuernos curvos de verdad
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.3, 1.05);
  const craneo = cap(0.24, 0.3, negro, 0, -0.05, 0.08);
  craneo.rotation.x = Math.PI / 2 + 0.5;
  cabeza.add(craneo, esf(0.2, suave("#3a2a24"), 0, -0.28, 0.3, 10));
  for (const lx of [-1, 1]) {
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx * 0.15, 0.12, 0),
      new THREE.Vector3(lx * 0.42, 0.18, 0.02),
      new THREE.Vector3(lx * 0.55, 0.38, 0.12),
      new THREE.Vector3(lx * 0.48, 0.6, 0.22),
    ]);
    const cuerno = new THREE.Mesh(new THREE.TubeGeometry(curva, 10, 0.045, 6), hueso);
    // punta afilada
    const punta = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), suave("#3a3030"));
    punta.position.set(lx * 0.47, 0.66, 0.25);
    punta.rotation.x = 0.4;
    cabeza.add(cuerno, punta);
    cabeza.add(ojoBrillo(0xff2a2a, 0.04, lx * 0.17, 0.04, 0.24));
    const oreja = cap(0.04, 0.08, negro, lx * 0.25, 0.05, -0.02);
    oreja.rotation.z = lx * 1.2;
    cabeza.add(oreja);
    cabeza.add(esf(0.03, suave("#0a0a0a"), lx * 0.07, -0.33, 0.48, 6));      // fosas nasales
  }
  const argolla = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14), suave("#d4a64a", { metalness: 1, roughness: 0.3 }));
  argolla.position.set(0, -0.4, 0.46);
  cabeza.add(argolla);
  // vapor que bota por la nariz cuando bufa
  const vapor = [-1, 1].map((lx) => {
    const v = esf(0.06, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }), lx * 0.07, -0.36, 0.55, 8);
    v.castShadow = false;
    cabeza.add(v);
    return v;
  });
  g.add(cabeza);
  // cola con borla
  const cola = new THREE.Group();
  cola.position.set(0, 1.25, -0.98);
  cola.add(cil(0.025, 0.02, 0.7, negro, 0, -0.35, 0, 6), esf(0.07, negro, 0, -0.72, 0, 8));
  g.add(cola);
  return {
    grupo: g,
    nombre: "Toro de corraleja",
    animar(t, vel = 1) {
      const f = t * 12 * Math.max(0.3, vel);
      const a = 0.7 * Math.min(1.3, vel);
      // galope: las de adelante juntas, las de atrás juntas
      patas[0].rotation.x = patas[1].rotation.x = Math.sin(f) * a;
      patas[2].rotation.x = patas[3].rotation.x = Math.sin(f + 2) * a;
      patas.forEach((pa) => (pa.userData.rodilla.rotation.x = -Math.max(0, Math.sin(f + (pa.position.z > 0 ? 1 : 3))) * a));
      cuerpo.rotation.x = Math.sin(f) * 0.06 * vel;
      cuerpo.position.y = 1.05 + Math.abs(Math.sin(f)) * 0.06 * vel;
      cabeza.rotation.x = 0.35 + Math.sin(f) * 0.15;          // cabeza baja: ¡embiste!
      cola.rotation.z = Math.sin(t * 7) * 0.6;
      // bufido cada tanto
      const b = (t * 0.7) % 1;
      vapor.forEach((v) => {
        v.material.opacity = b < 0.25 ? 0.5 * (1 - b / 0.25) : 0;
        v.scale.setScalar(1 + b * 6);
        v.position.z = 0.55 + b * 0.5;
      });
    },
    sinOjos: true,
  };
}

/* =====================================================================
   LEYENDAS COLOMBIANAS
   ===================================================================== */
/** material de fantasma (traslúcido y con brillo frío) */
const fantasma = (color, brillo) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.82, emissive: new THREE.Color(brillo), emissiveIntensity: 0.7, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false });

export function crearLlorona() {
  const g = new THREE.Group();
  const tela = fantasma("#e8eef7", "#4a6b8a");
  const pielPalida = fantasma("#dfe6ef", "#3a5068");
  // cuerpo de mujer + vestido blanco largo que arrastra
  const h = crearHumanoide({ material: pielPalida, mujer: true, pelo: "largo", colorPelo: "#07070c", cejas: false });
  h.piernas.forEach((pa) => (pa.visible = false));
  const vestido = vestidoFantasma(0.2, 0.7, 1.35, tela, 0.2);
  vestido.position.y = 0;
  h.torso.add(vestido);
  vestido.position.y = -1.0;
  // velo/pelo negro larguísimo por la espalda y la cara
  const melena = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const mech = cap(0.035, 0.75, suave("#07070c"), (k - 3) * 0.035, -0.32, -0.07 - Math.abs(k - 3) * 0.01, 6);
    melena.add(mech);
  }
  melena.add(cap(0.04, 0.4, suave("#07070c"), -0.07, -0.08, 0.09, 6), cap(0.04, 0.4, suave("#07070c"), 0.07, -0.08, 0.09, 6));   // mechas sobre la cara
  melena.position.y = 0.1;
  h.cabeza.add(melena);
  // ojos azules que brillan entre el pelo
  for (const lx of [-1, 1]) h.cabeza.add(ojoBrillo(0x7fd3ff, 0.018, lx * 0.042, 0.13, 0.12));
  // manos tapándose la cara: "¡Ay, mis hijos!"
  h.brazos.forEach((b, i) => { b.rotation.set(-2.3, 0, i ? -0.5 : 0.5); b.userData.codo.rotation.x = -1.6; });
  g.add(h.grupo);
  h.grupo.position.y = 0.35;
  const luz = new THREE.PointLight(0x7fd3ff, 3, 6, 1.5);
  luz.position.y = 1.8;
  g.add(luz);
  return {
    grupo: g,
    nombre: "La Llorona",
    animar(t) {
      h.grupo.position.y = 0.35 + Math.sin(t * 2) * 0.12;
      vestido.rotation.y = Math.sin(t * 1.3) * 0.4;
      vestido.scale.set(1 + Math.sin(t * 3) * 0.05, 1, 1 + Math.cos(t * 3) * 0.05);
      h.torso.rotation.x = 0.15 + Math.sin(t * 5) * 0.06;            // solloza
      h.cabeza.rotation.z = Math.sin(t * 2.4) * 0.12;
      melena.rotation.x = Math.sin(t * 2) * 0.1;
      luz.intensity = 2.5 + Math.sin(t * 7) * 0.8;
    },
    flota: true,
    sinOjos: true,
  };
}

export function crearPatasola() {
  const g = new THREE.Group();
  const h = crearHumanoide({ tez: "#8a7a62", camisa: "#2f4a2a", mujer: true, falda: "#24381f", pelo: "largo", colorPelo: "#2b1a0e", zapatos: "#5a4a32", cejas: false });
  // una sola pata (la del centro) y vestido rasgado
  h.piernas[0].visible = false;
  h.piernas[1].position.x = 0;
  const harapos = vestidoFantasma(0.2, 0.45, 0.7, suave("#24381f", { side: THREE.DoubleSide }), 0.35);
  harapos.position.y = -0.75;
  h.torso.add(harapos);
  // melena salvaje
  const melena = new THREE.Group();
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2;
    const m = cap(0.04, 0.4 + Math.random() * 0.35, suave("#2b1a0e"), Math.sin(a) * 0.1, -0.1, Math.cos(a) * 0.1 - 0.03, 5);
    m.rotation.set(Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6);
    melena.add(m);
  }
  melena.position.y = 0.2;
  h.cabeza.add(melena);
  for (const lx of [-1, 1]) h.cabeza.add(ojoBrillo(0xff3b1f, 0.02, lx * 0.042, 0.13, 0.115));
  // colmillos y garras
  h.cabeza.add(new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 4), suave("#fff")).translateX(-0.02).translateY(0.02).translateZ(0.113));
  h.cabeza.add(new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 4), suave("#fff")).translateX(0.02).translateY(0.02).translateZ(0.113));
  h.brazos.forEach((b) => {
    for (let k = 0; k < 3; k++) {
      const garra = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 4), suave("#e8e0c8"));
      garra.position.set((k - 1) * 0.025, -0.37, 0.03);
      garra.rotation.x = Math.PI;
      b.userData.codo.add(garra);
    }
  });
  g.add(h.grupo);
  return {
    grupo: g,
    nombre: "La Patasola",
    animar(t, vel = 1) {
      const s = Math.abs(Math.sin(t * 7 * Math.max(0.4, vel)));          // brinca en una sola pata
      g.position.y = (g.userData.yBase || 0) + s * 0.55;
      h.piernas[1].userData.rodilla.rotation.x = (1 - s) * 0.9;
      h.piernas[1].rotation.x = -(1 - s) * 0.4;
      h.brazos.forEach((b, i) => { b.rotation.x = -1.9 + Math.sin(t * 9 + i * 2) * 0.6; b.userData.codo.rotation.x = -0.4; });
      h.cabeza.rotation.z = Math.sin(t * 4) * 0.18;
      melena.rotation.y = Math.sin(t * 6) * 0.3;
      harapos.rotation.y = Math.sin(t * 5) * 0.3;
    },
    salta: true,
    sinOjos: true,
  };
}

export function crearMohan() {
  const g = new THREE.Group();
  const pelaje = "#5b4632";
  const h = crearHumanoide({ tez: "#7a5a3e", camisa: pelaje, pantalon: pelaje, zapatos: "#3a2a1a", pelo: "largo", colorPelo: "#cfc8bb", grueso: 1.45, cejas: false });
  h.grupo.scale.setScalar(1.15);
  // pelos por todo el cuerpo (mechones)
  const mPelo = suave("#4a3826", { roughness: 1 });
  for (let k = 0; k < 18; k++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), mPelo);
    const a = Math.random() * Math.PI * 2;
    m.position.set(Math.sin(a) * 0.24, 0.15 + Math.random() * 0.45, Math.cos(a) * 0.18);
    m.rotation.set(Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2);
    h.torso.add(m);
  }
  // barbota blanca hasta el pecho y cejas pobladas
  const barba = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 10), suave("#e0d8c8", { roughness: 1 }));
  barba.position.set(0, -0.24, 0.07);
  barba.rotation.x = Math.PI + 0.25;
  h.cabeza.add(barba);
  for (const lx of [-1, 1]) {
    h.cabeza.add(ojoBrillo(0xffd23f, 0.022, lx * 0.042, 0.13, 0.112));
    h.cabeza.add(cap(0.02, 0.05, suave("#e0d8c8"), lx * 0.045, 0.17, 0.105, 5).rotateZ(Math.PI / 2));
  }
  // sombrero de paja raído
  const sombrero = new THREE.Group();
  sombrero.add(cil(0.34, 0.36, 0.025, suave("#b8a060", { roughness: 1 }), 0, 0.21, 0, 16), cil(0.14, 0.16, 0.14, suave("#b8a060", { roughness: 1 }), 0, 0.28, 0, 12));
  sombrero.rotation.z = 0.15;
  h.cabeza.add(sombrero);
  // tabaco encendido (el Mohán siempre está fumando)
  const tabaco = cil(0.013, 0.013, 0.14, suave("#5a3a1a"), 0.03, 0.035, 0.17, 6);
  tabaco.rotation.x = Math.PI / 2;
  const brasa = ojoBrillo(0xff5a10, 0.017, 0.03, 0.035, 0.24);
  h.cabeza.add(tabaco, brasa);
  g.add(h.grupo);
  return {
    grupo: g,
    nombre: "El Mohán",
    animar(t, vel = 1) {
      h.animar(t, Math.max(0.3, vel) * 0.8, "corre");
      h.brazos[0].rotation.x = -1.3 + Math.sin(t * 8) * 0.4;            // brazos estirados para agarrar
      h.brazos[1].rotation.x = -1.3 - Math.sin(t * 8) * 0.4;
      h.cabeza.rotation.y = Math.sin(t * 1.5) * 0.3;
      brasa.scale.setScalar(1 + Math.sin(t * 9) * 0.3);
    },
    sinOjos: true,
  };
}

export function crearSombreron() {
  const g = new THREE.Group();
  const negro = suave("#0d0d10", { roughness: 0.8 });
  const h = crearHumanoide({ tez: "#1a1418", camisa: "#0d0d10", mangas: "larga", pantalon: "#0d0d10", zapatos: "#050505", pelo: "calvo", cejas: false, escala: 1.12 });
  h.piernas.forEach((pa) => (pa.visible = false));
  // capa larga que flota
  const capa = vestidoFantasma(0.26, 0.7, 1.75, suave("#16121c", { side: THREE.DoubleSide, roughness: 0.9 }), 0.18);
  capa.position.y = -1.25;
  h.torso.add(capa);
  // el SOMBRERO gigante con cinta roja
  const sombrero = new THREE.Group();
  sombrero.position.y = 0.2;
  sombrero.add(cil(0.62, 0.66, 0.04, negro, 0, 0, 0, 24), cil(0.2, 0.24, 0.42, negro, 0, 0.22, 0, 16), cil(0.245, 0.245, 0.07, suave("#8a1b1b"), 0, 0.06, 0, 16));
  h.cabeza.add(sombrero);
  for (const lx of [-1, 1]) h.cabeza.add(ojoBrillo(0xff2020, 0.024, lx * 0.045, 0.12, 0.11));
  // la cadena que arrastra
  const cadena = new THREE.Group();
  for (let k = 0; k < 9; k++) {
    const eslabon = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 10), suave("#8a8a90", { metalness: 0.9, roughness: 0.3 }));
    eslabon.position.y = -k * 0.07;
    eslabon.rotation.y = k % 2 ? Math.PI / 2 : 0;
    cadena.add(eslabon);
  }
  cadena.position.set(0, -0.35, 0.02);
  h.brazos[1].userData.codo.add(cadena);
  h.brazos[1].rotation.x = -0.5;
  g.add(h.grupo);
  h.grupo.position.y = 0.5;
  const luz = new THREE.PointLight(0xff3020, 2.5, 5, 1.5);
  luz.position.set(0, 2.1, 0.6);
  g.add(luz);
  return {
    grupo: g,
    nombre: "El Sombrerón",
    animar(t) {
      h.grupo.position.y = 0.5 + Math.sin(t * 1.7) * 0.1;
      sombrero.rotation.y = Math.sin(t * 1.5) * 0.2;
      capa.rotation.y = Math.sin(t * 1.2) * 0.5;
      capa.scale.x = 1 + Math.sin(t * 4) * 0.06;
      cadena.rotation.z = Math.sin(t * 3) * 0.5;
      h.brazos[0].rotation.x = -1.6 + Math.sin(t * 2) * 0.2;        // te señala
      luz.intensity = 2 + Math.sin(t * 9) * 0.8;
    },
    flota: true,
    sinOjos: true,
  };
}
