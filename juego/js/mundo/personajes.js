/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — personajes.js
   Todos los personajes en 3D estilo "low poly" (como juegos de 64 bits),
   hechos con formas simples y animados con código.

   Jugador ............ colombiano con sombrero vueltiao
   Caos de la calle ... agente de tránsito, perro callejero, cobrador en moto
   Corraleja .......... toro bravo
   Leyendas ........... La Llorona, La Patasola, El Mohán, El Sombrerón
   ===================================================================== */
import * as THREE from "three";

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
export function crearJugador(color = "#ffd23f") {
  const g = new THREE.Group();
  const piel = mat("#c98e67");
  const camiseta = mat(color);
  const jean = mat("#2b3f6b");
  const tenis = mat("#f4f4f4");

  // piernas
  const piernas = [-0.13, 0.13].map((x) => {
    const pierna = articulacion(x, 0.85, 0,
      caja(0.18, 0.5, 0.2, jean, 0, -0.25, 0),
      caja(0.16, 0.38, 0.18, jean, 0, -0.62, 0),
      caja(0.2, 0.1, 0.32, tenis, 0, -0.82, 0.05));
    g.add(pierna);
    return pierna;
  });
  // torso con franja tricolor
  const torso = caja(0.5, 0.6, 0.3, camiseta, 0, 1.15, 0);
  g.add(torso);
  g.add(caja(0.51, 0.06, 0.31, mat("#ffd23f"), 0, 1.02, 0));
  g.add(caja(0.51, 0.04, 0.31, mat("#2f80ed"), 0, 0.97, 0));
  g.add(caja(0.51, 0.04, 0.31, mat("#e23b4e"), 0, 0.93, 0));
  // mochila wayuu
  g.add(caja(0.34, 0.4, 0.14, mat("#d9367a"), 0, 1.15, -0.22));
  g.add(caja(0.34, 0.08, 0.15, mat("#ffb020"), 0, 1.08, -0.22));
  // brazos
  const brazos = [-0.33, 0.33].map((x) => {
    const b = articulacion(x, 1.38, 0,
      caja(0.14, 0.32, 0.16, camiseta, 0, -0.14, 0),
      caja(0.12, 0.3, 0.14, piel, 0, -0.44, 0));
    g.add(b);
    return b;
  });
  // cabeza
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.62;
  cabeza.add(caja(0.34, 0.36, 0.32, piel));
  cabeza.add(caja(0.06, 0.06, 0.02, mat("#1a1010"), -0.08, 0.03, 0.17));
  cabeza.add(caja(0.06, 0.06, 0.02, mat("#1a1010"), 0.08, 0.03, 0.17));
  cabeza.add(caja(0.14, 0.03, 0.02, mat("#7a2e2e"), 0, -0.09, 0.17));
  const sombrero = sombreroVueltiao();
  sombrero.position.y = 0.2;
  cabeza.add(sombrero);
  g.add(cabeza);

  // anillo de color del jugador en el piso (para reconocerse)
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.y = 0.03;
  g.add(anillo);

  return {
    grupo: g,
    cabeza,
    /** fase de carrera: vel 0 = quieto, 1 = corriendo */
    animar(t, vel = 1, estado = "corre") {
      const f = t * 12 * Math.max(0.4, vel);
      const a = 0.9 * Math.min(1, vel);
      if (estado === "desliza") {
        torso.rotation.x = -1.1;
        piernas.forEach((p) => (p.rotation.x = -1.3));
        brazos.forEach((b) => (b.rotation.x = -2.2));
        cabeza.position.set(0, 0.85, 0.55);
        return;
      }
      torso.rotation.x = 0;
      cabeza.position.set(0, 1.62 + Math.abs(Math.sin(f)) * 0.04 * vel, 0);
      piernas[0].rotation.x = Math.sin(f) * a;
      piernas[1].rotation.x = -Math.sin(f) * a;
      brazos[0].rotation.x = -Math.sin(f) * a * 0.9;
      brazos[1].rotation.x = Math.sin(f) * a * 0.9;
      if (estado === "salta") {
        piernas[0].rotation.x = -0.9;
        piernas[1].rotation.x = 0.4;
        brazos.forEach((b) => (b.rotation.x = -2.6));
      }
      if (estado === "atrapado") {
        brazos.forEach((b) => (b.rotation.x = -3));
      }
    },
  };
}

/* =====================================================================
   CAOS DE LA CALLE
   ===================================================================== */
export function crearAgenteTransito() {
  const g = new THREE.Group();
  const piel = mat("#b07a55");
  const chaleco = mat("#c6f000", { emissive: new THREE.Color("#3a4a00") });
  const pantalon = mat("#1d2a3a");
  const piernas = [-0.13, 0.13].map((x) => {
    const p = articulacion(x, 0.85, 0, caja(0.2, 0.85, 0.22, pantalon, 0, -0.42, 0), caja(0.22, 0.08, 0.3, mat("#111"), 0, -0.85, 0.04));
    g.add(p);
    return p;
  });
  g.add(caja(0.56, 0.65, 0.34, chaleco, 0, 1.17, 0));
  g.add(caja(0.57, 0.06, 0.35, mat("#e0e0e0", { emissive: new THREE.Color("#555") }), 0, 1.2, 0));   // reflectivo
  const brazos = [-0.36, 0.36].map((x) => {
    const b = articulacion(x, 1.42, 0, caja(0.15, 0.6, 0.17, chaleco, 0, -0.28, 0), caja(0.12, 0.12, 0.12, mat("#fff"), 0, -0.62, 0));
    g.add(b);
    return b;
  });
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.68;
  cabeza.add(caja(0.34, 0.36, 0.32, piel));
  cabeza.add(caja(0.38, 0.12, 0.36, mat("#f2f2f2"), 0, 0.2, 0));
  cabeza.add(caja(0.38, 0.03, 0.2, mat("#111"), 0, 0.15, 0.24));           // visera
  cabeza.add(caja(0.08, 0.04, 0.06, mat("#c0c0c0", { metalness: 0.8 }), 0, -0.1, 0.19));   // pito
  g.add(cabeza);
  return {
    grupo: g,
    nombre: "Agente de tránsito",
    animar(t, vel = 1) {
      const f = t * 11;
      piernas[0].rotation.x = Math.sin(f) * 0.8 * vel;
      piernas[1].rotation.x = -Math.sin(f) * 0.8 * vel;
      brazos[0].rotation.x = -2.6 + Math.sin(t * 9) * 0.4;     // brazo arriba: "¡pare!"
      brazos[1].rotation.x = Math.sin(f) * 0.7;
      cabeza.rotation.z = Math.sin(t * 5) * 0.08;
    },
  };
}

export function crearPerro(color = "#8a5a2b") {
  const g = new THREE.Group();
  const m = mat(color);
  const oscuro = mat("#3a2412");
  const cuerpo = caja(0.32, 0.3, 0.75, m, 0, 0.5, 0);
  g.add(cuerpo);
  const patas = [[-0.12, 0.25], [0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]].map(([x, z]) => {
    const p = articulacion(x, 0.42, z, caja(0.09, 0.4, 0.09, oscuro, 0, -0.2, 0));
    g.add(p);
    return p;
  });
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.72, 0.45);
  cabeza.add(caja(0.28, 0.26, 0.3, m));
  cabeza.add(caja(0.16, 0.13, 0.18, oscuro, 0, -0.05, 0.2));
  cabeza.add(caja(0.08, 0.16, 0.06, oscuro, -0.11, 0.17, -0.05));
  cabeza.add(caja(0.08, 0.16, 0.06, oscuro, 0.11, 0.17, -0.05));
  cabeza.add(caja(0.12, 0.03, 0.08, mat("#e23b4e"), 0, -0.13, 0.25));     // lengua afuera
  g.add(cabeza);
  const cola = articulacion(0, 0.6, -0.38, caja(0.06, 0.06, 0.3, m, 0, 0.08, -0.12));
  g.add(cola);
  return {
    grupo: g,
    nombre: "Perro callejero",
    animar(t, vel = 1) {
      const f = t * 16;
      patas[0].rotation.x = patas[3].rotation.x = Math.sin(f) * 0.9 * vel;
      patas[1].rotation.x = patas[2].rotation.x = -Math.sin(f) * 0.9 * vel;
      cuerpo.position.y = 0.5 + Math.abs(Math.sin(f)) * 0.05;
      cola.rotation.y = Math.sin(t * 20) * 0.7;
      cabeza.rotation.x = Math.sin(f) * 0.1;
    },
  };
}

export function crearCobradorMoto() {
  const g = new THREE.Group();
  const llanta = mat("#141414");
  const rines = [0.7, -0.7].map((z) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 6, 14), llanta);
    r.rotation.y = Math.PI / 2;
    r.position.set(0, 0.36, z);
    g.add(r);
    return r;
  });
  g.add(caja(0.3, 0.3, 1.3, mat("#c8102e", { metalness: 0.4 }), 0, 0.68, 0));         // tanque/chasis
  g.add(caja(0.34, 0.12, 0.6, mat("#111"), 0, 0.86, -0.3));                             // sillín
  g.add(caja(0.7, 0.06, 0.06, mat("#888", { metalness: 0.9 }), 0, 1.1, 0.55));          // manubrio
  g.add(caja(0.18, 0.14, 0.08, mat("#fff8c0", { emissive: new THREE.Color("#fff3a0"), emissiveIntensity: 2 }), 0, 0.92, 0.7));   // farola
  // conductor
  const piel = mat("#a8724f");
  g.add(caja(0.5, 0.6, 0.32, mat("#f2f2f2"), 0, 1.35, -0.2));                            // camisa blanca
  g.add(caja(0.3, 0.38, 0.12, mat("#3b2a1a"), 0, 1.35, -0.42));                          // canguro
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.85, -0.15);
  cabeza.add(caja(0.42, 0.44, 0.42, mat("#1b1b1b", { metalness: 0.3 })));               // casco
  cabeza.add(caja(0.34, 0.16, 0.05, mat("#6fb7ff", { metalness: 0.6, roughness: 0.2 }), 0, 0.02, 0.21));   // visor
  g.add(cabeza);
  // brazo con la libreta del "gota a gota"
  const brazo = articulacion(0.3, 1.55, -0.15, caja(0.13, 0.5, 0.14, piel, 0, -0.2, 0.15), caja(0.2, 0.26, 0.04, mat("#f4e9c8"), 0, -0.48, 0.25));
  g.add(brazo);
  g.add(articulacion(-0.3, 1.55, -0.15, caja(0.13, 0.5, 0.14, piel, 0, -0.18, 0.25)));
  return {
    grupo: g,
    nombre: "Cobrador gota a gota",
    animar(t, vel = 1) {
      rines.forEach((r) => (r.rotation.x = t * 20 * vel));
      g.rotation.z = Math.sin(t * 3) * 0.05;
      brazo.rotation.x = -1.2 + Math.sin(t * 6) * 0.5;       // agitando la libreta
      cabeza.rotation.y = Math.sin(t * 2) * 0.2;
    },
  };
}

/* =====================================================================
   CORRALEJA
   ===================================================================== */
export function crearToro() {
  const g = new THREE.Group();
  const negro = mat("#1c1410");
  const cuerpo = caja(0.9, 0.85, 1.7, negro, 0, 1.0, 0);
  g.add(cuerpo);
  g.add(caja(0.95, 0.5, 0.5, negro, 0, 1.45, 0.45));          // joroba
  const patas = [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]].map(([x, z]) => {
    const p = articulacion(x, 0.75, z, caja(0.2, 0.75, 0.22, negro, 0, -0.37, 0), caja(0.22, 0.1, 0.24, mat("#0a0a0a"), 0, -0.75, 0));
    g.add(p);
    return p;
  });
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.25, 1.0);
  cabeza.add(caja(0.6, 0.55, 0.55, negro));
  cabeza.add(caja(0.42, 0.28, 0.2, mat("#3a2a24"), 0, -0.18, 0.3));
  for (const s of [-1, 1]) {
    const cuerno = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 6), mat("#efe6d0"));
    cuerno.position.set(s * 0.42, 0.25, 0.05);
    cuerno.rotation.z = -s * 1.1;
    cabeza.add(cuerno);
    cabeza.add(caja(0.07, 0.07, 0.02, mat("#ff2a2a", { emissive: new THREE.Color("#ff0000"), emissiveIntensity: 2 }), s * 0.16, 0.08, 0.28));
  }
  const argolla = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), mat("#d4a64a", { metalness: 1 }));
  argolla.position.set(0, -0.3, 0.42);
  cabeza.add(argolla);
  g.add(cabeza);
  const cola = articulacion(0, 1.3, -0.85, caja(0.05, 0.6, 0.05, negro, 0, -0.3, 0));
  g.add(cola);
  return {
    grupo: g,
    nombre: "Toro de corraleja",
    animar(t, vel = 1) {
      const f = t * 13 * vel;
      patas[0].rotation.x = patas[3].rotation.x = Math.sin(f) * 0.8;
      patas[1].rotation.x = patas[2].rotation.x = -Math.sin(f) * 0.8;
      cuerpo.rotation.x = Math.sin(f * 2) * 0.04;
      cabeza.rotation.x = 0.25 + Math.sin(f) * 0.15;        // cabeza baja: ¡embiste!
      cola.rotation.z = Math.sin(t * 8) * 0.6;
    },
  };
}

/* =====================================================================
   LEYENDAS COLOMBIANAS
   ===================================================================== */
export function crearLlorona() {
  const g = new THREE.Group();
  const blanco = mat("#e8eef7", { transparent: true, opacity: 0.85, emissive: new THREE.Color("#4a6b8a"), emissiveIntensity: 0.8 });
  const vestido = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 10, 1, true), blanco);
  vestido.position.y = 1.1;
  g.add(vestido);
  g.add(caja(0.4, 0.5, 0.3, blanco, 0, 1.9, 0));
  const cabeza = new THREE.Group();
  cabeza.position.y = 2.35;
  cabeza.add(caja(0.32, 0.38, 0.3, mat("#dfe6ef")));
  cabeza.add(caja(0.42, 0.5, 0.4, mat("#0c0c12"), 0, 0.02, -0.06));            // pelo largo
  cabeza.add(caja(0.42, 0.9, 0.12, mat("#0c0c12"), 0, -0.35, -0.2));
  for (const s of [-1, 1]) cabeza.add(caja(0.06, 0.08, 0.02, mat("#000", { emissive: new THREE.Color("#7fd3ff"), emissiveIntensity: 3 }), s * 0.07, 0.03, 0.16));
  cabeza.add(caja(0.1, 0.14, 0.02, mat("#000"), 0, -0.1, 0.16));              // boca abierta: "¡Ay mis hijos!"
  g.add(cabeza);
  const brazos = [-0.28, 0.28].map((x) => {
    const b = articulacion(x, 2.05, 0, caja(0.1, 0.7, 0.1, blanco, 0, -0.3, 0));
    b.rotation.x = -1.4;
    g.add(b);
    return b;
  });
  const luz = new THREE.PointLight(0x7fd3ff, 3, 6, 1.5);
  luz.position.y = 1.8;
  g.add(luz);
  return {
    grupo: g,
    nombre: "La Llorona",
    animar(t) {
      g.children[0].position.y = 1.1 + Math.sin(t * 2) * 0.15;
      cabeza.position.y = 2.35 + Math.sin(t * 2) * 0.15;
      brazos.forEach((b, i) => (b.rotation.x = -1.4 + Math.sin(t * 3 + i) * 0.2));
      vestido.rotation.y = t * 0.8;
      luz.intensity = 2.5 + Math.sin(t * 7) * 0.8;
    },
    flota: true,
  };
}

export function crearPatasola() {
  const g = new THREE.Group();
  const vestido = mat("#2f4a2a");
  const piel = mat("#8a7a62");
  const pierna = articulacion(0, 0.9, 0, caja(0.22, 0.9, 0.24, piel, 0, -0.45, 0), caja(0.3, 0.12, 0.4, mat("#3a2a1a"), 0, -0.9, 0.06));
  g.add(pierna);
  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 8), vestido);
  torso.position.y = 1.35;
  g.add(torso);
  g.add(caja(0.42, 0.5, 0.3, vestido, 0, 1.95, 0));
  const cabeza = new THREE.Group();
  cabeza.position.y = 2.4;
  cabeza.add(caja(0.34, 0.38, 0.32, piel));
  cabeza.add(caja(0.5, 0.2, 0.42, mat("#2b1a0e"), 0, 0.2, -0.02));
  cabeza.add(caja(0.5, 1.1, 0.14, mat("#2b1a0e"), 0, -0.4, -0.2));           // melena enredada
  for (const s of [-1, 1]) cabeza.add(caja(0.06, 0.05, 0.02, mat("#000", { emissive: new THREE.Color("#ff3b1f"), emissiveIntensity: 3 }), s * 0.08, 0.04, 0.17));
  cabeza.add(caja(0.18, 0.05, 0.02, mat("#f2f2f2"), 0, -0.1, 0.17));          // dientes
  g.add(cabeza);
  const brazos = [-0.3, 0.3].map((x) => {
    const b = articulacion(x, 2.1, 0, caja(0.1, 0.75, 0.1, piel, 0, -0.35, 0), caja(0.16, 0.12, 0.16, mat("#5a4a32"), 0, -0.75, 0));
    g.add(b);
    return b;
  });
  return {
    grupo: g,
    nombre: "La Patasola",
    animar(t, vel = 1) {
      const s = Math.abs(Math.sin(t * 7 * vel));          // brinca en una sola pata
      g.position.y = (g.userData.yBase || 0) + s * 0.6;
      pierna.rotation.x = Math.sin(t * 7) * 0.3;
      brazos.forEach((b, i) => (b.rotation.x = -1.8 + Math.sin(t * 9 + i * 2) * 0.6));
      cabeza.rotation.z = Math.sin(t * 4) * 0.15;
    },
    salta: true,
  };
}

export function crearMohan() {
  const g = new THREE.Group();
  const pelo = mat("#5b4632");
  const barba = mat("#cfc8bb");
  const piernas = [-0.18, 0.18].map((x) => {
    const p = articulacion(x, 0.8, 0, caja(0.26, 0.8, 0.28, pelo, 0, -0.4, 0));
    g.add(p);
    return p;
  });
  g.add(caja(0.8, 0.85, 0.55, pelo, 0, 1.3, 0));
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.95;
  cabeza.add(caja(0.48, 0.46, 0.44, mat("#7a5a3e")));
  cabeza.add(caja(0.56, 0.7, 0.2, barba, 0, -0.35, 0.22));                     // barbota
  cabeza.add(caja(0.6, 0.3, 0.5, barba, 0, 0.2, -0.05));
  for (const s of [-1, 1]) cabeza.add(caja(0.07, 0.07, 0.02, mat("#000", { emissive: new THREE.Color("#ffd23f"), emissiveIntensity: 2 }), s * 0.1, 0.04, 0.23));
  const sombrero = new THREE.Group();
  sombrero.add(cil(0.55, 0.58, 0.05, mat("#6b5a2e"), 0, 0.3, 0, 12));
  sombrero.add(cil(0.25, 0.3, 0.3, mat("#6b5a2e"), 0, 0.45, 0, 12));
  cabeza.add(sombrero);
  g.add(cabeza);
  const brazos = [-0.5, 0.5].map((x) => {
    const b = articulacion(x, 1.65, 0, caja(0.22, 0.85, 0.24, pelo, 0, -0.4, 0));
    g.add(b);
    return b;
  });
  return {
    grupo: g,
    nombre: "El Mohán",
    animar(t, vel = 1) {
      const f = t * 8 * vel;
      piernas[0].rotation.x = Math.sin(f) * 0.6;
      piernas[1].rotation.x = -Math.sin(f) * 0.6;
      brazos[0].rotation.x = -1.2 + Math.sin(f) * 0.5;
      brazos[1].rotation.x = -1.2 - Math.sin(f) * 0.5;
      cabeza.rotation.y = Math.sin(t * 1.5) * 0.3;
    },
  };
}

export function crearSombreron() {
  const g = new THREE.Group();
  const negro = mat("#0d0d10");
  const capa = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.0, 8, 1, true), mat("#16121c", { side: THREE.DoubleSide }));
  capa.position.y = 1.2;
  g.add(capa);
  const sombrero = new THREE.Group();
  sombrero.position.y = 2.35;
  sombrero.add(cil(1.0, 1.05, 0.08, negro, 0, 0, 0, 16));                      // ala gigante
  sombrero.add(cil(0.45, 0.5, 0.75, negro, 0, 0.4, 0, 14));
  sombrero.add(cil(0.51, 0.51, 0.12, mat("#6b1b1b"), 0, 0.12, 0, 14));
  g.add(sombrero);
  for (const s of [-1, 1]) {
    const ojo = caja(0.12, 0.06, 0.02, mat("#000", { emissive: new THREE.Color("#ff2020"), emissiveIntensity: 4 }), s * 0.14, 2.1, 0.45);
    g.add(ojo);
  }
  const luz = new THREE.PointLight(0xff3020, 2.5, 5, 1.5);
  luz.position.set(0, 2.1, 0.6);
  g.add(luz);
  return {
    grupo: g,
    nombre: "El Sombrerón",
    animar(t) {
      sombrero.rotation.y = Math.sin(t * 1.5) * 0.3;
      capa.rotation.y = t * 1.2;
      g.children[0].scale.x = 1 + Math.sin(t * 6) * 0.06;
      luz.intensity = 2 + Math.sin(t * 9) * 0.8;
    },
    flota: true,
  };
}

/* ---------- catálogo por tipo de persecución ---------- */
export const PERSEGUIDORES = {
  caos: [crearAgenteTransito, crearPerro, crearCobradorMoto],
  corraleja: [crearToro],
  leyendas: [crearLlorona, crearPatasola, crearMohan, crearSombreron],
};
