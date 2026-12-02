/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — humanoide.js
   Cuerpo humano "más real": formas redondeadas (cápsulas y esferas),
   sombreado suave, rodillas y codos que se doblan, manos, cuello, nariz,
   orejas y pelo. Lo usan el jugador, los músicos, los policías, el
   agente de tránsito y El Doctor.
   ===================================================================== */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const cache = new Map();
/** material suave (no facetado) con caché */
export function piel(color, extra = {}) {
  const k = `${color}|${JSON.stringify(extra)}`;
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra }));
  return cache.get(k);
}

const geo = new Map();
function capsula(r, largo) {
  const k = `c${r}|${largo}`;
  if (!geo.has(k)) geo.set(k, new THREE.CapsuleGeometry(r, largo, 3, 8));
  return geo.get(k);
}
function esfera(r) {
  const k = `e${r}`;
  if (!geo.has(k)) geo.set(k, new THREE.SphereGeometry(r, 12, 9));
  return geo.get(k);
}
function malla(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}

/**
 * @param {object} o colores y tamaño
 *   tez, camisa, mangas ("larga"|"corta"), pantalon, zapatos, pelo ("corto"|"largo"|"calvo"), colorPelo, escala
 *   mujer (cintura más fina, falda opcional), falda (color o null), material (para fantasmas)
 */
export function crearHumanoide(o = {}) {
  const {
    tez = "#c08a5c", camisa = "#f2f2f2", mangas = "corta", pantalon = "#2a3a5a", zapatos = "#2a2a2a",
    pelo = "corto", colorPelo = "#1a1410", escala = 1, grueso = 1, mujer = false, falda = null, material = null, cejas = true,
  } = o;
  const g = new THREE.Group();
  const mPiel = material || piel(tez);
  const mCamisa = material || piel(camisa);
  const mPant = material || piel(falda ? tez : pantalon);
  const mZap = piel(zapatos, { roughness: 0.5 });

  /* ---- piernas (cadera → rodilla → pie) ---- */
  const piernas = [-0.1, 0.1].map((x) => {
    const cadera = new THREE.Group();
    cadera.position.set(x * grueso, 0.95, 0);
    cadera.add(malla(capsula(0.085 * grueso, 0.3), mPant, 0, -0.22, 0));
    const rodilla = new THREE.Group();
    rodilla.position.y = -0.45;
    rodilla.add(malla(capsula(0.072 * grueso, 0.3), mPant, 0, -0.2, 0));
    const pie = malla(capsula(0.055, 0.15), mZap, 0, -0.43, 0.05);
    pie.rotation.x = Math.PI / 2;
    pie.scale.set(1, 1, 0.75);
    rodilla.add(pie);
    rodilla.add(malla(new THREE.BoxGeometry(0.12, 0.025, 0.27), piel("#e8e4da"), 0, -0.475, 0.05));     // suela
    cadera.add(rodilla);
    cadera.userData.rodilla = rodilla;
    g.add(cadera);
    return cadera;
  });

  /* ---- tronco ---- */
  const torso = new THREE.Group();
  torso.position.y = 1.0;
  const pecho = malla(capsula(0.17, 0.28), mCamisa, 0, 0.3, 0);
  pecho.scale.set((mujer ? 1.1 : 1.25) * grueso, 1, 0.78 * grueso);
  const cintura = malla(capsula(0.15, 0.06), falda ? piel(falda) : mPant, 0, 0.02, 0);
  cintura.scale.set((mujer ? 1.15 : 1.2) * grueso, 1, 0.8 * grueso);
  torso.add(pecho, cintura);
  if (!material) {
    // correa
    const correa = malla(new THREE.CylinderGeometry(0.182, 0.182, 0.035, 16), piel("#2a1a10"));
    correa.scale.set(1.2 * grueso, 1, 0.8 * grueso);
    correa.position.y = 0.09;
    torso.add(correa);
  }
  if (falda) {
    // falda acampanada
    const f = malla(new THREE.CylinderGeometry(0.17, 0.34, 0.5, 16, 1, true), piel(falda, { side: THREE.DoubleSide }), 0, -0.18, 0);
    f.scale.z = 0.85;
    torso.add(f);
  }
  g.add(torso);

  /* ---- brazos (hombro → codo → mano) ---- */
  const brazos = [-0.25, 0.25].map((x) => {
    const hombro = new THREE.Group();
    hombro.position.set(x * grueso, 0.44, 0);
    hombro.add(malla(capsula(0.06, 0.2), mangas === "larga" ? mCamisa : mCamisa, 0, -0.14, 0));
    const codo = new THREE.Group();
    codo.position.y = -0.3;
    codo.add(malla(capsula(0.05, 0.18), mangas === "larga" ? mCamisa : mPiel, 0, -0.13, 0));
    codo.add(malla(esfera(0.055), mPiel, 0, -0.3, 0.01));          // mano
    hombro.add(codo);
    hombro.userData.codo = codo;
    torso.add(hombro);
    return hombro;
  });

  /* ---- cabeza ---- */
  const cabeza = new THREE.Group();
  cabeza.position.y = 0.66;
  torso.add(cabeza);
  cabeza.add(malla(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10), mPiel, 0, -0.04, 0));      // cuello
  const craneo = malla(esfera(0.115), mPiel, 0, 0.1, 0);
  craneo.scale.set(0.95, 1.12, 1.0);
  cabeza.add(craneo);
  cabeza.add(malla(esfera(0.022), mPiel, 0, 0.09, 0.115));                                      // nariz
  for (const lx of [-1, 1]) {
    cabeza.add(malla(esfera(0.02), piel("#f4f4f4"), lx * 0.042, 0.13, 0.1));                   // ojos
    cabeza.add(malla(esfera(0.011), piel("#1a1010"), lx * 0.042, 0.13, 0.117));
    cabeza.add(malla(esfera(0.028), mPiel, lx * 0.112, 0.1, 0));                               // orejas
  }
  cabeza.add(malla(new THREE.BoxGeometry(0.06, 0.012, 0.01), piel(mujer ? "#a8344a" : "#7a3a3a"), 0, 0.035, 0.112));   // boca
  if (cejas) for (const lx of [-1, 1]) {
    const ceja = malla(new THREE.BoxGeometry(0.045, 0.01, 0.012), piel(colorPelo), lx * 0.043, 0.165, 0.108);
    ceja.rotation.z = -lx * 0.12;
    cabeza.add(ceja);
  }
  if (pelo !== "calvo") {
    const pel = malla(new THREE.SphereGeometry(0.122, 16, 10, 0, Math.PI * 2, 0, Math.PI * (pelo === "largo" ? 0.62 : 0.5)), piel(colorPelo, { roughness: 0.9 }), 0, 0.12, -0.008);
    pel.scale.set(0.98, 1.15, 1.02);
    cabeza.add(pel);
    if (pelo === "largo") cabeza.add(malla(capsula(0.1, 0.18), piel(colorPelo, { roughness: 0.9 }), 0, -0.02, -0.07));
  }

  g.scale.setScalar(escala);

  /** caminar / correr: piernas, rodillas, brazos y codos */
  function animar(t, vel = 1, estado = "corre") {
    const f = t * (vel > 0.6 ? 12 : 8) * Math.max(0.4, vel);
    const a = 0.85 * Math.min(1, vel);
    const s = Math.sin(f);
    piernas[0].rotation.x = s * a;
    piernas[1].rotation.x = -s * a;
    piernas[0].userData.rodilla.rotation.x = Math.max(0, -s) * a * 1.3;
    piernas[1].userData.rodilla.rotation.x = Math.max(0, s) * a * 1.3;
    brazos[0].rotation.x = -s * a * 0.8;
    brazos[1].rotation.x = s * a * 0.8;
    brazos[0].userData.codo.rotation.x = -0.3 - a * 0.6;
    brazos[1].userData.codo.rotation.x = -0.3 - a * 0.6;
    torso.position.y = 1.0 + Math.abs(s) * 0.03 * vel;
    torso.rotation.x = vel > 0.7 ? 0.12 : 0;
    if (estado === "salta") {
      piernas[0].rotation.x = -0.9;
      piernas[0].userData.rodilla.rotation.x = 1.2;
      piernas[1].rotation.x = 0.3;
      brazos.forEach((b) => (b.rotation.x = -2.4));
    }
    if (estado === "atrapado") brazos.forEach((b) => { b.rotation.x = -3; b.userData.codo.rotation.x = 0; });
  }

  return { grupo: g, piernas, brazos, torso, cabeza, animar };
}

/** gorra con visera */
export function gorra(color, colorVisera = color) {
  const c = new THREE.Group();
  const m = piel(color);
  const copa = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m);
  copa.position.y = 0.17;
  copa.scale.set(1, 0.72, 1.05);
  const visera = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 16, 1, false, -Math.PI / 2, Math.PI), piel(colorVisera));
  visera.position.set(0, 0.18, 0.1);
  visera.rotation.x = 0.12;
  visera.scale.set(1, 1, 1.1);
  c.add(copa, visera);
  c.traverse((o) => (o.castShadow = true));
  return c;
}

/**
 * Junta las mallas quietas que comparten material dentro de cada articulación
 * (cabeza, brazo, pierna…): el personaje se sigue moviendo igual pero la
 * tarjeta de video lo dibuja en 5-8 pasos en vez de 30.
 */
export function compactar(raiz) {
  const grupos = [];
  raiz.traverse((o) => { if (!o.isMesh) grupos.push(o); });
  for (const padre of grupos) {
    const porMat = new Map();
    for (const h of padre.children) {
      if (!h.isMesh || h.children.length || h.isInstancedMesh || h.material.transparent) continue;
      if (!porMat.has(h.material)) porMat.set(h.material, []);
      porMat.get(h.material).push(h);
    }
    for (const [m, lista] of porMat) {
      if (lista.length < 2) continue;
      const geos = lista.map((h) => {
        h.updateMatrix();
        const g = (h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone()).applyMatrix4(h.matrix);
        for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        return g;
      });
      const unida = new THREE.Mesh(mergeGeometries(geos), m);
      unida.castShadow = true;
      for (const h of lista) padre.remove(h);
      padre.add(unida);
    }
  }
  return raiz;
}
