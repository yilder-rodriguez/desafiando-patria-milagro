/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — bogota.js
   Genera un barrio de Bogotá en 3D para jugar en primera persona:
   cuadrícula de calles y carreras, casas de ladrillo o coloniales
   (La Candelaria), plaza con catedral, parque, cerros orientales con
   Monserrate, estación de TransMilenio (la salida), postes con cables,
   carros parqueados, carretas de vendedores, grafitis y faroles.
   ===================================================================== */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mat } from "./personajes.js";
import { crearObstaculo, texturaTexto } from "./objetos.js";

export const N = 8;            // manzanas por lado (8 × 8 = 64 manzanas, ~280 m de lado)
export const MANZANA = 24;     // tamaño de una manzana (con andén)
export const CALLE = 10;       // ancho de la calle
export const PASO = MANZANA + CALLE;
export const LIMITE = (N * PASO + CALLE) / 2;      // 141 m
const ANDEN = 2.6;
const CELDA = 2;               // celda de la grilla de navegación

export const centroManzana = (k) => -LIMITE + CALLE + MANZANA / 2 + k * PASO;
export const centroCalle = (k) => -LIMITE + CALLE / 2 + k * PASO;

/* =====================================================================
   TEXTURAS PINTADAS CON CANVAS
   ===================================================================== */
function lienzo(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}
function aTextura(c, repetir = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function ruido(g, w, h, fuerza = 18, cantidad = 4000) {
  for (let i = 0; i < cantidad; i++) {
    const v = (Math.random() - 0.5) * fuerza;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}

/** Fachada: 6 m de ancho × 12 m de alto (4 pisos) */
function texturaFachada(estilo, base, noche) {
  const [c, g] = lienzo(256, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 512);

  if (estilo === "ladrillo") {
    // ladrillo bogotano con pañete de mortero
    for (let y = 0; y < 512; y += 10) {
      for (let x = (y / 10) % 2 ? -12 : 0; x < 256; x += 24) {
        const tono = 0.85 + Math.random() * 0.3;
        g.fillStyle = `rgb(${Math.min(255, 160 * tono)},${Math.min(255, 70 * tono)},${Math.min(255, 45 * tono)})`;
        g.fillRect(x + 1, y + 1, 22, 8);
      }
    }
  } else {
    ruido(g, 256, 512, 22, 6000);
  }

  // ventanas: 2 por piso, 4 pisos (el de abajo es para la puerta/tienda)
  for (let piso = 1; piso < 4; piso++) {
    for (let k = 0; k < 2; k++) {
      const x = 34 + k * 128;
      const y = 512 - piso * 128 - 100;
      const prendida = noche && Math.random() < 0.55;
      if (estilo === "colonial") {
        // ventana de madera con balcón
        g.fillStyle = "#3a2414";
        g.fillRect(x - 10, y - 6, 80, 96);
        g.fillStyle = prendida ? "#ffcf7a" : "#1a222c";
        g.fillRect(x, y, 60, 76);
        g.fillStyle = ["#2a5a3a", "#22477a", "#7a2a2a"][(x + y) % 3];
        g.fillRect(x - 14, y + 70, 88, 22);
        g.fillStyle = "rgba(0,0,0,.35)";
        for (let b = 0; b < 88; b += 8) g.fillRect(x - 14 + b, y + 70, 3, 22);
        // matas de geranios
        for (let f = 0; f < 5; f++) { g.fillStyle = ["#e0368c", "#e23b4e", "#ff8a3d"][f % 3]; g.beginPath(); g.arc(x - 6 + f * 18, y + 66, 6, 0, 7); g.fill(); }
      } else {
        g.fillStyle = "#e9e4da";
        g.fillRect(x - 6, y - 6, 72, 88);
        g.fillStyle = prendida ? "#ffd58a" : "#202a36";
        g.fillRect(x, y, 60, 76);
        g.fillStyle = "rgba(255,255,255,.18)";
        g.fillRect(x + 4, y + 4, 22, 30);
        // rejas
        g.strokeStyle = "#1a1a1a";
        g.lineWidth = 3;
        for (let r = 0; r < 60; r += 12) { g.beginPath(); g.moveTo(x + r + 6, y); g.lineTo(x + r + 6, y + 76); g.stroke(); }
        if (prendida) { g.fillStyle = "rgba(255,200,120,.25)"; g.fillRect(x - 8, y - 8, 76, 92); }
      }
    }
  }
  // primer piso: puerta y portón / tienda
  g.fillStyle = "rgba(0,0,0,.28)";
  g.fillRect(0, 470, 256, 42);
  g.fillStyle = estilo === "colonial" ? ["#2a5a3a", "#22477a", "#8a2a1a"][Math.floor(Math.random() * 3)] : "#4a4a4f";
  g.fillRect(30, 400, 70, 112);
  g.fillStyle = "rgba(255,255,255,.12)";
  g.fillRect(36, 406, 58, 4);
  g.fillStyle = noche ? "#ffcf7a" : "#202a36";
  g.fillRect(140, 410, 90, 60);
  return aTextura(c);
}

function texturaAsfalto(estilo) {
  const [c, g] = lienzo(512, 512);
  if (estilo === "candelaria") {
    // empedrado colonial
    g.fillStyle = "#5c574f";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 22) {
      for (let x = (y / 22) % 2 ? -14 : 0; x < 512; x += 28) {
        const v = 70 + Math.random() * 50;
        g.fillStyle = `rgb(${v + 10},${v + 5},${v})`;
        g.beginPath();
        g.roundRect(x + 2, y + 2, 24, 18, 6);
        g.fill();
      }
    }
  } else {
    g.fillStyle = "#34363b";
    g.fillRect(0, 0, 512, 512);
    ruido(g, 512, 512, 40, 30000);
    // parches y grietas (las calles de Bogotá…)
    for (let i = 0; i < 10; i++) {
      g.fillStyle = `rgba(20,20,22,${0.3 + Math.random() * 0.3})`;
      g.beginPath();
      g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 40, 10 + Math.random() * 25, Math.random() * 3, 0, 7);
      g.fill();
    }
  }
  const t = aTextura(c);
  t.repeat.set(LIMITE / 6, LIMITE / 6);
  return t;
}

function texturaAnden() {
  const [c, g] = lienzo(256, 256);
  g.fillStyle = "#9c9a94";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(0,0,0,.25)";
  g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  ruido(g, 256, 256, 25, 4000);
  const t = aTextura(c);
  return t;
}

function texturaCielo(estilo) {
  // textura "equirectangular": arriba = cenit, abajo = horizonte
  const [c, g] = lienzo(2048, 1024);
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  const p = {
    tarde: ["#2f62b0", "#7fa6dc", "#dfe8f0"],
    lluvia: ["#3d4654", "#6b7684", "#a3acb6"],
    noche: ["#01020a", "#070b1e", "#1d1a30"],
    atardecer: ["#1c2160", "#b04e7c", "#ffb26b"],
  }[estilo];
  grad.addColorStop(0, p[0]);
  grad.addColorStop(0.62, p[1]);
  grad.addColorStop(1, p[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 2048, 1024);
  if (estilo === "noche") {
    // estrellas y luna
    for (let i = 0; i < 1600; i++) {
      const y = Math.random() ** 1.6 * 560;
      g.fillStyle = `rgba(255,255,${200 + Math.random() * 55},${0.3 + Math.random() * 0.7})`;
      const r = Math.random() < 0.06 ? 2 : 1;
      g.fillRect(Math.random() * 2048, y, r, r);
    }
    const luna = g.createRadialGradient(1500, 260, 0, 1500, 260, 90);
    luna.addColorStop(0, "rgba(255,250,230,1)");
    luna.addColorStop(0.25, "rgba(255,250,230,1)");
    luna.addColorStop(0.32, "rgba(200,210,255,.25)");
    luna.addColorStop(1, "rgba(200,210,255,0)");
    g.fillStyle = luna;
    g.fillRect(1380, 140, 240, 240);
    // resplandor naranja de la ciudad en el horizonte
    const ciudad = g.createLinearGradient(0, 760, 0, 1024);
    ciudad.addColorStop(0, "rgba(255,140,60,0)");
    ciudad.addColorStop(1, "rgba(255,140,60,.28)");
    g.fillStyle = ciudad;
    g.fillRect(0, 760, 2048, 264);
  } else {
    // nubes esponjosas (la sabana siempre está nublada)
    const cantidad = estilo === "lluvia" ? 90 : estilo === "atardecer" ? 40 : 55;
    for (let i = 0; i < cantidad; i++) {
      const cx = Math.random() * 2048;
      const cy = 380 + Math.random() * 480;
      const ancho = 120 + Math.random() * 260;
      for (let k = 0; k < 9; k++) {
        const x = cx + (Math.random() - 0.5) * ancho;
        const y = cy + (Math.random() - 0.5) * ancho * 0.18;
        const r = ancho * (0.15 + Math.random() * 0.22);
        const nube = g.createRadialGradient(x, y, 0, x, y, r);
        const col = estilo === "atardecer" ? "255,190,170" : estilo === "lluvia" ? "120,128,140" : "255,255,255";
        nube.addColorStop(0, `rgba(${col},${estilo === "lluvia" ? 0.55 : 0.5})`);
        nube.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = nube;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }
  const t = aTextura(c, false);
  t.wrapS = THREE.RepeatWrapping;
  // toda la imagen va en la mitad de arriba de la esfera (el horizonte queda abajo)
  t.repeat.set(1, 2);
  t.offset.set(0, -1);
  return t;
}

/** Atlas de letreros de tiendas: 16 filas de 1024×64 */
const LETREROS = [
  ["TIENDA DOÑA ROSA", "#ffd23f", "#1a1a1a"], ["PANADERÍA EL TRIGAL", "#8a3b12", "#fff3d6"], ["DROGUERÍA", "#1d8f4a", "#fff"],
  ["CHANCE · LOTERÍA", "#e23b4e", "#fff"], ["MISCELÁNEA", "#2f80ed", "#fff"], ["CORRIENTAZO $12.000", "#ffffff", "#c8102e"],
  ["TINTO $1.500", "#3a2414", "#ffd23f"], ["ARREGLO CELULARES", "#111", "#30e0ff"], ["ASADERO EL POLLO", "#ff7a1a", "#fff"],
  ["FERRETERÍA", "#4a4a52", "#ffd23f"], ["CIGARRERÍA", "#6a1b9a", "#fff"], ["PELUQUERÍA ESTILO", "#ff3b8a", "#fff"],
  ["EMPANADAS", "#ffb020", "#3a1a00"], ["CERRAJERÍA 24H", "#0d1530", "#ffd23f"], ["FRUTERÍA", "#2fbf6b", "#fff"], ["PAPELERÍA", "#f2f2f2", "#2f80ed"],
];
function texturaLetreros() {
  const [c, g] = lienzo(1024, 1024);
  LETREROS.forEach(([t, fondo, color], i) => {
    const y = i * 64;
    g.fillStyle = fondo;
    g.fillRect(0, y, 1024, 64);
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(0, y + 58, 1024, 6);
    g.fillStyle = color;
    g.font = `900 46px "Arial Black", Impact, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t, 512, y + 32, 980);
  });
  return aTextura(c, false);
}
/** Atlas de toldos de rayas: 4 filas */
function texturaToldos() {
  const [c, g] = lienzo(64, 256);
  const pares = [["#e23b4e", "#f4f4f4"], ["#2fbf6b", "#f4f4f4"], ["#2f80ed", "#ffd23f"], ["#ff7a1a", "#fff3d6"]];
  pares.forEach(([a, b], i) => {
    for (let x = 0; x < 64; x += 16) {
      g.fillStyle = a; g.fillRect(x, i * 64, 8, 64);
      g.fillStyle = b; g.fillRect(x + 8, i * 64, 8, 64);
    }
  });
  return aTextura(c, false);
}
/** Atlas de grafitis: 2 columnas × 4 filas */
function texturaGrafitis() {
  const [c, g] = lienzo(1024, 1024);
  const textos = ["BOGOTÁ", "PAZ", "PARCHE", "LA 7", "AGUANTE", "CHIBCHA", "NEVERAZO", "BACANO"];
  const colores = ["#ff3b8a", "#30e0ff", "#ffd23f", "#7dff6a", "#ff7a1a", "#b06aff"];
  textos.forEach((t, i) => {
    const x = (i % 2) * 512 + 256;
    const y = Math.floor(i / 2) * 256 + 128;
    g.save();
    g.translate(x, y);
    g.rotate((Math.random() - 0.5) * 0.25);
    // manchas de fondo
    for (let k = 0; k < 6; k++) {
      g.fillStyle = colores[(i + k) % colores.length] + "55";
      g.beginPath();
      g.ellipse((Math.random() - 0.5) * 300, (Math.random() - 0.5) * 120, 60 + Math.random() * 60, 30 + Math.random() * 40, 0, 0, 7);
      g.fill();
    }
    g.font = `900 ${110 - t.length * 4}px Impact, "Arial Black", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 14;
    g.strokeStyle = "#111";
    g.strokeText(t, 0, 0, 470);
    const gr = g.createLinearGradient(0, -50, 0, 50);
    gr.addColorStop(0, colores[i % colores.length]);
    gr.addColorStop(1, colores[(i + 2) % colores.length]);
    g.fillStyle = gr;
    g.fillText(t, 0, 0, 470);
    g.restore();
  });
  return aTextura(c, false);
}
/** plano vertical con UVs de una celda de un atlas */
function planoAtlas(w, h, u0, v0, u1, v1) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  // PlaneGeometry: (0,1) (1,1) (0,0) (1,0)
  uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
  return g;
}
/** orienta una geometría plana hacia la calle según el lado de la casa */
function haciaCalle(geo, lado, x, y, z, w, d, sale = 0.06) {
  if (lado === 0) { geo.rotateY(Math.PI); geo.translate(x, y, z - d / 2 - sale); }
  if (lado === 1) { geo.translate(x, y, z + d / 2 + sale); }
  if (lado === 2) { geo.rotateY(-Math.PI / 2); geo.translate(x - w / 2 - sale, y, z); }
  if (lado === 3) { geo.rotateY(Math.PI / 2); geo.translate(x + w / 2 + sale, y, z); }
  return geo;
}

/* =====================================================================
   UTILIDADES DE GEOMETRÍA
   ===================================================================== */
/** caja con UVs en metros (para que la textura de fachada no se estire) */
function cajaFachada(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // caras: +x, -x, +y, -y, +z, -z (4 vértices cada una)
  const escalas = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let cara = 0; cara < 6; cara++) {
    const [su, sv] = escalas[cara];
    for (let k = 0; k < 4; k++) {
      const i = cara * 4 + k;
      uv.setXY(i, uv.getX(i) * (su / 6), uv.getY(i) * (sv / 12));
    }
  }
  g.translate(x, y, z);
  return g;
}

/* =====================================================================
   EL BARRIO
   ===================================================================== */
/**
 * @param {THREE.Scene} scene
 * @param {object} cfg  { estilo: "candelaria"|"ladrillo"|"centro", hora: "tarde"|"lluvia"|"noche"|"atardecer" }
 */
export function crearBogota(scene, cfg) {
  const raiz = new THREE.Group();
  scene.add(raiz);
  // todo lo que no se mueve (carros, carretas, plaza, parque, cerros) se "hornea" al final
  const estaticos = new THREE.Group();
  const noche = cfg.hora === "noche";
  const solidos = [];               // AABB: { minX, maxX, minZ, maxZ, alto }
  const solido = (x, z, w, d, alto = 20) => solidos.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, alto });

  /* ---------- cielo, niebla y luces ---------- */
  // FONDO: cielo y cerros orientales viajan con la cámara (así no hay que dibujar a 600 m)
  const fondo = new THREE.Group();
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.MeshBasicMaterial({ map: texturaCielo(cfg.hora), side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }));
  cielo.renderOrder = -10;
  fondo.add(cielo);
  raiz.add(fondo);
  scene.onBeforeRender = (r, s, cam) => {
    fondo.position.set(cam.position.x, 0, cam.position.z);
    fondo.updateMatrixWorld(true);
  };
  const colorNiebla = { tarde: 0xc9cfd6, lluvia: 0x8b95a2, noche: 0x0b0d1a, atardecer: 0xc98a8a }[cfg.hora];
  scene.fog = new THREE.Fog(colorNiebla, noche ? 8 : 25, noche ? 75 : cfg.hora === "lluvia" ? 110 : 190);
  scene.background = new THREE.Color(colorNiebla);

  // luz ambiente "de verdad" (reflejos suaves en carros, vidrios y caras)
  let entorno = null;
  if (cfg.renderer) {
    const pmrem = new THREE.PMREMGenerator(cfg.renderer);
    entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = entorno;
    scene.environmentIntensity = noche ? 0.12 : cfg.hora === "lluvia" ? 0.35 : 0.5;
  }

  const sol = new THREE.DirectionalLight(noche ? 0x6a7aff : cfg.hora === "atardecer" ? 0xffa070 : 0xfff0dc, noche ? 0.35 : cfg.hora === "lluvia" ? 0.9 : 2.2);
  sol.position.set(-40, 60, 25);
  sol.castShadow = !noche;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
  sol.shadow.bias = -0.0005;
  raiz.add(sol, sol.target);
  raiz.add(new THREE.HemisphereLight(noche ? 0x34407a : 0xd8e4ff, noche ? 0x15121c : 0x5a4c40, noche ? 0.55 : 1.0));

  /* ---------- suelo: calles y andenes ---------- */
  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(LIMITE * 2 + 60, LIMITE * 2 + 60),
    new THREE.MeshStandardMaterial({ map: texturaAsfalto(cfg.estilo), roughness: cfg.hora === "lluvia" ? 0.25 : 0.92, metalness: cfg.hora === "lluvia" ? 0.3 : 0 })
  );
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  raiz.add(piso);

  // líneas amarillas y cebras
  const lineas = [];
  for (let k = 0; k <= N; k++) {
    const c = centroCalle(k);
    for (let s = -LIMITE; s < LIMITE; s += 6) {
      lineas.push(new THREE.PlaneGeometry(0.2, 3).rotateX(-Math.PI / 2).translate(c, 0.02, s + 1.5));
      lineas.push(new THREE.PlaneGeometry(3, 0.2).rotateX(-Math.PI / 2).translate(s + 1.5, 0.02, c));
    }
  }
  raiz.add(new THREE.Mesh(mergeGeometries(lineas), new THREE.MeshBasicMaterial({ color: noche ? 0x8a7a30 : 0xe8c84a })));
  const cebras = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const cx = centroCalle(i);
    const cz = centroCalle(j);
    for (let k = -2; k <= 2; k++) {
      cebras.push(new THREE.PlaneGeometry(0.6, 3).rotateX(-Math.PI / 2).translate(cx + k * 1.3, 0.021, cz + CALLE / 2 + 1.6));
      cebras.push(new THREE.PlaneGeometry(3, 0.6).rotateX(-Math.PI / 2).translate(cx + CALLE / 2 + 1.6, 0.021, cz + k * 1.3));
    }
  }
  raiz.add(new THREE.Mesh(mergeGeometries(cebras), new THREE.MeshBasicMaterial({ color: noche ? 0x6a6a6a : 0xf2f2f2 })));

  /* ---------- manzanas por ZONAS ----------
     oriente (cerca de los cerros, -z) = La Candelaria colonial
     en medio = ladrillo bogotano (tipo Chapinero / Teusaquillo)
     occidente (+z) = el Centro con edificios altos                        */
  const corte = { candelaria: [4, 6], ladrillo: [1, 5], centro: [1, 3] }[cfg.estilo] || [2, 5];
  const zonaDe = (j) => (j <= corte[0] ? "colonial" : j <= corte[1] ? "ladrillo" : "concreto");
  const basePorEstilo = {
    colonial: ["#f2ede2", "#efe2c4", "#e9c9b0", "#d9e4ea"],
    ladrillo: ["#9a4b30", "#8a4028"],
    concreto: ["#b9b5ad", "#a6a39b", "#c8c2b6", "#8f9399"],
  };
  // pocas texturas: así se une toda la geometría por material (rápido)
  const materiales = [];
  for (const e of ["colonial", "ladrillo", "concreto"]) {
    for (const base of basePorEstilo[e]) {
      const tex = texturaFachada(e, base, noche);
      materiales.push({
        e,
        m: new THREE.MeshStandardMaterial({
          map: tex, roughness: 0.88, bumpMap: tex, bumpScale: e === "ladrillo" ? 0.7 : 0.35,
          ...(noche ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 } : {}),
        }),
        geos: [],
      });
    }
  }
  const matTecho = mat("#9a3e24");
  const matTechoGris = mat("#5a5a5f");
  const techos = [];
  const techosGris = [];
  const andenes = [];
  const sardineles = [];
  const extras = [];
  const geoLetreros = [];
  const geoToldos = [];
  const geoGrafitis = [];
  const geoTroncos = [];
  const geoCopas = [];
  const rutasAnden = [];           // manzanas por donde camina la gente
  const tiendas = [];              // puntos frente a tiendas (para vendedores)

  // manzanas especiales
  const ESPECIALES = new Map([
    ["3,3", "plaza"], ["4,1", "parque"], ["5,1", "parque2"], ["1,1", "iglesia"], ["6,6", "torre"],
  ]);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const cx = centroManzana(i);
      const cz = centroManzana(j);
      andenes.push(new THREE.BoxGeometry(MANZANA, 0.18, MANZANA).translate(cx, 0.09, cz));
      // sardinel (borde del andén) pintado
      sardineles.push(new THREE.BoxGeometry(MANZANA + 0.1, 0.2, 0.2).translate(cx, 0.1, cz - MANZANA / 2));
      sardineles.push(new THREE.BoxGeometry(MANZANA + 0.1, 0.2, 0.2).translate(cx, 0.1, cz + MANZANA / 2));
      sardineles.push(new THREE.BoxGeometry(0.2, 0.2, MANZANA + 0.1).translate(cx - MANZANA / 2, 0.1, cz));
      sardineles.push(new THREE.BoxGeometry(0.2, 0.2, MANZANA + 0.1).translate(cx + MANZANA / 2, 0.1, cz));
      rutasAnden.push({ cx, cz, mitad: MANZANA / 2 - 1.6 });
      const especial = ESPECIALES.get(`${i},${j}`);
      if (especial) { extras.push({ tipo: especial, x: cx, z: cz }); continue; }

      const zona = zonaDe(j);
      const nucleo = MANZANA - ANDEN * 2;
      solido(cx, cz, nucleo, nucleo);
      for (const lado of [0, 1, 2, 3]) {
        let s = -nucleo / 2;
        while (s < nucleo / 2 - 1) {
          const ancho = Math.min(nucleo / 2 - s, 5 + Math.random() * 4);
          // de vez en cuando se cuela una casa de otra zona (como en la Bogotá real)
          const e = Math.random() < 0.15 ? ["colonial", "ladrillo", "concreto"][(Math.random() * 3) | 0] : zona;
          const opciones = materiales.filter((m) => m.e === e);
          const mm = opciones[(Math.random() * opciones.length) | 0];
          const alto = e === "colonial" ? 6 + Math.random() * 3.5
            : e === "concreto" ? (Math.random() < 0.35 ? 22 + Math.random() * 30 : 10 + Math.random() * 10)
              : 8 + Math.random() * 8;
          const fondo = 7;
          let x, z, w, d;
          if (lado === 0) { x = cx + s + ancho / 2; z = cz - nucleo / 2 + fondo / 2; w = ancho; d = fondo; }
          if (lado === 1) { x = cx + s + ancho / 2; z = cz + nucleo / 2 - fondo / 2; w = ancho; d = fondo; }
          if (lado === 2) { x = cx - nucleo / 2 + fondo / 2; z = cz + s + ancho / 2; w = fondo; d = ancho; }
          if (lado === 3) { x = cx + nucleo / 2 - fondo / 2; z = cz + s + ancho / 2; w = fondo; d = ancho; }
          mm.geos.push(cajaFachada(w - 0.05, alto, d - 0.05, x, alto / 2, z));
          if (e === "colonial") {
            // alero de teja de barro
            const alero = lado < 2 ? new THREE.BoxGeometry(w + 0.2, 0.25, 1.6) : new THREE.BoxGeometry(1.6, 0.25, d + 0.2);
            const ox = lado === 2 ? -fondo / 2 : lado === 3 ? fondo / 2 : 0;
            const oz = lado === 0 ? -fondo / 2 : lado === 1 ? fondo / 2 : 0;
            techos.push(alero.translate(x + ox, alto + 0.1, z + oz));
          } else if (Math.random() < 0.45) {
            techosGris.push(new THREE.BoxGeometry(1.4, 1.4, 1.4).translate(x, alto + 0.7, z));       // tanque de agua
            if (Math.random() < 0.4) techosGris.push(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 4).translate(x + 0.5, alto + 1.25, z + 0.5));   // antena
          }
          // tienda en el primer piso: letrero + toldo de rayas
          const largoFachada = lado < 2 ? w : d;
          if (Math.random() < 0.45 && largoFachada > 4.5) {
            const fila = (Math.random() * LETREROS.length) | 0;
            const ancho2 = Math.min(largoFachada - 0.8, 5.2);
            geoLetreros.push(haciaCalle(planoAtlas(ancho2, 0.62, 0, 1 - (fila + 1) / 16, 1, 1 - fila / 16), lado, x, 3.25, z, w, d));
            const color = (Math.random() * 4) | 0;
            const toldo = planoAtlas(ancho2, 1.3, 0, 1 - (color + 1) / 4, 1, 1 - color / 4);
            toldo.rotateX(-0.95);          // inclinado hacia la calle
            toldo.translate(0, 0, 0.55);
            geoToldos.push(haciaCalle(toldo, lado, x, 2.6, z, w, d, 0.02));
            const sale = 1.4;
            tiendas.push({
              x: x + (lado === 2 ? -w / 2 - sale : lado === 3 ? w / 2 + sale : 0),
              z: z + (lado === 0 ? -d / 2 - sale : lado === 1 ? d / 2 + sale : 0),
            });
          } else if (Math.random() < 0.2 && e !== "colonial") {
            const k = (Math.random() * 8) | 0;
            const u0 = (k % 2) * 0.5;
            const v1 = 1 - Math.floor(k / 2) * 0.25;
            geoGrafitis.push(haciaCalle(planoAtlas(Math.min(largoFachada - 0.5, 4.5), 2.2, u0, v1 - 0.25, u0 + 0.5, v1), lado, x, 1.5, z, w, d, 0.05));
          }
          s += ancho;
        }
      }
      // relleno del centro de la manzana (patio)
      const relleno = materiales[(Math.random() * materiales.length) | 0];
      relleno.geos.push(cajaFachada(nucleo - 14, 6, nucleo - 14, cx, 3, cz));

      // árboles del andén (no en La Candelaria, que es de piedra)
      if (zona !== "colonial") {
        for (const [dx, dz] of [[-0.5, -1], [0.5, 1], [-1, 0.5], [1, -0.5]]) {
          if (Math.random() < 0.45) continue;
          const x = cx + (Math.abs(dx) === 1 ? dx * (MANZANA / 2 - 0.7) : dx * 10);
          const z = cz + (Math.abs(dz) === 1 ? dz * (MANZANA / 2 - 0.7) : dz * 10);
          const alto = 3 + Math.random() * 1.5;
          geoTroncos.push(new THREE.CylinderGeometry(0.12, 0.18, alto, 6).translate(x, alto / 2, z));
          const copa = new THREE.IcosahedronGeometry(1.5 + Math.random() * 0.6, 1);
          copa.scale(1, 1.15, 1);
          geoCopas.push(copa.translate(x, alto + 1.2, z));
          solido(x, z, 0.4, 0.4, 6);
        }
      }
    }
  }
  // todo se une en TROZOS de 2×2 manzanas: así la tarjeta de video no dibuja
  // lo que no se ve (ni para la cámara ni para la sombra)
  for (const m of materiales) porTrozos(raiz, m.geos, m.m, { sombra: true, recibe: true });
  porTrozos(raiz, techos, matTecho, { sombra: true });
  porTrozos(raiz, techosGris, matTechoGris);
  const mAnden = new THREE.Mesh(mergeGeometries(andenes), new THREE.MeshStandardMaterial({ map: (() => { const t = texturaAnden(); t.repeat.set(6, 6); return t; })(), roughness: 0.9 }));
  mAnden.receiveShadow = true;
  raiz.add(mAnden);
  raiz.add(new THREE.Mesh(mergeGeometries(sardineles), mat(cfg.estilo === "candelaria" ? "#bdb6a8" : "#d8d4cc")));
  if (geoLetreros.length) {
    const tex = texturaLetreros();
    porTrozos(raiz, geoLetreros, new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.6, ...(noche ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85 } : {}),
    }));
  }
  porTrozos(raiz, geoToldos, new THREE.MeshStandardMaterial({ map: texturaToldos(), roughness: 0.8, side: THREE.DoubleSide }), { sombra: true });
  porTrozos(raiz, geoGrafitis, new THREE.MeshStandardMaterial({ map: texturaGrafitis(), roughness: 0.9, transparent: true, alphaTest: 0.05 }));
  porTrozos(raiz, geoTroncos, mat("#5a3a22"));
  porTrozos(raiz, geoCopas, mat(cfg.hora === "atardecer" ? "#4a6a2a" : "#3a7a35", { flatShading: true }), { sombra: true });

  /* ---------- lugares especiales ---------- */
  let torre = null;
  for (const ex of extras) {
    if (ex.tipo === "plaza") crearPlaza(estaticos, ex.x, ex.z, solido, noche);
    if (ex.tipo === "parque" || ex.tipo === "parque2") crearParque(estaticos, ex.x, ex.z, solido, ex.tipo === "parque");
    if (ex.tipo === "iglesia") crearIglesia(estaticos, ex.x, ex.z, solido, noche);
    if (ex.tipo === "torre") torre = crearTorre(raiz, ex.x, ex.z, solido, noche);
  }

  /* ---------- postes, faroles y cables de luz ---------- */
  const postes = [];
  const geoPoste = [];
  const geoBombillo = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const cx = centroManzana(i);
      const cz = centroManzana(j);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const x = cx + dx * (MANZANA / 2 - 0.6);
        const z = cz + dz * (MANZANA / 2 - 0.6);
        geoPoste.push(new THREE.CylinderGeometry(0.09, 0.14, 7, 6).translate(x, 3.5, z));
        const hx = x - Math.sign(dx || 0.0001) * (dx ? 1.2 : 0);
        const hz = z - Math.sign(dz || 0.0001) * (dz ? 1.2 : 0);
        geoPoste.push(new THREE.BoxGeometry(dx ? 1.4 : 0.1, 0.08, dz ? 1.4 : 0.1).translate((x + hx) / 2, 6.9, (z + hz) / 2));
        geoBombillo.push(new THREE.BoxGeometry(0.5, 0.18, 0.3).translate(hx, 6.8, hz));
        postes.push(new THREE.Vector3(x, 6.6, z));
        postes.at(-1).luz = new THREE.Vector3(hx, 0, hz);
      }
    }
  }
  porTrozos(raiz, geoPoste, mat("#3a3a40"));
  porTrozos(raiz, geoBombillo, new THREE.MeshBasicMaterial({ color: noche ? 0xffd38a : 0xd8d8d0 }));

  // cables entre postes (el enredo de cables bogotano)
  const ptsCables = [];
  for (let a = 0; a < postes.length; a++) {
    for (let b = a + 1; b < postes.length; b++) {
      const d = postes[a].distanceTo(postes[b]);
      if (d > 6 && d < 15 && Math.random() < 0.35) {
        for (let k = 0; k < 3; k++) {
          const caida = 0.8 + Math.random() * 0.8;
          const off = k * 0.15;
          for (let s = 0; s < 8; s++) {
            const t0 = s / 8;
            const t1 = (s + 1) / 8;
            const p0 = postes[a].clone().lerp(postes[b], t0);
            const p1 = postes[a].clone().lerp(postes[b], t1);
            p0.y += off - Math.sin(t0 * Math.PI) * caida;
            p1.y += off - Math.sin(t1 * Math.PI) * caida;
            ptsCables.push(p0, p1);
          }
        }
      }
    }
  }
  raiz.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ptsCables), new THREE.LineBasicMaterial({ color: 0x111114 })));

  // pozos de luz en el piso (luz falsa, barata) de noche
  if (noche || cfg.hora === "lluvia") {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,200,120,.55)");
    grad.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    const geos = postes.filter((_, k) => k % 2 === 0).map((p) => new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(p.luz.x, 0.05, p.luz.z));
    raiz.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  }

  /* ---------- carros parqueados, carretas de vendedores, bolsas ---------- */
  const coloresCarro = ["#c8102e", "#f2f2f2", "#2a2a30", "#ffd23f", "#2f80ed", "#8a8f99"];
  for (let k = 0; k <= N; k++) {
    for (let m = 0; m < N; m++) {
      if (Math.random() < 0.32) {
        const vertical = Math.random() < 0.5;
        const c = centroCalle(k) + (Math.random() < 0.5 ? -1 : 1) * (CALLE / 2 - 1.2);
        const s = centroManzana(m) + (Math.random() - 0.5) * 10;
        const x = vertical ? c : s;
        const z = vertical ? s : c;
        const color = Math.random() < 0.3 ? "#ffd23f" : coloresCarro[(Math.random() * coloresCarro.length) | 0];   // amarillo = taxi
        const carro = crearCarro(color, color === "#ffd23f");
        carro.position.set(x, 0, z);
        carro.rotation.y = vertical ? 0 : Math.PI / 2;
        estaticos.add(carro);
        solido(x, z, vertical ? 1.9 : 4.3, vertical ? 4.3 : 1.9, 1.5);
      }
    }
  }
  /* ---------- ESCONDITES: canecas grandes y cabinas de teléfono en los andenes ---------- */
  const escondites = [];
  for (let k = 0; k < 26; k++) {
    const r = rutasAnden[(Math.random() * rutasAnden.length) | 0];
    const lado = (Math.random() * 4) | 0;
    const u = (Math.random() - 0.5) * (r.mitad * 1.4);
    // pegado al borde del andén (del lado de la calle)
    const borde = MANZANA / 2 - 0.8;
    const x = r.cx + (lado === 0 || lado === 1 ? u : lado === 2 ? -borde : borde);
    const z = r.cz + (lado === 2 || lado === 3 ? u : lado === 0 ? -borde : borde);
    if (chocaCon(solidos, x, z, 1.1) || escondites.some((e) => Math.hypot(e.pos.x - x, e.pos.z - z) < 14)) continue;
    const tipo = Math.random() < 0.55 ? "caneca" : "cabina";
    const g = tipo === "caneca" ? crearCaneca() : crearCabina(noche);
    g.position.set(x, 0.18, z);
    g.rotation.y = lado === 0 ? Math.PI : lado === 1 ? 0 : lado === 2 ? -Math.PI / 2 : Math.PI / 2;
    estaticos.add(g);
    solido(x, z, 1.3, 1.3, 2.4);
    // la "salida" queda hacia la calle
    const fuera = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)).multiplyScalar(1.3).add(new THREE.Vector3(x, 0, z));
    escondites.push({ tipo, pos: new THREE.Vector3(x, 0, z), rumbo: g.rotation.y, salida: fuera, ocupado: null });
  }

  // carretas de vendedores frente a algunas tiendas (ahí se para un vendedor)
  const vendedores = [];
  const mezcla = tiendas.sort(() => Math.random() - 0.5).slice(0, 16);
  for (const t of mezcla) {
    const o = crearObstaculo(Math.random() < 0.5 ? "carreta" : "silleta");
    o.grupo.position.set(t.x, 0.18, t.z);
    o.grupo.scale.setScalar(0.8);
    o.grupo.rotation.y = Math.random() * Math.PI;
    estaticos.add(o.grupo);
    solido(t.x, t.z, 1.4, 1.4, 2);
    vendedores.push({ x: t.x + 0.9, z: t.z + 0.9 });
  }

  /* ---------- límites: edificios altos alrededor y cerros orientales ---------- */
  // edificios altos del borde (para que el barrio parezca seguir)
  const borde = materiales.map(() => []);
  for (let s = -LIMITE - 20; s <= LIMITE + 20; s += 9) {
    for (const [x, z] of [[s, -LIMITE - 6], [s, LIMITE + 6], [-LIMITE - 6, s], [LIMITE + 6, s]]) {
      const alto = 10 + Math.random() * 26;
      borde[(Math.random() * materiales.length) | 0].push(cajaFachada(9, alto, 9, x, alto / 2, z));
    }
  }
  borde.forEach((geos, k) => geos.length && raiz.add(new THREE.Mesh(mergeGeometries(geos), materiales[k].m)));
  solido(0, -LIMITE - 1, LIMITE * 2 + 4, 2);
  solido(0, LIMITE + 1, LIMITE * 2 + 4, 2);
  solido(-LIMITE - 1, 0, 2, LIMITE * 2 + 4);
  solido(LIMITE + 1, 0, 2, LIMITE * 2 + 4);

  // Cerros orientales con Monserrate (siempre al oriente, -z): dos cordilleras
  // recortadas contra el cielo, la de atrás más clarita (por la distancia)
  const cerros = new THREE.Group();
  const verde = new THREE.Color(noche ? "#0d1712" : "#2f5a38");
  const neblina = new THREE.Color(colorNiebla);
  for (const [capa, z, alto, mezcla] of [[0, -400, 210, 0.55], [1, -340, 150, 0.3]]) {
    const W = 760;
    const seg = 90;
    const g = new THREE.PlaneGeometry(W, 1, seg, 1);
    const pos = g.attributes.position;
    for (let k = 0; k <= seg; k++) {
      const x = -W / 2 + (k / seg) * W;
      // perfil de montaña: varias ondas + picos; Monserrate (x≈20) es el más alto
      let y = alto * (0.55 + 0.18 * Math.sin(x * 0.012 + capa * 2) + 0.12 * Math.sin(x * 0.031 + 1 + capa) + 0.06 * Math.sin(x * 0.09));
      if (capa === 1) y += 70 * Math.exp(-((x - 20) ** 2) / 1800);
      pos.setY(k, y);              // fila de arriba
      pos.setY(k + seg + 1, -20);  // fila de abajo
    }
    g.computeVertexNormals();
    const col = verde.clone().lerp(neblina, mezcla);
    const malla = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, fog: false, side: THREE.DoubleSide }));
    malla.position.z = z;
    cerros.add(malla);
  }
  const monserrate = new THREE.Group();
  monserrate.add(new THREE.Mesh(new THREE.BoxGeometry(14, 8, 9), new THREE.MeshBasicMaterial({ color: noche ? 0xfff2cc : 0xf4f4f4, fog: false })));
  for (const x of [-4, 4]) {
    const torre = new THREE.Mesh(new THREE.BoxGeometry(3, 10, 3), new THREE.MeshBasicMaterial({ color: noche ? 0xfff2cc : 0xf4f4f4, fog: false }));
    torre.position.set(x, 6, 4);
    monserrate.add(torre);
  }
  // el santuario arriba del pico
  const picoY = 150 * (0.55 + 0.18 * Math.sin(20 * 0.012 + 2) + 0.12 * Math.sin(20 * 0.031 + 2) + 0.06 * Math.sin(20 * 0.09)) + 70;
  monserrate.position.set(20, picoY + 2, -338);
  cerros.add(monserrate);
  const cerrosListos = hornear(cerros);
  cerrosListos.scale.setScalar(0.55);         // a 190 m en vez de 350 m (se ven igual de grandes)
  fondo.add(cerrosListos);
  raiz.add(hornear(estaticos));

  /* ---------- la estación de TransMilenio (la salida) ---------- */
  const salida = new THREE.Vector3(centroCalle(N) - 0.5, 0, centroManzana(0));
  const estacion = crearEstacion();
  solido(salida.x + 0.2, salida.z, 3.4, 13.6, 4);       // la estación es sólida, se entra por la puerta
  estacion.grupo.position.copy(salida);
  raiz.add(estacion.grupo);

  /* ---------- lluvia ---------- */
  let lluvia = null;
  if (cfg.hora === "lluvia") {
    const NL = 6000;
    const pos = new Float32Array(NL * 6);
    for (let i = 0; i < NL; i++) {
      const x = (Math.random() - 0.5) * 60;
      const y = Math.random() * 25;
      const z = (Math.random() - 0.5) * 60;
      pos.set([x, y, z, x + 0.05, y - 0.6, z], i * 6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    lluvia = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaabbd0, transparent: true, opacity: 0.45 }));
    lluvia.frustumCulled = false;
    scene.add(lluvia);
  }

  /* ---------- grilla de navegación para la IA ---------- */
  const tam = Math.ceil((LIMITE * 2) / CELDA);
  const caminable = new Uint8Array(tam * tam);
  for (let gz = 0; gz < tam; gz++) {
    for (let gx = 0; gx < tam; gx++) {
      const x = -LIMITE + (gx + 0.5) * CELDA;
      const z = -LIMITE + (gz + 0.5) * CELDA;
      caminable[gz * tam + gx] = chocaCon(solidos, x, z, 0.7) ? 0 : 1;
    }
  }

  return {
    sol,
    lejos: Math.max(235, scene.fog.far + 30),   // más allá no se ve nada: la cámara no dibuja
    solidos,
    dinamicos: [],               // carros en movimiento (los llena el tráfico)
    rutasAnden,
    vendedores,
    escondites,
    lugares: extras.map((e) => ({ tipo: e.tipo, x: e.x, z: e.z })),     // plaza, parques, iglesia, torre
    calles: { n: N, centro: centroCalle, ancho: CALLE },
    salida,
    estacion,
    grilla: { tam, celda: CELDA, caminable, origen: -LIMITE },
    noche,
    puntoLibre(lejosDe = null, minDist = 0) {
      for (let k = 0; k < 400; k++) {
        const x = (Math.random() - 0.5) * (LIMITE * 2 - 8);
        const z = (Math.random() - 0.5) * (LIMITE * 2 - 8);
        if (chocaCon(solidos, x, z, 1.2)) continue;
        if (lejosDe && Math.hypot(x - lejosDe.x, z - lejosDe.z) < minDist) continue;
        return new THREE.Vector3(x, 0, z);
      }
      return new THREE.Vector3(centroCalle(0), 0, centroCalle(0));
    },
    actualizar(t, centro) {
      estacion.animar(t);
      torre?.animar(t);
      // la sombra del sol sigue a los jugadores
      sol.position.set(centro.x - 40, 60, centro.z + 25);
      sol.target.position.set(centro.x, 0, centro.z);
      if (lluvia) {
        lluvia.position.set(centro.x, 0, centro.z);
        const p = lluvia.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 2) {
          let y = p.getY(i) - 0.7;
          if (y < 0) y += 25;
          p.setY(i, y);
          p.setY(i + 1, y - 0.6);
        }
        p.needsUpdate = true;
      }
    },
    destruir() {
      scene.remove(raiz);
      scene.onBeforeRender = () => {};
      if (entorno) { scene.environment = null; entorno.dispose(); }
      if (lluvia) scene.remove(lluvia);
      // liberar memoria de la tarjeta de video (geometrías, materiales y texturas)
      const mats = new Set();
      raiz.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) [].concat(o.material).forEach((m) => mats.add(m));
      });
      for (const m of mats) {
        for (const k of ["map", "emissiveMap", "bumpMap"]) m[k]?.dispose?.();
        m.dispose();
      }
      if (lluvia) { lluvia.geometry.dispose(); lluvia.material.dispose(); }
    },
  };
}

/** une geometrías por trozos del mapa (cada trozo se puede recortar si no se ve) */
const TROZO = 102;
function porTrozos(raiz, geos, material, { sombra = false, recibe = false } = {}) {
  if (!geos.length) return;
  const cubetas = new Map();
  const c = new THREE.Vector3();
  for (const g of geos) {
    g.computeBoundingBox();
    g.boundingBox.getCenter(c);
    const k = `${Math.floor(c.x / TROZO)},${Math.floor(c.z / TROZO)}`;
    if (!cubetas.has(k)) cubetas.set(k, []);
    cubetas.get(k).push(g);
  }
  for (const lista of cubetas.values()) {
    // todas deben tener los mismos atributos e índices para unirse
    const iguales = lista.map((g) => (g.index ? g.toNonIndexed() : g));
    const m = new THREE.Mesh(mergeGeometries(iguales), material);
    m.castShadow = sombra;
    m.receiveShadow = recibe;
    m.geometry.computeBoundingSphere();
    raiz.add(m);
  }
}

/** une todas las mallas de un grupo en una sola por material (muchas menos llamadas de dibujo) */
export function hornear(grupo) {
  grupo.updateMatrixWorld(true);
  const porMaterial = new Map();
  const sueltos = [];
  grupo.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) { sueltos.push(o); return; }
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = o.material;
    if (!porMaterial.has(m)) porMaterial.set(m, { geos: [], sombra: o.castShadow, recibe: o.receiveShadow });
    porMaterial.get(m).geos.push(g);
  });
  const salida = new THREE.Group();
  for (const [m, { geos, sombra, recibe }] of porMaterial) {
    const malla = new THREE.Mesh(mergeGeometries(geos), m);
    malla.castShadow = sombra;
    malla.receiveShadow = recibe;
    salida.add(malla);
  }
  for (const o of sueltos) {
    o.removeFromParent();
    salida.add(o);
  }
  return salida;
}

export function chocaCon(solidos, x, z, r) {
  for (const b of solidos) if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return b;
  return null;
}

/* =====================================================================
   PIEZAS
   ===================================================================== */
// materiales compartidos (así todas las canecas/cabinas se dibujan juntas)
const letrerosCache = new Map();
function matLetrero(texto, color, fondo, w, h) {
  const k = texto + color + fondo;
  if (!letrerosCache.has(k)) letrerosCache.set(k, new THREE.MeshBasicMaterial({ map: texturaTexto(texto, color, fondo, w, h) }));
  return letrerosCache.get(k);
}
const matVidrioCabina = new THREE.MeshStandardMaterial({ color: 0xa8d0ff, transparent: true, opacity: 0.28, roughness: 0.1 });

/** Bus articulado de TransMilenio (llega a recogerlos al final del barrio) */
export function crearBus() {
  const g = new THREE.Group();
  const rojo = mat("#c8102e", { metalness: 0.3, roughness: 0.4 });
  const blanco = mat("#eeeeee");
  const vidrio = mat("#14202c", { metalness: 0.8, roughness: 0.1 });
  for (const [z, largo] of [[4.6, 8.6], [-4.8, 8.6]]) {
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.6, largo), rojo);
    cuerpo.position.set(0, 1.65, z);
    const ventanas = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.9, largo - 0.6), vidrio);
    ventanas.position.set(0, 2.05, z);
    const techo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, largo - 0.4), blanco);
    techo.position.set(0, 3.05, z);
    g.add(cuerpo, ventanas, techo);
    for (const dz of [-largo / 2 + 1.4, largo / 2 - 1.6]) {
      for (const x of [-1.2, 1.2]) {
        const rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), mat("#111"));
        rueda.rotation.z = Math.PI / 2;
        rueda.position.set(x, 0.5, z + dz);
        g.add(rueda);
      }
    }
  }
  const fuelle = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.8, 12, 1, true), mat("#222"));
  fuelle.rotation.x = Math.PI / 2;
  fuelle.position.set(0, 1.7, -0.1);
  const frente = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.05), vidrio);
  frente.position.set(0, 2.0, 8.92);
  const ruta = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.32), new THREE.MeshBasicMaterial({ map: texturaTexto("B74 · PORTAL", "#ffb020", "#111", 256, 50) }));
  ruta.position.set(0, 2.85, 8.95);
  const farolas = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff6d0 }));
  farolas.position.set(0, 0.8, 8.92);
  g.add(fuelle, frente, ruta, farolas);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** Caneca grande de basura (verde, con tapa) */
function crearCaneca() {
  const g = new THREE.Group();
  const verde = mat("#2f6b3a", { metalness: 0.3, roughness: 0.6 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.1), verde);
  cuerpo.position.y = 0.7;
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.18), mat("#24552d"));
  tapa.position.y = 1.36;
  tapa.rotation.x = -0.08;
  const letrero = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.3), matLetrero("♻ BOGOTÁ LIMPIA", "#f4f4f4", "#2f6b3a", 256, 80));
  letrero.position.set(0, 0.85, 0.56);
  g.add(cuerpo, tapa, letrero);
  for (const x of [-0.45, 0.45]) {
    const rueda = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), mat("#111"));
    rueda.rotation.z = Math.PI / 2;
    rueda.position.set(x, 0.09, 0.4);
    g.add(rueda);
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** Cabina de teléfono público */
function crearCabina(noche) {
  const g = new THREE.Group();
  const azul = mat("#1f4fa0", { metalness: 0.3 });
  const techo = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.2), azul);
  techo.position.y = 2.35;
  const vidrio = matVidrioCabina;
  for (const [x, z, ry] of [[-0.58, 0, Math.PI / 2], [0.58, 0, Math.PI / 2], [0, -0.58, 0]]) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), vidrio);
    v.position.set(x, 1.15, z);
    v.rotation.y = ry;
    g.add(v);
  }
  for (const [x, z] of [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]]) {
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.06), azul);
    poste.position.set(x, 1.15, z);
    g.add(poste);
  }
  const letrero = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 0.04), matLetrero("TELÉFONO", "#ffd23f", "#1f4fa0", 256, 60));
  letrero.position.set(0, 2.15, 0.6);
  const aparato = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.15), mat("#333"));
  aparato.position.set(0, 1.4, -0.5);
  g.add(techo, letrero, aparato);
  if (noche) {
    const luz = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
    luz.rotation.x = Math.PI / 2;
    luz.position.y = 2.25;
    g.add(luz);
  }
  g.traverse((o) => (o.castShadow = !o.material?.transparent));
  return g;
}

export function crearCarro(color, taxi) {
  const g = new THREE.Group();
  const c = mat(color, { metalness: 0.5, roughness: 0.35 });
  const vidrio = mat("#1c2633", { metalness: 0.8, roughness: 0.1 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 4.1), c);
  cuerpo.position.y = 0.6;
  const cabina = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 2.1), vidrio);
  cabina.position.set(0, 1.18, -0.2);
  const techo = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.9), c);
  techo.position.set(0, 1.47, -0.2);
  g.add(cuerpo, cabina, techo);
  for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 12), mat("#111"));
    r.rotation.z = Math.PI / 2;
    r.position.set(x, 0.33, z);
    g.add(r);
  }
  for (const x of [-0.6, 0.6]) {
    const farola = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
    farola.position.set(x, 0.7, 2.06);
    g.add(farola);
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xaa1010 }));
    stop.position.set(x, 0.75, -2.06);
    g.add(stop);
  }
  if (taxi) {
    const letrero = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.3), new THREE.MeshBasicMaterial({ map: texturaTexto("TAXI", "#111", "#ffd23f", 128, 48) }));
    letrero.position.set(0, 1.6, -0.2);
    g.add(letrero);
  }
  g.traverse((o) => { o.castShadow = true; });
  return g;
}

function crearPlaza(raiz, cx, cz, solido, noche) {
  // piso de la plaza
  const texPiedra = texturaAsfalto("candelaria");
  texPiedra.repeat.set(5, 5);
  const piso = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 0.4, 0.2, MANZANA - 0.4), new THREE.MeshStandardMaterial({ map: texPiedra, color: 0xd8d0c0, roughness: 0.85 }));
  piso.position.set(cx, 0.1, cz);
  piso.receiveShadow = true;
  raiz.add(piso);
  // estatua en el centro
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), mat("#cfc8b8"));
  pedestal.position.set(cx, 1.3, cz);
  const estatua = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 8), mat("#3d4a3a", { metalness: 0.6, roughness: 0.4 }));
  estatua.position.set(cx, 3.6, cz);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), estatua.material);
  cabeza.position.set(cx, 4.9, cz);
  raiz.add(pedestal, estatua, cabeza);
  solido(cx, cz, 2.4, 2.4, 5);
  // catedral al costado (fachada de piedra con torres)
  const catedral = new THREE.Group();
  const piedra = mat("#d6ccb8");
  catedral.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(18, 14, 5), piedra), { castShadow: true }));
  catedral.children[0].position.y = 7;
  for (const x of [-7, 7]) {
    const torre = new THREE.Mesh(new THREE.BoxGeometry(4, 22, 4), piedra);
    torre.position.set(x, 11, 0);
    torre.castShadow = true;
    const cupula = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#7a8a7a"));
    cupula.position.set(x, 22, 0);
    catedral.add(torre, cupula);
  }
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 0.3), mat("#3a2414"));
  puerta.position.set(0, 2.5, 2.6);
  const roseton = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: noche ? 0xffc870 : 0x6a4a8a }));
  roseton.position.set(0, 10, 2.56);
  catedral.add(puerta, roseton);
  catedral.position.set(cx, 0.2, cz - MANZANA / 2 + 3);
  raiz.add(catedral);
  solido(cx, cz - MANZANA / 2 + 3, 18, 5, 14);
  // palomas (puntitos que saltan)
  const palomas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 4), mat("#7d7f88"), 40);
  const o = new THREE.Object3D();
  for (let i = 0; i < 40; i++) {
    o.position.set(cx + (Math.random() - 0.5) * 18, 0.32, cz + (Math.random() - 0.5) * 14 + 3);
    o.scale.set(1, 0.8, 1.4);
    o.rotation.y = Math.random() * 6;
    o.updateMatrix();
    palomas.setMatrixAt(i, o.matrix);
  }
  raiz.add(palomas);
  // bancas
  for (const [dx, dz] of [[-6, 6], [6, 6], [-6, -2], [6, -2]]) {
    const banca = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.7), mat("#6b4524"));
    banca.position.set(cx + dx, 0.45, cz + dz);
    raiz.add(banca);
    solido(cx + dx, cz + dz, 2.4, 0.7, 0.6);
  }
}

function crearIglesia(raiz, cx, cz, solido, noche) {
  // plazoleta de piedra
  const piso = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 0.4, 0.22, MANZANA - 0.4), mat("#b8ad98", { flatShading: false }));
  piso.position.set(cx, 0.11, cz);
  piso.receiveShadow = true;
  raiz.add(piso);
  const blanco = mat("#f3efe6");
  const teja = mat("#a5442a");
  const g = new THREE.Group();
  const nave = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 16), blanco);
  nave.position.set(0, 4.5, -2);
  const techo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 6.6, 4, 4, 1), teja);
  techo.rotation.y = Math.PI / 4;
  techo.scale.set(1, 1, 2.2);
  techo.position.set(0, 11, -2);
  const torre = new THREE.Mesh(new THREE.BoxGeometry(3.4, 18, 3.4), blanco);
  torre.position.set(0, 9, 6.6);
  const campanario = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3, 3.8), mat("#e7dcc6"));
  campanario.position.set(0, 16.5, 6.6);
  const cupula = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4, 4), teja);
  cupula.rotation.y = Math.PI / 4;
  cupula.position.set(0, 20, 6.6);
  const cruz = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.4, 0.15), mat("#d4af37", { metalness: 0.8 }));
  cruz.position.set(0, 22.6, 6.6);
  const cruz2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.15), cruz.material);
  cruz2.position.set(0, 22.9, 6.6);
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 0.2), mat("#4a2c16"));
  puerta.position.set(0, 1.8, 8.35);
  const reloj = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: noche ? 0xfff2c0 : 0xf8f8f0 }));
  reloj.position.set(0, 13, 8.32);
  g.add(nave, techo, torre, campanario, cupula, cruz, cruz2, puerta, reloj);
  g.traverse((o) => (o.castShadow = true));
  g.position.set(cx, 0.2, cz - 1);
  raiz.add(g);
  solido(cx, cz - 3, 9.2, 16.4, 12);
  solido(cx, cz + 5.6, 3.6, 3.6, 18);
}

/** Torre alta del Centro: de noche se ilumina con colores que cambian */
function crearTorre(raiz, cx, cz, solido, noche) {
  const g = new THREE.Group();
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x5a7a9a, metalness: 0.7, roughness: 0.15, emissive: noche ? 0x223355 : 0x000000 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 16), mat("#7a7a80"));
  base.position.y = 3;
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(11, 90, 11), vidrio);
  cuerpo.position.y = 51;
  const corona = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), mat("#3a3a40"));
  corona.position.y = 100;
  const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 14, 6), mat("#cccccc", { metalness: 0.8 }));
  antena.position.y = 111;
  const foco = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020, fog: false }));
  foco.position.y = 118;
  // franjas de luces LED en las esquinas
  const led = new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false, transparent: true, opacity: noche ? 1 : 0.25 });
  for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.4, 90, 0.4), led);
    f.position.set(x, 51, z);
    g.add(f);
  }
  g.add(base, cuerpo, corona, antena, foco);
  g.traverse((o) => (o.castShadow = true));
  g.position.set(cx, 0.18, cz);
  raiz.add(g);
  solido(cx, cz, 16.2, 16.2, 100);
  const colores = [0xffd23f, 0x2f80ed, 0xe23b4e, 0x2fbf6b, 0xff3b8a, 0x30e0ff];
  return {
    animar(t) {
      if (!noche) return;
      const k = Math.floor(t / 2.5) % colores.length;
      const mezcla = (t % 2.5) / 2.5;
      led.color.setHex(colores[k]).lerp(new THREE.Color(colores[(k + 1) % colores.length]), mezcla);
      foco.visible = Math.floor(t * 1.5) % 2 === 0;
    },
  };
}

function crearParque(raiz, cx, cz, solido, conFuente = false) {
  const pasto = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 1, 0.22, MANZANA - 1), mat("#4a7a3a", { flatShading: false }));
  pasto.position.set(cx, 0.11, cz);
  pasto.receiveShadow = true;
  raiz.add(pasto);
  if (conFuente) {
    // fuente de agua en el centro
    const borde = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 24), mat("#cfc8b8"));
    borde.position.set(cx, 0.35, cz);
    const agua = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x4a90c0, metalness: 0.3, roughness: 0.1 }));
    agua.position.set(cx, 0.66, cz);
    const centro = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.4, 10), mat("#cfc8b8"));
    centro.position.set(cx, 1.2, cz);
    const taza = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.4, 0.4, 16), mat("#cfc8b8"));
    taza.position.set(cx, 2.4, cz);
    raiz.add(borde, agua, centro, taza);
    solido(cx, cz, 6, 6, 0.7);
  }
  // senderos
  for (const r of [0, Math.PI / 2]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 1, 0.05, 2), mat("#c9b892"));
    s.rotation.y = r;
    s.position.set(cx, 0.24, cz);
    raiz.add(s);
  }
  for (let i = 0; i < 9; i++) {
    let x = cx + (Math.random() - 0.5) * 18;
    let z = cz + (Math.random() - 0.5) * 18;
    if (Math.abs(x - cx) < 4.5 && Math.abs(z - cz) < 4.5) x += 7;
    if (Math.abs(x - cx) < 1.5) x += 3;
    if (Math.abs(z - cz) < 1.5) z += 3;
    const arbol = new THREE.Group();
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 4, 7), mat("#5a3a22"));
    tronco.position.y = 2;
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), mat(Math.random() < 0.5 ? "#2f6b2f" : "#3d7a33"));
    copa.position.y = 5;
    copa.scale.y = 1.2;
    arbol.add(tronco, copa);
    arbol.position.set(x, 0, z);
    arbol.traverse((o) => (o.castShadow = true));
    raiz.add(arbol);
    solido(x, z, 0.8, 0.8, 5);
  }
}

function crearEstacion() {
  const g = new THREE.Group();
  const vidrio = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, metalness: 0.4, roughness: 0.1 });
  const rojo = mat("#c8102e", { metalness: 0.3 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 14), vidrio);
  cuerpo.position.y = 1.9;
  const techo = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 15), rojo);
  techo.position.y = 3.75;
  g.add(cuerpo, techo);
  for (const z of [-7, -3.5, 0, 3.5, 7]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 0.2), mat("#d0d0d0", { metalness: 0.8 }));
    col.position.set(-1.8, 1.8, z);
    g.add(col);
  }
  const letrero = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshBasicMaterial({ map: texturaTexto("TRANSMILENIO · SALIDA", "#c8102e", "#fff", 512, 110), side: THREE.DoubleSide }));
  letrero.position.set(-2.25, 4.4, 0);
  letrero.rotation.y = -Math.PI / 2;
  g.add(letrero);
  // puertas que se abren cuando se recogen todas las arepas
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 2.2), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.7 }));
  puerta.position.set(-1.85, 1.5, 0);
  g.add(puerta);
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 60, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x4cff7a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  haz.position.set(-3.5, 30, 0);
  g.add(haz);
  return {
    grupo: g,
    abierta: false,
    abrir() {
      this.abierta = true;
      puerta.material.color.set(0x4cff7a);
    },
    animar(t) {
      haz.material.opacity = this.abierta ? 0.22 + Math.sin(t * 4) * 0.08 : 0;
      puerta.material.opacity = 0.5 + Math.sin(t * 5) * 0.2;
    },
  };
}
