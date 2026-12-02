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
import { mat } from "./personajes.js";
import { crearObstaculo, texturaTexto } from "./objetos.js";

export const N = 5;            // manzanas por lado
export const MANZANA = 24;     // tamaño de una manzana (con andén)
export const CALLE = 10;       // ancho de la calle
export const PASO = MANZANA + CALLE;
export const LIMITE = (N * PASO + CALLE) / 2;      // 90 m
const ANDEN = 2.6;
const CELDA = 2;               // celda de la grilla de navegación

const centroManzana = (k) => -LIMITE + CALLE + MANZANA / 2 + k * PASO;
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

function texturaGrafiti() {
  const [c, g] = lienzo(256, 128);
  const textos = ["BOGOTÁ", "PAZ", "PARCHE", "LA 7", "AGUANTE", "NO FUTURE", "PIXEL", "CHIBCHA"];
  const colores = ["#ff3b8a", "#30e0ff", "#ffd23f", "#7dff6a", "#ff7a1a", "#b06aff"];
  g.font = `900 ${50 + Math.random() * 20}px Impact, "Arial Black", sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 10;
  g.strokeStyle = "#111";
  const t = textos[(Math.random() * textos.length) | 0];
  g.save();
  g.translate(128, 64);
  g.rotate((Math.random() - 0.5) * 0.3);
  g.strokeText(t, 0, 0);
  g.fillStyle = colores[(Math.random() * colores.length) | 0];
  g.fillText(t, 0, 0);
  g.restore();
  return aTextura(c, false);
}

function texturaCielo(estilo) {
  const [c, g] = lienzo(4, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  const p = {
    tarde: ["#3f6fb0", "#9db8d8", "#f2c08a"],
    lluvia: ["#4a5566", "#7d8896", "#a9b2bc"],
    noche: ["#03040c", "#0b1024", "#2a2236"],
    atardecer: ["#2a2d6a", "#c0567a", "#ffb36b"],
  }[estilo];
  grad.addColorStop(0, p[0]);
  grad.addColorStop(0.6, p[1]);
  grad.addColorStop(1, p[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 512);
  return aTextura(c, false);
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
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.MeshBasicMaterial({ map: texturaCielo(cfg.hora), side: THREE.BackSide, fog: false, depthWrite: false }));
  raiz.add(cielo);
  const colorNiebla = { tarde: 0xc9cfd6, lluvia: 0x8b95a2, noche: 0x0b0d1a, atardecer: 0xc98a8a }[cfg.hora];
  scene.fog = new THREE.Fog(colorNiebla, noche ? 8 : 25, noche ? 75 : cfg.hora === "lluvia" ? 110 : 190);
  scene.background = new THREE.Color(colorNiebla);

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

  /* ---------- manzanas ---------- */
  const estilos = cfg.estilo === "centro" ? ["ladrillo", "concreto", "colonial"] : cfg.estilo === "candelaria" ? ["colonial", "colonial", "ladrillo"] : ["ladrillo", "ladrillo", "concreto"];
  const basePorEstilo = {
    colonial: ["#f2ede2", "#efe2c4", "#e7d3b0", "#f4f4f4", "#e9c9b0", "#d9e4ea"],
    ladrillo: ["#9a4b30"],
    concreto: ["#b9b5ad", "#a6a39b", "#c8c2b6", "#8f9399"],
  };
  // texturas (pocas, para unir geometría por material)
  const materiales = [];
  for (const e of new Set(estilos)) {
    for (const base of basePorEstilo[e].slice(0, 4)) {
      const tex = texturaFachada(e === "concreto" ? "concreto" : e, base, noche);
      materiales.push({ e, m: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, ...(noche ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 } : {}) }), geos: [] });
    }
  }
  const matTecho = mat(cfg.estilo === "candelaria" ? "#9a3e24" : "#5a5a5f");
  const techos = [];
  const andenes = [];
  const extras = [];               // { tipo, x, z, rot }

  const PLAZA = [2, 2];
  const PARQUE = cfg.estilo === "centro" ? [1, 3] : [3, 1];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const cx = centroManzana(i);
      const cz = centroManzana(j);
      andenes.push(new THREE.BoxGeometry(MANZANA, 0.18, MANZANA).translate(cx, 0.09, cz));
      if (i === PLAZA[0] && j === PLAZA[1]) { extras.push({ tipo: "plaza", x: cx, z: cz }); continue; }
      if (i === PARQUE[0] && j === PARQUE[1]) { extras.push({ tipo: "parque", x: cx, z: cz }); continue; }

      // casas alrededor del borde de la manzana, mirando a la calle
      const nucleo = MANZANA - ANDEN * 2;
      solido(cx, cz, nucleo, nucleo);
      for (const lado of [0, 1, 2, 3]) {
        let s = -nucleo / 2;
        while (s < nucleo / 2 - 1) {
          const ancho = Math.min(nucleo / 2 - s, 5 + Math.random() * 4);
          const e = estilos[(Math.random() * estilos.length) | 0];
          const opciones = materiales.filter((m) => m.e === e);
          const mm = opciones[(Math.random() * opciones.length) | 0];
          const alto = e === "colonial" ? 6 + Math.random() * 3 : cfg.estilo === "centro" && Math.random() < 0.25 ? 18 + Math.random() * 22 : 8 + Math.random() * 7;
          const fondo = 7;
          let x, z, w, d;
          if (lado === 0) { x = cx + s + ancho / 2; z = cz - nucleo / 2 + fondo / 2; w = ancho; d = fondo; }
          if (lado === 1) { x = cx + s + ancho / 2; z = cz + nucleo / 2 - fondo / 2; w = ancho; d = fondo; }
          if (lado === 2) { x = cx - nucleo / 2 + fondo / 2; z = cz + s + ancho / 2; w = fondo; d = ancho; }
          if (lado === 3) { x = cx + nucleo / 2 - fondo / 2; z = cz + s + ancho / 2; w = fondo; d = ancho; }
          mm.geos.push(cajaFachada(w - 0.05, alto, d - 0.05, x, alto / 2, z));
          // alero de teja para las coloniales
          if (e === "colonial") {
            const alero = lado < 2 ? new THREE.BoxGeometry(w + 0.2, 0.25, 1.6) : new THREE.BoxGeometry(1.6, 0.25, d + 0.2);
            const ox = lado === 2 ? -fondo / 2 : lado === 3 ? fondo / 2 : 0;
            const oz = lado === 0 ? -fondo / 2 : lado === 1 ? fondo / 2 : 0;
            techos.push(alero.translate(x + ox, alto + 0.1, z + oz));
          } else if (Math.random() < 0.4) {
            techos.push(new THREE.BoxGeometry(1.4, 1.4, 1.4).translate(x, alto + 0.7, z));       // tanque de agua
          }
          // grafiti en algunas paredes
          if (Math.random() < 0.18 && e !== "colonial") extras.push({ tipo: "grafiti", x, z, lado, w, d });
          s += ancho;
        }
      }
      // relleno del centro de la manzana
      const relleno = materiales[(Math.random() * materiales.length) | 0];
      relleno.geos.push(cajaFachada(nucleo - 14, 6, nucleo - 14, cx, 3, cz));
    }
  }
  for (const m of materiales) {
    if (!m.geos.length) continue;
    const malla = new THREE.Mesh(mergeGeometries(m.geos), m.m);
    malla.castShadow = malla.receiveShadow = true;
    raiz.add(malla);
  }
  if (techos.length) {
    const t = new THREE.Mesh(mergeGeometries(techos), matTecho);
    t.castShadow = true;
    raiz.add(t);
  }
  const mAnden = new THREE.Mesh(mergeGeometries(andenes), new THREE.MeshStandardMaterial({ map: (() => { const t = texturaAnden(); t.repeat.set(6, 6); return t; })(), roughness: 0.9 }));
  mAnden.receiveShadow = true;
  raiz.add(mAnden);

  /* ---------- plaza (tipo Plaza de Bolívar) y parque ---------- */
  for (const ex of extras) {
    if (ex.tipo === "plaza") crearPlaza(estaticos, ex.x, ex.z, solido, noche);
    if (ex.tipo === "parque") crearParque(estaticos, ex.x, ex.z, solido);
    if (ex.tipo === "grafiti") {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshStandardMaterial({ map: texturaGrafiti(), transparent: true, roughness: 0.9 }));
      const desf = 0.06;
      if (ex.lado === 0) { p.position.set(ex.x, 1.6, ex.z - ex.d / 2 - desf); p.rotation.y = Math.PI; }
      if (ex.lado === 1) { p.position.set(ex.x, 1.6, ex.z + ex.d / 2 + desf); }
      if (ex.lado === 2) { p.position.set(ex.x - ex.w / 2 - desf, 1.6, ex.z); p.rotation.y = -Math.PI / 2; }
      if (ex.lado === 3) { p.position.set(ex.x + ex.w / 2 + desf, 1.6, ex.z); p.rotation.y = Math.PI / 2; }
      raiz.add(p);
    }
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
  raiz.add(new THREE.Mesh(mergeGeometries(geoPoste), mat("#3a3a40")));
  raiz.add(new THREE.Mesh(mergeGeometries(geoBombillo), new THREE.MeshBasicMaterial({ color: noche ? 0xffd38a : 0xd8d8d0 })));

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
      if (Math.random() < 0.55) {
        const vertical = Math.random() < 0.5;
        const c = centroCalle(k) + (Math.random() < 0.5 ? -1 : 1) * (CALLE / 2 - 1.3);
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
  for (let n = 0; n < 9; n++) {
    const i = (Math.random() * N) | 0;
    const j = (Math.random() * N) | 0;
    if ((i === PLAZA[0] && j === PLAZA[1]) || (i === PARQUE[0] && j === PARQUE[1])) continue;
    const lado = (Math.random() * 4) | 0;
    const cx = centroManzana(i);
    const cz = centroManzana(j);
    const o = crearObstaculo("carreta");
    const off = MANZANA / 2 - 1.3;
    const x = cx + (lado === 2 ? -off : lado === 3 ? off : (Math.random() - 0.5) * 12);
    const z = cz + (lado === 0 ? -off : lado === 1 ? off : (Math.random() - 0.5) * 12);
    o.grupo.position.set(x, 0.18, z);
    o.grupo.scale.setScalar(0.8);
    estaticos.add(o.grupo);
    solido(x, z, 1.6, 1.6, 2);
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

  // Cerros orientales con Monserrate (siempre al oriente, -z)
  const cerros = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(70 + Math.random() * 40, 120 + Math.random() * 80, 7), mat(noche ? "#0c1410" : "#2f4a35", { fog: false }));
    c.position.set(-260 + i * 65, 0, -330 - Math.random() * 60);
    cerros.add(c);
  }
  const monserrate = new THREE.Group();
  monserrate.add(new THREE.Mesh(new THREE.BoxGeometry(14, 8, 9), new THREE.MeshBasicMaterial({ color: noche ? 0xfff2cc : 0xf4f4f4, fog: false })));
  for (const x of [-4, 4]) {
    const torre = new THREE.Mesh(new THREE.BoxGeometry(3, 10, 3), new THREE.MeshBasicMaterial({ color: noche ? 0xfff2cc : 0xf4f4f4, fog: false }));
    torre.position.set(x, 6, 4);
    monserrate.add(torre);
  }
  monserrate.position.set(20, 175, -350);
  cerros.add(monserrate);
  const cerroM = new THREE.Mesh(new THREE.ConeGeometry(95, 180, 7), mat(noche ? "#0f1813" : "#355a3c", { fog: false }));
  cerroM.position.set(20, 85, -352);
  cerros.add(cerroM);
  estaticos.add(cerros);
  raiz.add(hornear(estaticos));

  /* ---------- la estación de TransMilenio (la salida) ---------- */
  const salida = new THREE.Vector3(centroCalle(N) - 0.5, 0, centroManzana(0));
  const estacion = crearEstacion();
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
    solidos,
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
      if (lluvia) scene.remove(lluvia);
      raiz.traverse((o) => o.geometry?.dispose());
    },
  };
}

/** une todas las mallas de un grupo en una sola por material (muchas menos llamadas de dibujo) */
function hornear(grupo) {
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
function crearCarro(color, taxi) {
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
  const piso = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 0.4, 0.2, MANZANA - 0.4), mat("#bdb6a8", { flatShading: false }));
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

function crearParque(raiz, cx, cz, solido) {
  const pasto = new THREE.Mesh(new THREE.BoxGeometry(MANZANA - 1, 0.22, MANZANA - 1), mat("#4a7a3a", { flatShading: false }));
  pasto.position.set(cx, 0.11, cz);
  pasto.receiveShadow = true;
  raiz.add(pasto);
  for (let i = 0; i < 9; i++) {
    const x = cx + (Math.random() - 0.5) * 18;
    const z = cz + (Math.random() - 0.5) * 18;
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
