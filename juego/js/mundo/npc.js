/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — npc.js
   La ciudad viva:
   · TRANSEÚNTES que caminan por los andenes, miran el celular, se
     asustan y salen corriendo gritando cuando ven a un perseguidor.
   · VENDEDORES junto a sus carretas, saludando.
   · TRÁFICO: taxis, carros, busetas y chivas que andan por las calles,
     voltean en las esquinas, frenan si te les atraviesas y pitan.
   Los transeúntes se dibujan con "InstancedMesh" (cientos de personas
   en pocas llamadas de dibujo).
   ===================================================================== */
import * as THREE from "three";
import { crearCarro, hornear } from "./bogota.js";
import { crearObstaculo } from "./objetos.js";
import { liberar } from "./liberar.js";

const CAMISAS = ["#e23b4e", "#2f80ed", "#ffd23f", "#2fbf6b", "#f2f2f2", "#3a3a40", "#ff7a1a", "#8a5a9a", "#7a1a1a", "#1d6a6a", "#c8a27a", "#4a4a8a"];
const PANTALONES = ["#2a3a5a", "#1a1a20", "#4a4038", "#3a4a6a", "#6a5a40", "#22304a"];
const PIELES = ["#f0c8a0", "#d9a878", "#c08a5c", "#9a6a44", "#7a4e30", "#5a3a24"];
const PELOS = ["#1a1410", "#2a1a10", "#4a3020", "#6a6a6a", "#c8c8c8", "#100c08"];

/* =====================================================================
   TRANSEÚNTES Y VENDEDORES
   ===================================================================== */
export function crearTranseuntes({ scene, mundo, cantidad = 80, lluvia = false, audio }) {
  const rutas = mundo.rutasAnden;
  const total = cantidad + mundo.vendedores.length;

  // partes del cuerpo (cada una es UN InstancedMesh para todas las personas)
  const matBase = () => new THREE.MeshStandardMaterial({ roughness: 0.75 });
  const parte = (geo) => {
    const m = new THREE.InstancedMesh(geo, matBase(), total);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  // formas redondeadas (cápsulas y esferas) para que se vean como personas
  const piernaGeo = new THREE.CapsuleGeometry(0.075, 0.68, 2, 6).translate(0, -0.42, 0);    // pivote en la cadera
  const brazoGeo = new THREE.CapsuleGeometry(0.052, 0.48, 2, 6).translate(0, -0.29, 0);     // pivote en el hombro
  const torsoGeo = new THREE.CapsuleGeometry(0.17, 0.3, 3, 8).scale(1.22, 1, 0.76);
  const cabezaGeo = new THREE.SphereGeometry(0.115, 10, 8).scale(0.95, 1.12, 1);
  const peloGeo = new THREE.SphereGeometry(0.122, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.98, 1.15, 1.02);
  const P = {
    torso: parte(torsoGeo),
    cabeza: parte(cabezaGeo),
    pelo: parte(peloGeo),
    piernaI: parte(piernaGeo),
    piernaD: parte(piernaGeo),
    brazoI: parte(brazoGeo),
    brazoD: parte(brazoGeo),
    sombrilla: parte(new THREE.ConeGeometry(0.62, 0.28, 8).translate(0, 0, 0)),
    // variedad: faldas, pelo largo, gorras y bolsos
    falda: parte(new THREE.CylinderGeometry(0.17, 0.32, 0.5, 10, 1, true).scale(1, 1, 0.85)),
    peloLargo: parte(new THREE.CapsuleGeometry(0.09, 0.28, 2, 6).scale(1.1, 1, 0.7)),
    gorra: parte(new THREE.SphereGeometry(0.13, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1.05)),
    bolso: parte(new THREE.BoxGeometry(0.22, 0.2, 0.08)),
  };
  P.falda.material.side = THREE.DoubleSide;

  const gente = [];
  const color = new THREE.Color();
  for (let i = 0; i < total; i++) {
    const vendedor = i >= cantidad;
    const g = {
      vendedor,
      ruta: rutas[(Math.random() * rutas.length) | 0],
      s: Math.random() * 100,
      dir: Math.random() < 0.5 ? 1 : -1,
      vel: 1.0 + Math.random() * 0.6,
      estado: vendedor ? "vende" : Math.random() < 0.12 ? "celular" : "camina",
      tiempo: Math.random() * 10,
      fase: Math.random() * 10,
      pos: new THREE.Vector3(),
      rumbo: 0,
      miedo: 0,
      grito: 0,
      empujon: new THREE.Vector3(),
      escala: 0.92 + Math.random() * 0.16,
      sombrilla: lluvia && !vendedor && Math.random() < 0.6,
      mujer: Math.random() < 0.45,
      gorra: Math.random() < 0.2,
      bolso: Math.random() < 0.35,
    };
    g.falda = g.mujer && Math.random() < 0.6;
    if (vendedor) {
      const v = mundo.vendedores[i - cantidad];
      g.pos.set(v.x, 0.18, v.z);
      g.rumbo = Math.random() * Math.PI * 2;
    }
    gente.push(g);
    const pick = (a) => a[(Math.random() * a.length) | 0];
    P.torso.setColorAt(i, color.set(vendedor ? pick(["#f2f2f2", "#ffd23f", "#e23b4e"]) : pick(CAMISAS)));
    const piel = pick(PIELES);
    P.cabeza.setColorAt(i, color.set(piel));
    P.brazoI.setColorAt(i, color.set(piel));
    P.brazoD.setColorAt(i, color.set(piel));
    P.pelo.setColorAt(i, color.set(vendedor && Math.random() < 0.6 ? "#e8e0c8" : pick(PELOS)));     // algunos con gorra blanca
    const pant = pick(PANTALONES);
    P.piernaI.setColorAt(i, color.set(pant));
    P.piernaD.setColorAt(i, color.set(pant));
    P.sombrilla.setColorAt(i, color.set(pick(["#1a1a1a", "#e23b4e", "#2f80ed", "#ffd23f", "#2fbf6b"])));
    P.falda.setColorAt(i, color.set(pick(["#8a2a4a", "#2a3a6a", "#1a1a20", "#c8a27a", "#5a2a6a", "#e23b4e"])));
    P.pelo.getColorAt(i, color);
    P.peloLargo.setColorAt(i, color);            // mismo color de pelo
    P.gorra.setColorAt(i, color.set(pick(["#e23b4e", "#2f80ed", "#1a1a1a", "#ffd23f", "#f2f2f2"])));
    P.bolso.setColorAt(i, color.set(pick(["#3a2414", "#d9367a", "#1a1a1a", "#c8a27a"])));
  }
  for (const m of Object.values(P)) m.instanceColor.needsUpdate = true;
  // solo el cuerpo y las piernas hacen sombra (se ve igual y es más liviano)
  P.torso.castShadow = P.piernaI.castShadow = P.piernaD.castShadow = true;

  /** posición sobre el perímetro del andén de una manzana */
  function enRuta(g) {
    const r = g.ruta;
    const L = r.mitad * 2;
    const per = L * 4;
    g.s = ((g.s % per) + per) % per;
    const lado = Math.floor(g.s / L);
    const u = g.s - lado * L - r.mitad;
    // recorrido en sentido horario: arriba (-z), derecha (+x), abajo (+z), izquierda (-x)
    if (lado === 0) return [r.cx + u, r.cz - r.mitad, g.dir > 0 ? Math.PI / 2 : -Math.PI / 2];
    if (lado === 1) return [r.cx + r.mitad, r.cz + u, g.dir > 0 ? 0 : Math.PI];
    if (lado === 2) return [r.cx - u, r.cz + r.mitad, g.dir > 0 ? -Math.PI / 2 : Math.PI / 2];
    return [r.cx - r.mitad, r.cz - u, g.dir > 0 ? Math.PI : 0];
  }

  const o = new THREE.Object3D();
  const m4 = new THREE.Matrix4();
  const base = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const unidad = new THREE.Vector3(1, 1, 1);
  const eje = new THREE.Vector3(1, 0, 0);
  const ejeZ = new THREE.Vector3(0, 0, 1);
  const qz = new THREE.Quaternion();
  const vp = new THREE.Vector3();

  function poner(mesh, i, x, y, z, rotX = 0, rotZ = 0) {
    q.setFromAxisAngle(eje, rotX);
    if (rotZ) q.multiply(qz.setFromAxisAngle(ejeZ, rotZ));
    tmp.compose(vp.set(x, y, z), q, unidad);
    m4.multiplyMatrices(base, tmp);
    mesh.setMatrixAt(i, m4);
  }

  return {
    gente,
    /**
     * @param jugadores posiciones de los jugadores (fp)
     * @param perseguidores lista de la IA
     */
    actualizar(dt, t, jugadores, perseguidores) {
      let gritosEste = 0;
      for (let i = 0; i < gente.length; i++) {
        const g = gente[i];
        g.tiempo -= dt;

        if (!g.vendedor) {
          // ¿hay un perseguidor cerca? → salen corriendo
          let peligro = null;
          let dmin = 1e9;
          for (const p of perseguidores) {
            const d = Math.hypot(p.pos.x - g.pos.x, p.pos.z - g.pos.z);
            const alcance = p.estado === "persigue" ? 16 : 7;
            if (d < alcance && d < dmin) { dmin = d; peligro = p; }
          }
          if (peligro) {
            if (g.miedo <= 0) {
              // corre en el sentido que lo aleja
              const [x1, z1] = enRuta({ ...g, s: g.s + 1 });
              const [x0, z0] = enRuta({ ...g, s: g.s - 1 });
              g.dir = Math.hypot(x1 - peligro.pos.x, z1 - peligro.pos.z) > Math.hypot(x0 - peligro.pos.x, z0 - peligro.pos.z) ? 1 : -1;
              if (g.grito <= 0 && gritosEste < 1 && jugadores.length) {
                // grita (más fuerte si estás cerca)
                let cerca = jugadores[0];
                for (const j of jugadores) if (j.pos.distanceTo(g.pos) < cerca.pos.distanceTo(g.pos)) cerca = j;
                const d = cerca.pos.distanceTo(g.pos);
                const ang = Math.atan2(g.pos.x - cerca.pos.x, g.pos.z - cerca.pos.z) - (cerca.yaw + Math.PI);
                audio?.efecto3d(`grito${1 + (i % 3)}`, Math.max(0, 1 - d / 35) * 0.7, -Math.sin(ang), 0.9 + Math.random() * 0.25);
                g.grito = 6 + Math.random() * 6;
                gritosEste++;
              }
            }
            g.miedo = 3.5;
            g.estado = "camina";
          }
          g.miedo = Math.max(0, g.miedo - dt);
          g.grito = Math.max(0, g.grito - dt);

          // a veces se paran a mirar el celular
          if (g.tiempo <= 0 && g.miedo <= 0) {
            g.estado = Math.random() < 0.18 ? "celular" : "camina";
            if (Math.random() < 0.1) g.dir *= -1;
            g.tiempo = 4 + Math.random() * 10;
          }
          const vel = g.miedo > 0 ? 4.4 : g.estado === "celular" ? 0 : g.vel;
          g.s += vel * g.dir * dt;
          const [x, z, rumbo] = enRuta(g);
          // los jugadores los empujan al pasar
          for (const j of jugadores) {
            const dx = x + g.empujon.x - j.pos.x;
            const dz = z + g.empujon.z - j.pos.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.75 && d > 0.001) {
              g.empujon.x += (dx / d) * (0.75 - d) * 0.9;
              g.empujon.z += (dz / d) * (0.75 - d) * 0.9;
            }
          }
          g.empujon.multiplyScalar(Math.pow(0.25, dt));
          g.pos.set(x + g.empujon.x, 0.18, z + g.empujon.z);
          const dif = Math.atan2(Math.sin(rumbo - g.rumbo), Math.cos(rumbo - g.rumbo));
          g.rumbo += dif * Math.min(1, dt * 8);
          g.velActual = vel;
        } else {
          g.velActual = 0;
        }

        /* --- dibujar --- */
        const v = g.velActual;
        g.fase += dt * (v > 2 ? 11 : 6.5) * (v > 0.1 ? 1 : 0);
        const paso = v > 0.1 ? Math.sin(g.fase) * (v > 2 ? 0.85 : 0.45) : 0;
        const rebote = v > 0.1 ? Math.abs(Math.sin(g.fase)) * (v > 2 ? 0.07 : 0.03) : 0;
        o.position.copy(g.pos);
        o.rotation.set(0, g.rumbo, 0);
        o.scale.setScalar(g.escala);
        o.updateMatrix();
        base.copy(o.matrix);
        const y = rebote;
        poner(P.piernaI, i, -0.1, 0.92 + y, 0, paso);
        poner(P.piernaD, i, 0.1, 0.92 + y, 0, -paso);
        poner(P.torso, i, 0, 1.22 + y, 0, v > 2 ? 0.2 : 0);
        poner(P.cabeza, i, 0, 1.68 + y, v > 2 ? 0.08 : g.estado === "celular" ? 0.04 : 0, g.estado === "celular" ? 0.45 : 0);
        poner(P.pelo, i, 0, 1.69 + y, v > 2 ? 0.07 : g.estado === "celular" ? 0.03 : 0, g.estado === "celular" ? 0.45 : 0);
        if (g.miedo > 0) {
          // brazos arriba del susto
          poner(P.brazoI, i, -0.25, 1.47 + y, 0, Math.PI + Math.sin(t * 20 + i) * 0.3, 0.3);
          poner(P.brazoD, i, 0.25, 1.47 + y, 0, Math.PI + Math.cos(t * 20 + i) * 0.3, -0.3);
        } else if (g.vendedor) {
          poner(P.brazoI, i, -0.25, 1.47, 0, 0, 0.1);
          poner(P.brazoD, i, 0.25, 1.47, 0, Math.PI * 0.85, -0.4 + Math.sin(t * 3 + i) * 0.4);   // saluda: "¡a la orden!"
        } else if (g.estado === "celular") {
          poner(P.brazoI, i, -0.22, 1.47, 0.05, -1.2, -0.3);
          poner(P.brazoD, i, 0.22, 1.47, 0.05, -1.2, 0.3);
        } else {
          poner(P.brazoI, i, -0.25, 1.47 + y, 0, -paso * 0.8);
          poner(P.brazoD, i, 0.25, 1.47 + y, 0, paso * 0.8);
        }
        const ocultar = (mesh) => { m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); };
        if (g.sombrilla && g.miedo <= 0) poner(P.sombrilla, i, 0.2, 2.15, 0.05);
        else ocultar(P.sombrilla);
        if (g.falda) poner(P.falda, i, 0, 0.95 + y, 0); else ocultar(P.falda);
        if (g.mujer) poner(P.peloLargo, i, 0, 1.55 + y, -0.07, 0.1); else ocultar(P.peloLargo);
        if (g.gorra && !g.mujer && !g.vendedor) poner(P.gorra, i, 0, 1.74 + y, 0.01); else ocultar(P.gorra);
        if (g.bolso) poner(P.bolso, i, g.mujer ? 0.24 : -0.24, 1.02 + y, 0); else ocultar(P.bolso);
      }
      for (const m of Object.values(P)) m.instanceMatrix.needsUpdate = true;
    },
    destruir() {
      for (const m of Object.values(P)) {
        scene.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}

/* =====================================================================
   TRÁFICO
   ===================================================================== */
const CARRIL = 1.6;          // distancia del centro de la calle al carril (se maneja por la derecha)
const GIRO = 6;              // dónde empieza a voltear antes de la esquina

export function crearTrafico({ scene, mundo, cantidad = 14, noche = false, audio }) {
  const { n, centro } = mundo.calles;
  const vehiculos = [];
  const colores = ["#c8102e", "#f2f2f2", "#2a2a30", "#2f80ed", "#8a8f99", "#1d6a3a"];
  // luz falsa de las farolas en el piso (de noche)
  let texLuz = null;
  if (noche) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,240,200,.7)");
    gr.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    texLuz = new THREE.CanvasTexture(c);
  }

  for (let k = 0; k < cantidad; k++) {
    const r = Math.random();
    let grupo;
    let largo = 4.2;
    let ancho = 1.8;
    let rumbera = false;
    if (k < 2) { const o = crearObstaculo("chiva"); grupo = o.grupo; largo = 6.8; ancho = 2.1; rumbera = true; }   // ¡chivas rumberas con música!
    else if (r < 0.14) { const o = crearObstaculo("buseta"); grupo = o.grupo; largo = 5.3; ancho = 2; }
    else {
      const taxi = r < 0.55;
      grupo = crearCarro(taxi ? "#ffd23f" : colores[(Math.random() * colores.length) | 0], taxi);
    }
    grupo.traverse((o) => { o.castShadow = true; });
    grupo = hornear(grupo);                 // todas sus piezas en pocas mallas (más rápido)
    if (texLuz) {
      const luz = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texLuz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      luz.position.set(0, 0.04, largo / 2 + 3.2);
      grupo.add(luz);
    }
    scene.add(grupo);
    // arranca en una esquina al azar, hacia una dirección válida
    const i = (Math.random() * (n + 1)) | 0;
    const j = (Math.random() * (n + 1)) | 0;
    const v = {
      grupo, largo, ancho,
      nodo: [i, j],
      dir: [0, 0],
      tramo: null,
      t: 0,
      vel: 0,
      crucero: 6 + Math.random() * 3,
      pito: 0,
      motor: Math.random() * 3,
      quieto: 0,
      caja: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, alto: 2.2 },
      musica: rumbera ? audio?.bucle(k === 0 ? "cumbia" : "champeta") : null,
    };
    if (rumbera) v.crucero = 4.5;          // la chiva va despacio, de rumba
    elegirDireccion(v, null);
    planear(v);
    vehiculos.push(v);
    mundo.dinamicos.push(v.caja);
  }

  function direccionesValidas([i, j]) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => i + a >= 0 && i + a <= n && j + b >= 0 && j + b <= n);
  }
  function elegirDireccion(v, anterior) {
    let ops = direccionesValidas(v.nodo);
    if (anterior) {
      const sinReversa = ops.filter(([a, b]) => !(a === -anterior[0] && b === -anterior[1]));
      if (sinReversa.length) ops = sinReversa;
      // seguir derecho es más común
      if (ops.some(([a, b]) => a === anterior[0] && b === anterior[1]) && Math.random() < 0.55) ops = [anterior];
    }
    v.dir = ops[(Math.random() * ops.length) | 0];
  }
  function lado([a, b]) { return [-b, a]; }      // vector a la derecha del sentido de marcha
  function ptoNodo([i, j]) { return new THREE.Vector3(centro(i), 0, centro(j)); }

  /** arma el tramo recto hasta la siguiente esquina + la curva para voltear */
  function planear(v) {
    const A = ptoNodo(v.nodo);
    const sig = [v.nodo[0] + v.dir[0], v.nodo[1] + v.dir[1]];
    const B = ptoNodo(sig);
    const d = new THREE.Vector3(v.dir[0], 0, v.dir[1]);
    const [rx, rz] = lado(v.dir);
    const off = new THREE.Vector3(rx, 0, rz).multiplyScalar(CARRIL);
    v.tramo = {
      ini: A.clone().addScaledVector(d, GIRO).add(off),
      fin: B.clone().addScaledVector(d, -GIRO).add(off),
      d, sig,
    };
    v.t = 0;
    v.curva = null;
  }
  function planearCurva(v) {
    const anterior = v.dir;
    v.nodo = v.tramo.sig;
    elegirDireccion(v, anterior);
    const C = ptoNodo(v.nodo);
    const d1 = new THREE.Vector3(anterior[0], 0, anterior[1]);
    const d2 = new THREE.Vector3(v.dir[0], 0, v.dir[1]);
    const [r1x, r1z] = lado(anterior);
    const [r2x, r2z] = lado(v.dir);
    const o1 = new THREE.Vector3(r1x, 0, r1z).multiplyScalar(CARRIL);
    const o2 = new THREE.Vector3(r2x, 0, r2z).multiplyScalar(CARRIL);
    const p0 = C.clone().addScaledVector(d1, -GIRO).add(o1);
    const p2 = C.clone().addScaledVector(d2, GIRO).add(o2);
    const recta = anterior[0] === v.dir[0] && anterior[1] === v.dir[1];
    const p1 = recta ? p0.clone().lerp(p2, 0.5) : C.clone().add(o1).add(o2);
    if (anterior[0] === -v.dir[0] && anterior[1] === -v.dir[1]) p1.copy(C).addScaledVector(d1, GIRO * 0.6);   // vuelta en U (en los bordes)
    v.curva = { p0, p1, p2, largo: p0.distanceTo(p1) + p1.distanceTo(p2) };
    v.t = 0;
  }

  const tmp = new THREE.Vector3();
  const delante = new THREE.Vector3();

  return {
    vehiculos,
    /**
     * @param jugadores lista de jugadores FP
     * @param otros posiciones de otros obstáculos que hacen frenar (perseguidores, transeúntes asustados)
     * @returns golpes: [{ jugador, fuerza }]
     */
    actualizar(dt, t, jugadores, otros) {
      const golpes = [];
      for (const v of vehiculos) {
        // ¿hay alguien adelante? → frena
        const dir = new THREE.Vector3(Math.sin(v.grupo.rotation.y), 0, Math.cos(v.grupo.rotation.y));
        let obstaculo = false;
        let porJugador = null;
        const revisar = (p, esJugador) => {
          tmp.set(p.x - v.grupo.position.x, 0, p.z - v.grupo.position.z);
          const adelante = tmp.dot(dir);
          const lateral = Math.abs(tmp.x * dir.z - tmp.z * dir.x);
          if (adelante > 0 && adelante < v.largo / 2 + 6 && lateral < v.ancho / 2 + 0.7) {
            obstaculo = true;
            if (esJugador) porJugador = esJugador;
          }
        };
        for (const j of jugadores) revisar(j.pos, j);
        for (const p of otros) revisar(p, null);
        for (const o of vehiculos) {
          if (o === v) continue;
          tmp.set(o.grupo.position.x - v.grupo.position.x, 0, o.grupo.position.z - v.grupo.position.z);
          const adelante = tmp.dot(dir);
          const lateral = Math.abs(tmp.x * dir.z - tmp.z * dir.x);
          if (adelante > 0 && adelante < (v.largo + o.largo) / 2 + 2.5 && lateral < 1.4) obstaculo = true;
        }
        const objetivo = obstaculo ? 0 : v.crucero;
        v.vel += (objetivo - v.vel) * Math.min(1, dt * (obstaculo ? 5 : 1.2));
        v.quieto = v.vel < 0.5 ? v.quieto + dt : 0;
        v.pito -= dt;
        if (porJugador && v.pito <= 0 && v.quieto > 0.6) {
          // ¡PIIIII! (y sigue esperando)
          const d = porJugador.pos.distanceTo(v.grupo.position);
          audio?.efecto3d("bocina", Math.max(0, 1 - d / 30) * 0.8, 0, 0.95 + Math.random() * 0.1);
          v.pito = 2.5 + Math.random() * 2;
        }
        // tráfico atascado mucho rato con otro carro: se "salta" el bloqueo (evita trancones eternos)
        if (v.quieto > 8 && !porJugador) { v.vel = v.crucero; v.quieto = 0; }

        // avanzar por el tramo o por la curva
        let paso = v.vel * dt;
        let guardas = 0;
        while (paso > 0 && guardas++ < 4) {
          if (v.curva) {
            const c = v.curva;
            const dt2 = paso / c.largo;
            v.t = Math.min(1, v.t + dt2);
            paso = 0;
            const a = c.p0.clone().lerp(c.p1, v.t);
            const b = c.p1.clone().lerp(c.p2, v.t);
            const p = a.clone().lerp(b, v.t);
            const tang = b.sub(a);
            v.grupo.position.set(p.x, 0, p.z);
            if (tang.lengthSq() > 1e-6) v.grupo.rotation.y = Math.atan2(tang.x, tang.z);
            if (v.t >= 1) planear(v);
          } else {
            const tr = v.tramo;
            const largo = tr.ini.distanceTo(tr.fin);
            const resta = (1 - v.t) * largo;
            if (paso >= resta) { paso -= resta; planearCurva(v); continue; }
            v.t += paso / Math.max(0.01, largo);
            paso = 0;
            const p = tr.ini.clone().lerp(tr.fin, v.t);
            v.grupo.position.set(p.x, 0, p.z);
            v.grupo.rotation.y = Math.atan2(tr.d.x, tr.d.z);
          }
        }

        // caja de colisión (para que no lo atravieses)
        const ry = v.grupo.rotation.y;
        const hx = Math.abs(Math.sin(ry)) * v.largo / 2 + Math.abs(Math.cos(ry)) * v.ancho / 2;
        const hz = Math.abs(Math.cos(ry)) * v.largo / 2 + Math.abs(Math.sin(ry)) * v.ancho / 2;
        const px = v.grupo.position.x;
        const pz = v.grupo.position.z;
        Object.assign(v.caja, { minX: px - hx, maxX: px + hx, minZ: pz - hz, maxZ: pz + hz });

        // si te alcanza a rozar en movimiento: empujón (no te mata, pero duele)
        for (const j of jugadores) {
          if (v.vel > 2.5 && j.pos.x > v.caja.minX - 0.35 && j.pos.x < v.caja.maxX + 0.35 && j.pos.z > v.caja.minZ - 0.35 && j.pos.z < v.caja.maxZ + 0.35 && j.pos.y < 1.2) {
            golpes.push({ jugador: j, dir: dir.clone(), fuerza: v.vel });
            v.vel = 0;
            audio?.efecto("frenazo", 0.7);
          }
        }
        // la chiva rumbera suena más duro cuando pasa cerca
        if (v.musica && jugadores.length) {
          let d = 1e9;
          for (const j of jugadores) d = Math.min(d, j.pos.distanceTo(v.grupo.position));
          v.musica.volumen(Math.pow(Math.max(0, 1 - d / 35), 1.5) * 0.8);
        }
        // ruido del motor cuando pasa cerca
        v.motor -= dt;
        if (v.motor <= 0 && v.vel > 3 && jugadores.length) {
          let d = 1e9;
          let cerca = null;
          for (const j of jugadores) { const dd = j.pos.distanceTo(v.grupo.position); if (dd < d) { d = dd; cerca = j; } }
          if (d < 14) {
            delante.set(v.grupo.position.x - cerca.pos.x, 0, v.grupo.position.z - cerca.pos.z);
            const ang = Math.atan2(delante.x, delante.z) - (cerca.yaw + Math.PI);
            audio?.efecto3d("motor", (1 - d / 14) * 0.55, -Math.sin(ang), 0.85 + Math.random() * 0.3);
            v.motor = 2.2;
          }
        }
      }
      return golpes;
    },
    destruir() {
      for (const v of vehiculos) { liberar(v.grupo); v.musica?.parar(); }
      mundo.dinamicos.length = 0;
    },
  };
}
