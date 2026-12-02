/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — escenarios.js
   1) Calles infinitas para el modo corredor (cada ciudad con su estilo)
   2) El pueblo con plaza, iglesia y casas para el modo mapa abierto
   ===================================================================== */
import * as THREE from "three";
import { mat } from "./personajes.js";
import { texturaTexto } from "./objetos.js";

export const CARRILES = [-2.2, 0, 2.2];

/** ubica una malla (y la gira en Y si se pide) */
function poner(malla, x, y, z, rotY = 0) {
  malla.position.set(x, y, z);
  malla.rotation.y = rotY;
  return malla;
}
export const LARGO_TRAMO = 30;
const N_TRAMOS = 7;

/* ---------- fachadas pintadas en canvas (ventanas, balcones, puertas) ---------- */
function texturaFachada(color, estilo, noche) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 256);
  // ladrillo bogotano
  if (estilo === "ladrillo") {
    g.fillStyle = "rgba(0,0,0,.12)";
    for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 128, 1);
    for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 0 : 8; x < 128; x += 16) g.fillRect(x, y, 1, 8);
  }
  // zócalo
  g.fillStyle = "rgba(0,0,0,.25)";
  g.fillRect(0, 226, 128, 30);
  // ventanas
  for (let piso = 0; piso < 3; piso++) {
    for (let k = 0; k < 2; k++) {
      const x = 18 + k * 58;
      const y = 30 + piso * 66;
      const prendida = noche && Math.random() < 0.6;
      g.fillStyle = prendida ? "#ffd27a" : "#1d2733";
      g.fillRect(x, y, 34, 40);
      g.fillStyle = "rgba(255,255,255,.85)";
      g.fillRect(x - 3, y - 3, 40, 3);
      g.fillRect(x - 3, y + 40, 40, 4);
      if (estilo === "colonial") {
        // balcón de madera y buganvilias
        g.fillStyle = "#5a3418";
        g.fillRect(x - 6, y + 30, 46, 14);
        g.fillStyle = "#3a200e";
        for (let b = 0; b < 46; b += 6) g.fillRect(x - 6 + b, y + 30, 2, 14);
        g.fillStyle = "#e0368c";
        for (let f = 0; f < 6; f++) g.fillRect(x - 6 + Math.random() * 44, y + 26 + Math.random() * 6, 5, 5);
      }
    }
  }
  // puerta
  g.fillStyle = "#5a3418";
  g.fillRect(48, 200, 32, 56);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- fondo del cielo (degradado) ---------- */
function texturaCielo(arriba, abajo) {
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, arriba);
  grad.addColorStop(1, abajo);
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* =====================================================================
   1) MODO CORREDOR
   ===================================================================== */
export function crearEscenarioCorredor(scene, nivel) {
  const raiz = new THREE.Group();
  scene.add(raiz);
  scene.background = texturaCielo(nivel.cielo[0], nivel.cielo[1]);
  scene.fog = new THREE.FogExp2(nivel.niebla, nivel.nieblaDensidad);

  // luces según la hora
  const sol = new THREE.DirectionalLight(nivel.noche ? 0x8090ff : 0xfff1dc, nivel.noche ? 0.5 : 2.2);
  sol.position.set(-8, 14, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 14, bottom: -14, near: 1, far: 50 });
  raiz.add(sol, sol.target);
  raiz.add(new THREE.HemisphereLight(nivel.noche ? 0x5a5aa0 : 0xdfe9ff, nivel.noche ? 0x1a1424 : 0x6b5a4a, nivel.noche ? 1.1 : 1.0));

  const estilo = nivel.fondo === "murallas" || nivel.fondo === "palmas" ? "colonial" : nivel.fondo === "montanas" ? "ladrillo" : "liso";
  const texturas = nivel.fachadas.map((c) => texturaFachada(c, estilo, nivel.noche));
  const matSuelo = mat(nivel.suelo, { flatShading: false, roughness: 0.95 });
  const matAnden = mat(nivel.anden, { flatShading: false });
  const matLinea = new THREE.MeshBasicMaterial({ color: nivel.noche ? 0x8a8060 : 0xf4f0e0 });

  function crearTramo() {
    const t = new THREE.Group();
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(8, LARGO_TRAMO), matSuelo);
    suelo.rotation.x = -Math.PI / 2;
    suelo.position.z = -LARGO_TRAMO / 2;
    suelo.receiveShadow = true;
    t.add(suelo);
    // líneas de los carriles
    for (const x of [-1.1, 1.1]) {
      for (let z = 0; z < LARGO_TRAMO; z += 5) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 2.2), matLinea);
        l.rotation.x = -Math.PI / 2;
        l.position.set(x, 0.01, -z - 1.2);
        t.add(l);
      }
    }
    // andenes
    for (const s of [-1, 1]) {
      const anden = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.25, LARGO_TRAMO), matAnden);
      anden.position.set(s * 5.75, 0.12, -LARGO_TRAMO / 2);
      anden.receiveShadow = true;
      t.add(anden);
    }
    // edificios / casas a los lados
    for (const s of [-1, 1]) {
      let z = 0;
      while (z < LARGO_TRAMO - 2) {
        const ancho = 5 + Math.random() * 4;
        const alto = nivel.fondo === "palmas" || nivel.fondo === "palcos" ? 4 + Math.random() * 2.5 : 6 + Math.random() * 9;
        const tex = texturas[(Math.random() * texturas.length) | 0].clone();
        tex.needsUpdate = true;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(Math.max(1, Math.round(ancho / 4)), Math.max(1, Math.round(alto / 7)));
        // de noche las ventanas prendidas brillan solas
        const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, ...(nivel.noche ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 } : {}) });
        const casa = new THREE.Mesh(new THREE.BoxGeometry(4, alto, ancho), m);
        casa.position.set(s * 9.6, alto / 2, -z - ancho / 2);
        casa.castShadow = casa.receiveShadow = true;
        t.add(casa);
        // techo de teja para pueblos y Cartagena
        if (estilo === "colonial" || nivel.fondo === "palcos") {
          const techo = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, ancho + 0.4), mat("#a0442a"));
          techo.position.set(s * 9.4, alto + 0.15, -z - ancho / 2);
          techo.rotation.z = s * 0.18;
          t.add(techo);
        }
        z += ancho + 0.2;
      }
      // postes de luz
      for (let k = 0; k < 2; k++) {
        const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 6), mat("#2b2b30"));
        poste.position.set(s * 4.4, 2.2, -8 - k * 15);
        t.add(poste);
        const bombillo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: nivel.noche ? 0xffd27a : 0xfff4d8 }));
        bombillo.position.set(s * 4.0, 4.3, -8 - k * 15);
        t.add(bombillo);
      }
    }
    decorar(t, nivel);
    return t;
  }

  const tramos = [];
  for (let i = 0; i < N_TRAMOS; i++) {
    const t = crearTramo();
    t.position.z = -i * LARGO_TRAMO + LARGO_TRAMO;
    raiz.add(t);
    tramos.push(t);
  }

  /* ---------- fondo lejano (se mueve con la cámara) ---------- */
  const fondo = crearFondo(nivel);
  scene.add(fondo);

  /* ---------- clima: lluvia (Bogotá) o confeti (corraleja) ---------- */
  let particulas = null;
  if (nivel.lluvia || nivel.confeti) {
    const N = nivel.lluvia ? 1500 : 700;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const paleta = ["#ffd23f", "#2f80ed", "#e23b4e", "#2fbf6b", "#ffffff"].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      pos.set([(Math.random() - 0.5) * 30, Math.random() * 14, -Math.random() * 60 + 8], i * 3);
      const c = nivel.lluvia ? new THREE.Color("#b8c8e0") : paleta[i % 5];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    particulas = new THREE.Points(geo, new THREE.PointsMaterial({ size: nivel.lluvia ? 0.06 : 0.15, vertexColors: true, transparent: true, opacity: 0.8 }));
    particulas.frustumCulled = false;
    scene.add(particulas);
  }

  return {
    /** mueve el mundo hacia la cámara (el jugador "corre") */
    avanzar(dz, t) {
      for (const tr of tramos) {
        tr.position.z += dz;
        if (tr.position.z > LARGO_TRAMO * 2) tr.position.z -= N_TRAMOS * LARGO_TRAMO;
      }
      fondo.userData.animar?.(t);
      if (particulas) {
        const p = particulas.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          let y = p.getY(i) - (nivel.lluvia ? 18 : 2.5) * 0.016;
          let z = p.getZ(i) + dz;
          if (y < 0) y = 14;
          if (z > 10) z -= 60;
          p.setY(i, y);
          p.setZ(i, z);
          if (nivel.confeti) p.setX(i, p.getX(i) + Math.sin(t * 3 + i) * 0.01);
        }
        p.needsUpdate = true;
      }
    },
    destruir() {
      scene.remove(raiz, fondo);
      if (particulas) scene.remove(particulas);
      raiz.traverse((o) => o.geometry?.dispose());
    },
  };
}

/* ---------- detalles propios de cada ciudad ---------- */
function decorar(t, nivel) {
  if (nivel.flores) {
    // materas con flores en los andenes (Feria de las Flores)
    const colores = ["#e23b4e", "#ffd23f", "#ff7ad9", "#ffffff", "#ff7a1a"];
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1;
      const z = -3 - i * 4.5;
      t.add(poner(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), mat("#7a4a22")), s * 6.6, 0.5, z));
      for (let k = 0; k < 5; k++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(colores[(i + k) % 5]));
        f.position.set(s * 6.6 + (Math.random() - 0.5) * 0.6, 0.85 + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.6);
        t.add(f);
      }
    }
  }
  if (nivel.fondo === "palmas") {
    // matas de café y palmas de cera
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1;
      const mata = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 6), mat("#2f6b2a"));
      mata.position.set(s * (6.3 + Math.random() * 0.8), 0.6, -Math.random() * LARGO_TRAMO);
      t.add(mata);
      for (let k = 0; k < 4; k++) {
        const grano = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), mat("#c8102e"));
        grano.position.copy(mata.position).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.2) * 0.6, (Math.random() - 0.5) * 0.8));
        t.add(grano);
      }
    }
    for (const s of [-1, 1]) {
      const palma = new THREE.Group();
      palma.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 16, 8), mat("#cfc6b0")), 0, 8, 0));
      for (let k = 0; k < 7; k++) {
        const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 2.6), mat("#3c7a2e"));
        hoja.position.set(0, 16, 0);
        hoja.rotation.set(0.5, (k / 7) * Math.PI * 2, 0);
        hoja.translateZ(1.1);
        palma.add(hoja);
      }
      palma.position.set(s * 13.5, 0, -Math.random() * LARGO_TRAMO);
      t.add(palma);
    }
  }
  if (nivel.fondo === "palcos") {
    // palcos de madera de la corraleja con público de colores
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const z = -5 - k * 9;
        for (let n = 0; n < 3; n++) {
          t.add(poner(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 7), mat("#8a5a2b")), s * (6.9 + n * 0.9), 1.2 + n * 1.2, z));
          for (let p = 0; p < 6; p++) {
            const persona = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.35), mat(["#e23b4e", "#ffd23f", "#2f80ed", "#fff", "#2fbf6b"][(p + n + k) % 5]));
            persona.position.set(s * (6.9 + n * 0.9), 1.65 + n * 1.2, z - 3 + p * 1.15);
            t.add(persona);
          }
        }
        for (let n = 0; n < 4; n++) t.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.8, 6), mat("#6b4524")), s * (6.5 + n * 0.9), 2.4, z + 3.4));
      }
    }
  }
  if (nivel.fondo === "murallas") {
    // faroles coloniales encendidos
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const farol = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc26a }));
        farol.position.set(s * 7.5, 3.4, -4 - k * 10);
        t.add(farol);
      }
    }
  }
  if (nivel.fondo === "montanas" || nivel.fondo === "metrocable") {
    // letreros de tiendas de barrio
    const tiendas = ["TIENDA DOÑA ROSA", "PANADERÍA", "MISCELÁNEA", "ARREGLOS"];
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map: texturaTexto(tiendas[(Math.random() * 4) | 0], "#ffd23f", "#c8102e") }));
      l.position.set(s * 7.55, 3.0, -6 - Math.random() * 18);
      l.rotation.y = -s * Math.PI / 2;
      t.add(l);
    }
  }
}

/* ---------- lo que se ve en el horizonte ---------- */
function crearFondo(nivel) {
  const g = new THREE.Group();
  g.position.z = -150;
  const montes = (color, n, alto) => {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(25 + Math.random() * 20, alto * (0.6 + Math.random() * 0.6), 6), mat(color));
      m.position.set((i - n / 2) * 30 + Math.random() * 10, 0, -Math.random() * 30);
      g.add(m);
    }
  };
  if (nivel.fondo === "montanas") {
    montes("#3f5a4a", 8, 70);
    // Monserrate: iglesita blanca en la cima
    const cerro = new THREE.Mesh(new THREE.ConeGeometry(40, 85, 6), mat("#355247"));
    cerro.position.set(20, 0, 10);
    g.add(cerro);
    const iglesia = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 2), mat("#ffffff", { emissive: new THREE.Color("#444") }));
    iglesia.position.set(20, 42.5, 10);
    g.add(iglesia);
  }
  if (nivel.fondo === "metrocable") {
    montes("#4e7a4a", 9, 80);
    // casitas en la ladera
    for (let i = 0; i < 70; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2), mat(["#c0532f", "#d47a3a", "#e3c08a"][i % 3]));
      c.position.set((Math.random() - 0.5) * 200, 4 + Math.random() * 25, 15 + Math.random() * 10);
      g.add(c);
    }
    // cabinas del metrocable que se mueven
    const cabinas = [];
    for (let i = 0; i < 6; i++) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 1.6), mat("#ffd23f"));
      g.add(cab);
      cabinas.push(cab);
    }
    const cable = new THREE.Mesh(new THREE.BoxGeometry(220, 0.1, 0.1), mat("#222"));
    cable.position.set(0, 32, 22);
    cable.rotation.z = 0.12;
    g.add(cable);
    g.userData.animar = (t) => cabinas.forEach((c, i) => {
      const x = ((t * 4 + i * 36) % 216) - 108;
      c.position.set(x, 32 + x * 0.12 - 1.2, 22);
    });
  }
  if (nivel.fondo === "palmas") montes("#5b8f4a", 10, 60);
  if (nivel.fondo === "palcos") {
    const sol = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ color: 0xffc46a, fog: false }));
    sol.position.set(0, 25, -40);
    g.add(sol);
    montes("#b98a5a", 8, 30);
  }
  if (nivel.fondo === "murallas") {
    const luna = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }));
    luna.position.set(-30, 45, -40);
    g.add(luna);
    // Torre del Reloj
    const torre = new THREE.Group();
    torre.add(poner(new THREE.Mesh(new THREE.BoxGeometry(10, 22, 8), mat("#f2c14e")), 0, 11, 0));
    torre.add(poner(new THREE.Mesh(new THREE.BoxGeometry(6, 10, 6), mat("#f2c14e")), 0, 27, 0));
    torre.add(poner(new THREE.Mesh(new THREE.ConeGeometry(3.4, 6, 4), mat("#b5482f")), 0, 35, 0));
    torre.add(poner(new THREE.Mesh(new THREE.CircleGeometry(1.8, 20), new THREE.MeshBasicMaterial({ color: 0xfff3c0 })), 0, 27, 3.05));
    g.add(torre);
    const muralla = new THREE.Mesh(new THREE.BoxGeometry(300, 8, 6), mat("#9b8a6a"));
    muralla.position.set(0, 4, 8);
    g.add(muralla);
  }
  return g;
}

/* =====================================================================
   2) MODO PUEBLO (mapa abierto)
   ===================================================================== */
export const TAM_PUEBLO = 60;          // el pueblo va de -60 a 60

export function crearPueblo(scene, nivel) {
  const raiz = new THREE.Group();
  scene.add(raiz);
  const noche = nivel.noche;
  const tarde = nivel.tarde;
  scene.background = texturaCielo(noche ? "#090c24" : tarde ? "#f28b50" : "#5fb0f0", noche ? "#2a1d4a" : tarde ? "#ffd59a" : "#d6ecff");
  scene.fog = new THREE.Fog(noche ? 0x15122c : tarde ? 0xf2b07a : 0xcfe6f7, 50, 150);

  const sol = new THREE.DirectionalLight(noche ? 0x8090ff : tarde ? 0xffb070 : 0xfff2dc, noche ? 0.6 : 2.0);
  sol.position.set(30, 50, 20);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 160 });
  raiz.add(sol);
  raiz.add(new THREE.HemisphereLight(noche ? 0x6a6ab0 : 0xdfeeff, noche ? 0x2a2030 : 0x5a4a3a, noche ? 1.15 : 0.9));

  const obstaculos = [];            // cajas de colisión { minX, maxX, minZ, maxZ }
  const solido = (x, z, w, d) => obstaculos.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

  // suelo: pasto + calles empedradas + plaza
  const pasto = new THREE.Mesh(new THREE.PlaneGeometry(TAM_PUEBLO * 2.6, TAM_PUEBLO * 2.6), mat(noche ? "#1f3a24" : "#5f9a3f", { flatShading: false }));
  pasto.rotation.x = -Math.PI / 2;
  pasto.receiveShadow = true;
  raiz.add(pasto);
  const matCalle = mat("#9b8f80", { flatShading: false });
  for (const [w, d, x, z] of [[TAM_PUEBLO * 2, 8, 0, 0], [8, TAM_PUEBLO * 2, 0, 0], [TAM_PUEBLO * 2, 6, 0, 32], [TAM_PUEBLO * 2, 6, 0, -32], [6, TAM_PUEBLO * 2, 32, 0], [6, TAM_PUEBLO * 2, -32, 0]]) {
    const calle = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matCalle);
    calle.rotation.x = -Math.PI / 2;
    calle.position.set(x, 0.02, z);
    calle.receiveShadow = true;
    raiz.add(calle);
  }
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(14, 40), mat("#c9b99a", { flatShading: false }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  raiz.add(plaza);

  // pila (fuente) en el centro
  const pila = new THREE.Group();
  pila.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.8, 16), mat("#d8d0c0")), 0, 0.4, 0));
  pila.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 16), mat("#4aa8d8", { emissive: new THREE.Color("#0a3a5a") })), 0, 0.75, 0));
  pila.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.2, 8), mat("#d8d0c0")), 0, 1.4, 0));
  pila.traverse((o) => (o.castShadow = true));
  raiz.add(pila);
  solido(0, 0, 6.4, 6.4);

  // iglesia al norte de la plaza
  const iglesia = new THREE.Group();
  iglesia.position.set(0, 0, -22);
  iglesia.add(poner(new THREE.Mesh(new THREE.BoxGeometry(12, 9, 10), mat("#f4efe4")), 0, 4.5, 0));
  for (const x of [-4.5, 4.5]) {
    iglesia.add(poner(new THREE.Mesh(new THREE.BoxGeometry(3, 15, 3), mat("#f4efe4")), x, 7.5, 4));
    iglesia.add(poner(new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 4), mat("#b5482f")), x, 17, 4, Math.PI / 4));
  }
  iglesia.add(poner(new THREE.Mesh(new THREE.BoxGeometry(2.4, 4, 0.2), mat("#5a3418")), 0, 2, 5.05));
  iglesia.add(poner(new THREE.Mesh(new THREE.CircleGeometry(1.2, 16), new THREE.MeshBasicMaterial({ color: noche ? 0xffd27a : 0x2f80ed })), 0, 6.5, 5.05));
  iglesia.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  raiz.add(iglesia);
  solido(0, -22, 12.4, 10.4);
  solido(-4.5, -18, 3.2, 3.2);
  solido(4.5, -18, 3.2, 3.2);

  // casas de colores por manzanas (con balcones)
  const colores = ["#f2f2f2", "#e23b4e", "#2f80ed", "#2fbf6b", "#ffd23f", "#ff7a1a", "#9b5de5", "#3aa0a8"];
  const texs = colores.map((c) => texturaFachada(c, "colonial", noche));
  const manzanas = [[-18, -18], [18, -18], [-18, 18], [18, 18], [-46, -18], [46, -18], [-46, 18], [46, 18], [-18, -46], [18, -46], [-18, 46], [18, 46], [-46, -46], [46, -46], [-46, 46], [46, 46]];
  for (const [mx, mz] of manzanas) {
    if (Math.abs(mx) < 20 && mz < 0 && mz > -30) continue;            // ahí está la iglesia
    for (let k = 0; k < 4; k++) {
      const x = mx + (k % 2 ? 5 : -5);
      const z = mz + (k < 2 ? 5 : -5);
      const alto = 4 + Math.random() * 3;
      const tex = texs[(Math.random() * texs.length) | 0];
      const pared = new THREE.MeshStandardMaterial({ map: tex, ...(noche ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4 } : {}) });
      const casa = new THREE.Mesh(new THREE.BoxGeometry(8.5, alto, 8.5), [pared, pared, mat("#a0442a"), mat("#a0442a"), pared, pared]);
      casa.position.set(x, alto / 2, z);
      casa.castShadow = casa.receiveShadow = true;
      raiz.add(casa);
      const techo = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.2, 4), mat("#a8482c"));
      techo.position.set(x, alto + 1.1, z);
      techo.rotation.y = Math.PI / 4;
      techo.castShadow = true;
      raiz.add(techo);
      solido(x, z, 8.7, 8.7);
    }
  }

  // árboles, bancas y faroles en la plaza
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const x = Math.cos(a) * 11;
    const z = Math.sin(a) * 11;
    if (z < -8 && Math.abs(x) < 6) continue;
    const arbol = new THREE.Group();
    arbol.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.5, 7), mat("#6b4524")), 0, 1.25, 0));
    arbol.add(poner(new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 0), mat(noche ? "#1f4a2a" : "#3f8a3a")), 0, 3.3, 0));
    arbol.position.set(x, 0, z);
    arbol.traverse((o) => (o.castShadow = true));
    raiz.add(arbol);
    solido(x, z, 0.9, 0.9);
  }
  const lucesFarol = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 15.5;
    const z = Math.sin(a) * 15.5;
    raiz.add(poner(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), mat("#2b2b30")), x, 1.8, z));
    raiz.add(poner(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: noche ? 0xffd27a : 0xfff8e0 })), x, 3.7, z));
    if (noche) {
      const l = new THREE.PointLight(0xffc27a, 6, 14, 1.8);
      l.position.set(x, 3.5, z);
      raiz.add(l);
      lucesFarol.push(l);
    }
  }

  // muro del borde del pueblo
  for (const [x, z, w, d] of [[0, -TAM_PUEBLO, TAM_PUEBLO * 2, 1], [0, TAM_PUEBLO, TAM_PUEBLO * 2, 1], [-TAM_PUEBLO, 0, 1, TAM_PUEBLO * 2], [TAM_PUEBLO, 0, 1, TAM_PUEBLO * 2]]) {
    const muro = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), mat("#e8dcc4"));
    muro.position.set(x, 0.8, z);
    muro.castShadow = true;
    raiz.add(muro);
    solido(x, z, w, d);
  }

  // montañas alrededor
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.ConeGeometry(30 + Math.random() * 15, 30 + Math.random() * 25, 6), mat(noche ? "#1a2a2a" : "#4f7a4a"));
    m.position.set(Math.cos(a) * 120, 0, Math.sin(a) * 120);
    raiz.add(m);
  }

  return {
    obstaculos,
    destruir() {
      scene.remove(raiz);
      raiz.traverse((o) => o.geometry?.dispose());
    },
  };
}
