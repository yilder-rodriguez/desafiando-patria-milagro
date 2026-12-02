/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — musicos.js
   Músicos de la calle (personajes inventados, inspirados en la música
   colombiana, no en ninguna persona real):
     · El Juglar Vallenato  — acordeón y sombrero vueltiao
     · La Cumbiambera       — pollera y velas, bailando cumbia
     · El Picotero          — su picó gigante de champeta
     · El Llanero           — cuatro y sombrero llanero, joropo
     · El Salsero Caleño    — camisa de flores, salsa
   Cada uno toca SU música (se oye más fuerte al acercarte). Si le oprimes
   X al lado, "toca una" y los perseguidores cercanos se ponen a bailar.
   ===================================================================== */
import * as THREE from "three";
import { mat, caja, cil, bola, articulacion, sombreroVueltiao } from "./personajes.js";

/* ---------- cuerpo base de un músico ---------- */
function cuerpo({ piel = "#b07a50", camisa = "#f4f4f4", pantalon = "#2a2a30", zapatos = "#3a2414" }) {
  const g = new THREE.Group();
  const mPiel = mat(piel);
  const mCamisa = mat(camisa);
  const mPant = mat(pantalon);
  const piernas = [-0.13, 0.13].map((x) => {
    const p = articulacion(x, 0.85, 0, caja(0.18, 0.5, 0.2, mPant, 0, -0.25, 0), caja(0.16, 0.38, 0.18, mPant, 0, -0.62, 0), caja(0.2, 0.1, 0.32, mat(zapatos), 0, -0.82, 0.05));
    g.add(p);
    return p;
  });
  const torso = caja(0.52, 0.62, 0.3, mCamisa, 0, 1.15, 0);
  g.add(torso);
  const brazos = [-0.34, 0.34].map((x) => {
    const b = articulacion(x, 1.4, 0, caja(0.14, 0.32, 0.16, mCamisa, 0, -0.14, 0), caja(0.12, 0.3, 0.14, mPiel, 0, -0.44, 0));
    g.add(b);
    return b;
  });
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.64;
  cabeza.add(caja(0.34, 0.36, 0.32, mPiel));
  cabeza.add(caja(0.06, 0.05, 0.02, mat("#1a1010"), -0.08, 0.04, 0.17));
  cabeza.add(caja(0.06, 0.05, 0.02, mat("#1a1010"), 0.08, 0.04, 0.17));
  cabeza.add(caja(0.16, 0.04, 0.02, mat("#7a2e2e"), 0, -0.09, 0.17));      // sonrisa
  g.add(cabeza);
  return { g, piernas, brazos, cabeza, torso };
}

/* ---------- los cinco músicos ---------- */
const FABRICA = {
  juglar() {
    const c = cuerpo({ camisa: "#f7f3ea", pantalon: "#e8e0cc" });
    const s = sombreroVueltiao(1.05);
    s.position.y = 0.2;
    c.cabeza.add(s);
    // pañuelo rojo al cuello
    c.g.add(caja(0.4, 0.1, 0.34, mat("#c8102e"), 0, 1.42, 0.02));
    // acordeón (con fuelle que se abre y se cierra)
    const acordeon = new THREE.Group();
    const lado = mat("#c8102e", { metalness: 0.2 });
    const izq = caja(0.12, 0.42, 0.3, lado, -0.2, 0, 0);
    const der = caja(0.12, 0.42, 0.3, lado, 0.2, 0, 0);
    const fuelle = caja(0.28, 0.38, 0.27, mat("#1a1a1a"), 0, 0, 0);
    der.add(caja(0.02, 0.36, 0.22, mat("#f4f4f4"), 0.07, 0, 0));          // botones
    izq.add(caja(0.02, 0.3, 0.2, mat("#d4af37", { metalness: 0.7 }), -0.07, 0, 0));
    acordeon.add(izq, der, fuelle);
    acordeon.position.set(0, 1.12, 0.32);
    c.g.add(acordeon);
    c.brazos[0].rotation.set(-1.1, 0, 0.3);
    c.brazos[1].rotation.set(-1.1, 0, -0.3);
    return {
      ...c,
      animar(t, fuerte) {
        const f = Math.sin(t * (fuerte ? 9 : 5));
        fuelle.scale.x = 1 + f * 0.5;
        izq.position.x = -0.2 - f * 0.07;
        der.position.x = 0.2 + f * 0.07;
        c.brazos[0].rotation.z = 0.3 + f * 0.15;
        c.brazos[1].rotation.z = -0.3 - f * 0.15;
        c.g.rotation.z = Math.sin(t * 2.5) * 0.04;
        c.cabeza.rotation.z = Math.sin(t * 2.5 + 1) * 0.12;          // canta con sentimiento
        c.piernas[0].rotation.x = Math.max(0, Math.sin(t * 5)) * 0.25;  // lleva el ritmo con el pie
      },
    };
  },

  cumbiambera() {
    const c = cuerpo({ piel: "#9a6a44", camisa: "#f4f4f4", pantalon: "#9a6a44" });
    // pollera (falda ancha de colores)
    const pollera = new THREE.Group();
    ["#e23b4e", "#ffd23f", "#2f80ed"].forEach((col, k) => {
      const anillo = new THREE.Mesh(new THREE.CylinderGeometry(0.25 + k * 0.17, 0.42 + k * 0.17, 0.26, 16, 1, true), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, flatShading: true }));
      anillo.position.y = 0.78 - k * 0.24;
      anillo.castShadow = true;
      pollera.add(anillo);
    });
    c.g.add(pollera);
    // flores en el pelo
    c.cabeza.add(caja(0.38, 0.12, 0.36, mat("#1a1410"), 0, 0.2, -0.02));
    c.cabeza.add(bola(0.08, mat("#e23b4e"), 0.16, 0.2, 0.08), bola(0.07, mat("#ffd23f"), 0.2, 0.12, 0.02));
    // manojo de velas encendidas en la mano
    const velas = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      velas.add(cil(0.025, 0.025, 0.28, mat("#f8f2e0"), (k - 1) * 0.05, 0.14, 0, 6));
      velas.add(bola(0.035, new THREE.MeshBasicMaterial({ color: 0xffb020 }), (k - 1) * 0.05, 0.32, 0, 6));
    }
    velas.position.set(0, -0.6, 0.05);
    c.brazos[1].add(velas);
    c.brazos[1].rotation.set(Math.PI * 0.95, 0, -0.2);
    return {
      ...c,
      animar(t, fuerte) {
        const v = fuerte ? 2.2 : 1;
        c.g.rotation.y += 0.012 * v;                                  // va girando
        pollera.rotation.y = Math.sin(t * 3 * v) * 0.4;
        c.brazos[0].rotation.set(-0.6 + Math.sin(t * 3 * v) * 0.4, 0, 0.6);   // abre la pollera
        c.piernas[0].position.z = Math.sin(t * 6 * v) * 0.08;          // pasitos cortos
        c.piernas[1].position.z = -Math.sin(t * 6 * v) * 0.08;
        c.g.position.y = Math.abs(Math.sin(t * 6 * v)) * 0.03;
      },
      giraSolo: true,
    };
  },

  picotero() {
    const c = cuerpo({ piel: "#5a3a24", camisa: "#30e0ff", pantalon: "#f4f4f4", zapatos: "#f4f4f4" });
    c.cabeza.add(caja(0.36, 0.1, 0.36, mat("#ff3b8a"), 0, 0.2, 0));                  // gorra
    c.cabeza.add(caja(0.36, 0.03, 0.22, mat("#ff3b8a"), 0, 0.16, 0.24));
    c.cabeza.add(caja(0.3, 0.07, 0.03, mat("#111", { metalness: 0.8, roughness: 0.1 }), 0, 0.04, 0.17));  // gafas
    // el PICÓ: bafle gigante pintado de colores con luces
    const pico = new THREE.Group();
    const cajon = caja(1.6, 2.2, 1.0, mat("#1a1a1a"), 0, 1.1, 0);
    pico.add(cajon);
    const frente = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), new THREE.MeshBasicMaterial({ map: texturaPico() }));
    frente.position.set(0, 1.1, 0.51);
    pico.add(frente);
    const conos = [];
    for (const [x, y, r] of [[-0.4, 1.38, 0.27], [0.4, 1.38, 0.27], [0, 0.62, 0.42]]) {
      const cono = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.4, 0.15, 18), mat("#2a2a2a"));
      cono.rotation.x = Math.PI / 2;
      cono.position.set(x, y, 0.55);
      pico.add(cono);
      conos.push(cono);
    }
    const luces = [];
    for (let k = 0; k < 6; k++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff3b8a, 0x30e0ff, 0xffd23f][k % 3] }));
      l.position.set(-0.65 + k * 0.26, 2.28, 0.4);
      pico.add(l);
      luces.push(l);
    }
    pico.position.set(1.3, 0, -0.3);
    pico.rotation.y = -0.3;
    c.g.add(pico);
    return {
      ...c,
      animar(t, fuerte) {
        const b = Math.abs(Math.sin(t * Math.PI * (104 / 60)));
        for (const cono of conos) cono.scale.set(1 + b * 0.12, 1, 1 + b * 0.12);       // el bajo hace vibrar los conos
        luces.forEach((l, k) => (l.visible = Math.floor(t * 6 + k) % 2 === 0));
        c.g.position.y = b * (fuerte ? 0.12 : 0.05);                                      // baila champeta
        c.torso.rotation.y = Math.sin(t * 5) * 0.3;
        c.brazos[0].rotation.x = Math.sin(t * 5) * 0.8;
        c.brazos[1].rotation.x = -Math.sin(t * 5) * 0.8;
        c.piernas[0].rotation.x = Math.sin(t * 5) * 0.3;
        c.piernas[1].rotation.x = -Math.sin(t * 5) * 0.3;
      },
    };
  },

  llanero() {
    const c = cuerpo({ piel: "#c08a5c", camisa: "#e8d8b0", pantalon: "#3a2a1a" });
    // sombrero llanero (ala ancha, copa baja)
    const ala = cil(0.48, 0.5, 0.04, mat("#d8c088"), 0, 0.2, 0, 20);
    const copa = cil(0.18, 0.2, 0.18, mat("#d8c088"), 0, 0.3, 0, 14);
    const cinta = cil(0.205, 0.205, 0.05, mat("#3a2414"), 0, 0.24, 0, 14);
    c.cabeza.add(ala, copa, cinta);
    c.cabeza.add(caja(0.22, 0.05, 0.03, mat("#2a1a10"), 0, -0.04, 0.17));            // bigote
    // cuatro (guitarrita de 4 cuerdas)
    const cuatro = new THREE.Group();
    const madera = mat("#b0702a");
    cuatro.add(caja(0.34, 0.42, 0.1, madera, 0, 0, 0));
    cuatro.add(caja(0.07, 0.5, 0.05, mat("#3a2414"), 0, 0.45, 0));
    cuatro.add(new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), mat("#1a1010")).translateZ(0.051));
    cuatro.position.set(0.05, 1.12, 0.26);
    cuatro.rotation.z = -0.9;
    c.g.add(cuatro);
    c.brazos[0].rotation.set(-0.9, 0, 0.7);
    c.brazos[1].rotation.set(-0.7, 0, -0.2);
    // alpargatas
    return {
      ...c,
      animar(t, fuerte) {
        c.brazos[1].rotation.x = -0.7 + Math.sin(t * (fuerte ? 22 : 14)) * 0.18;       // rasguea
        // zapateo del joropo
        c.piernas[0].rotation.x = Math.max(0, Math.sin(t * 9)) * (fuerte ? 0.6 : 0.3);
        c.piernas[1].rotation.x = Math.max(0, -Math.sin(t * 9)) * (fuerte ? 0.6 : 0.3);
        c.g.rotation.z = Math.sin(t * 4.5) * 0.03;
      },
    };
  },

  salsero() {
    const c = cuerpo({ piel: "#7a4e30", camisa: "#ff7a1a", pantalon: "#f4f4f4", zapatos: "#f4f4f4" });
    // camisa de flores: puntos de colores
    for (let k = 0; k < 10; k++) c.torso.add(bola(0.04, mat(["#ffd23f", "#2fbf6b", "#ff3b8a"][k % 3]), (Math.random() - 0.5) * 0.44, (Math.random() - 0.5) * 0.5, 0.15, 6));
    c.cabeza.add(caja(0.36, 0.08, 0.34, mat("#1a1410"), 0, 0.2, 0));
    c.cabeza.add(cil(0.2, 0.22, 0.12, mat("#f2f2f2"), 0, 0.27, 0, 14), cil(0.32, 0.32, 0.02, mat("#f2f2f2"), 0, 0.21, 0, 16), cil(0.205, 0.205, 0.04, mat("#111"), 0, 0.23, 0, 14));   // sombrero blanco
    return {
      ...c,
      animar(t, fuerte) {
        // paso básico de salsa caleña: rapidito
        const v = fuerte ? 1.6 : 1;
        const p = Math.sin(t * 7 * v);
        c.piernas[0].position.z = p * 0.12;
        c.piernas[1].position.z = -p * 0.12;
        c.piernas[0].rotation.x = p * 0.35;
        c.piernas[1].rotation.x = -p * 0.35;
        c.torso.rotation.y = p * 0.15;
        c.brazos[0].rotation.set(-1.2 + p * 0.3, 0, 0.4);
        c.brazos[1].rotation.set(-0.3 - p * 0.3, 0, -0.4);
        c.g.rotation.y += fuerte ? 0.05 : 0;                                            // vueltas cuando "toca una"
      },
    };
  },
};

let texPico = null;
function texturaPico() {
  if (texPico) return texPico;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 256, 360);
  grad.addColorStop(0, "#ff3b8a");
  grad.addColorStop(0.5, "#ffd23f");
  grad.addColorStop(1, "#30e0ff");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 360);
  g.fillStyle = "#111";
  g.font = "900 40px Impact, 'Arial Black', sans-serif";
  g.textAlign = "center";
  g.fillText("EL REY", 128, 38);
  g.font = "900 24px Impact, 'Arial Black', sans-serif";
  g.fillText("DE LA CHAMPETA", 128, 62);
  texPico = new THREE.CanvasTexture(c);
  texPico.colorSpace = THREE.SRGBColorSpace;
  return texPico;
}

export const MUSICOS = {
  juglar: { nombre: "El Juglar Vallenato", musica: "vallenato" },
  cumbiambera: { nombre: "La Cumbiambera", musica: "cumbia" },
  picotero: { nombre: "El Picotero", musica: "champeta" },
  llanero: { nombre: "El Llanero", musica: "joropo" },
  salsero: { nombre: "El Salsero Caleño", musica: "salsa" },
};

const RADIO_TOCA = 3.6;        // qué tan cerca hay que estar para pedirle una canción
const RADIO_BAILE = 32;        // los perseguidores a esta distancia se ponen a bailar
const ESPERA = 35;             // segundos antes de que pueda volver a tocar

/**
 * Pone músicos en la plaza, los parques, la iglesia y algunas esquinas.
 */
export function crearMusicos({ scene, mundo, audio, hud }) {
  const lista = [];
  const tipos = Object.keys(MUSICOS).sort(() => Math.random() - 0.5);
  const sitios = mundo.lugares.filter((l) => l.tipo !== "torre").map((l) => ({ x: l.x + 5, z: l.z + 7 }));
  while (sitios.length < tipos.length) {
    const p = mundo.puntoLibre();
    sitios.push({ x: p.x, z: p.z });
  }
  tipos.forEach((tipo, k) => {
    const m = FABRICA[tipo]();
    const s = sitios[k];
    // contenedor (la animación mueve al personaje por dentro)
    const base = new THREE.Group();
    base.add(m.g);
    base.position.set(s.x, 0.2, s.z);
    base.rotation.y = Math.random() * Math.PI * 2;
    base.scale.setScalar(1.05);
    mundo.solidos.push({ minX: s.x - 0.45, maxX: s.x + 0.45, minZ: s.z - 0.45, maxZ: s.z + 0.45, alto: 2 });
    // aro de luz morada en el piso: "aquí hay un músico"
    const aro = new THREE.Mesh(new THREE.RingGeometry(RADIO_TOCA - 0.25, RADIO_TOCA, 40), new THREE.MeshBasicMaterial({ color: 0xb06aff, transparent: true, opacity: 0.35, depthWrite: false }));
    aro.rotation.x = -Math.PI / 2;
    aro.position.set(s.x, 0.25, s.z);
    scene.add(base, aro);
    lista.push({
      tipo, ...MUSICOS[tipo], m, aro, base,
      pos: new THREE.Vector3(s.x, 0, s.z),
      sonido: audio.bucle(MUSICOS[tipo].musica),
      espera: 0, fuerte: 0, avisado: new Set(),
    });
  });

  return {
    lista,
    /**
     * @returns cuántos perseguidores se pusieron a bailar (si alguien pidió canción)
     */
    actualizar(dt, t, js, perseguidores) {
      let musicaCerca = 0;
      for (const mu of lista) {
        mu.espera = Math.max(0, mu.espera - dt);
        mu.fuerte = Math.max(0, mu.fuerte - dt);
        mu.m.animar(t, mu.fuerte > 0);
        mu.aro.material.opacity = mu.espera > 0 ? 0.08 : 0.25 + Math.sin(t * 4) * 0.12;
        // volumen según el jugador más cercano
        let dmin = 1e9;
        for (const j of js) {
          if (j.fuera || j.salvo) continue;
          const d = Math.hypot(j.fp.pos.x - mu.pos.x, j.fp.pos.z - mu.pos.z);
          dmin = Math.min(dmin, d);
          // ¿está al lado? → aviso y puede pedir canción con X
          if (d < RADIO_TOCA) {
            if (!mu.avisado.has(j.i)) {
              mu.avisado.add(j.i);
              hud.flotante(j.i, mu.espera > 0 ? `🎶 ${mu.nombre} está descansando (${Math.ceil(mu.espera)} s)` : `🎶 ${mu.nombre} · oprime X: ¡que toque una!`);
            }
            if (j.d.control.oprimio("x") && mu.espera <= 0) {
              mu.espera = ESPERA;
              mu.fuerte = 7;
              j.pidioCancion = true;             // para que ese X no gaste el ají
              let n = 0;
              for (const p of perseguidores.lista) {
                if (p.pos.distanceTo(mu.pos) < RADIO_BAILE || p.pos.distanceTo(j.fp.pos) < RADIO_BAILE) {
                  p.aturdido = 7;
                  p.baila = true;
                  p.estado = "busca";
                  p.embestida = 0;
                  n++;
                }
              }
              j.puntos += 50 + n * 50;
              audio.efecto("nivel", 0.6);
              hud.aviso(j.i, "🎶 ¡QUE SUENE!", n ? `${n} ${n === 1 ? "perseguidor se puso" : "perseguidores se pusieron"} a bailar` : `${mu.nombre} toca una para ti`, 2600);
            }
          } else if (d > RADIO_TOCA + 2) mu.avisado.delete(j.i);
        }
        const v = dmin < 1e8 ? Math.max(0, 1 - dmin / 30) : 0;
        mu.sonido.volumen(Math.pow(v, 1.4) * (mu.fuerte > 0 ? 1.1 : 0.85));
        musicaCerca = Math.max(musicaCerca, v);
      }
      // la música de fondo baja cuando estás junto a un músico
      audio.atenuarMusica(1 - Math.min(0.8, musicaCerca * 1.1));
    },
    destruir() {
      for (const mu of lista) {
        scene.remove(mu.base, mu.aro);
        mu.sonido.parar();
      }
      audio.atenuarMusica(1);
    },
  };
}
