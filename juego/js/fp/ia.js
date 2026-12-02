/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — fp/ia.js
   Inteligencia de los perseguidores:
     PATRULLA → camina por el barrio buscando
     PERSIGUE → te vio (o te oyó correr) y va directo por ti con A*
     BUSCA    → te perdió: va a donde te vio por última vez y mira
   Cada uno tiene su maña: el toro embiste, la Llorona atraviesa paredes,
   el Sombrerón se teletransporta, la Patasola salta, el perro te huele…
   ===================================================================== */
import * as THREE from "three";
import {
  crearAgenteTransito, crearPerro, crearCobradorMoto, crearToro,
  crearLlorona, crearPatasola, crearMohan, crearSombreron, crearPolicia,
} from "../mundo/personajes.js";
import { compactar } from "../mundo/humanoide.js";
import { chocaCon } from "../mundo/bogota.js";
import { liberar } from "../mundo/liberar.js";

export const TIPOS = {
  policia:   { crear: crearPolicia,        nombre: "el Policía",            patrulla: 2.4, persigue: 5.6, vista: 30, oido: 1.1, sonido: "pito", escala: 1.05, vida: 100 },
  agente:    { crear: crearAgenteTransito, nombre: "el Agente de Tránsito", patrulla: 2.2, persigue: 5.4, vista: 30, oido: 1.0, sonido: "pito", escala: 1.15, vida: 80 },
  perro:     { crear: crearPerro,          nombre: "el Perro Callejero",    patrulla: 3.0, persigue: 6.3, vista: 18, oido: 1.6, sonido: "ladrido", escala: 1.6, vida: 60 },
  moto:      { crear: crearCobradorMoto,   nombre: "el Cobrador en Moto",   patrulla: 3.5, persigue: 6.8, vista: 32, oido: 1.0, sonido: "moto", escala: 1.1, vida: 130 },
  toro:      { crear: crearToro,           nombre: "el Toro",               patrulla: 2.0, persigue: 5.2, vista: 26, oido: 0.8, sonido: "bramido", escala: 1.25, vida: 260, embiste: true },
  llorona:   { crear: crearLlorona,        nombre: "La Llorona",            patrulla: 1.8, persigue: 4.4, vista: 40, oido: 1.4, sonido: "lamento", escala: 1.2, vida: 180, fantasma: true },
  patasola:  { crear: crearPatasola,       nombre: "La Patasola",           patrulla: 2.4, persigue: 6.0, vista: 26, oido: 1.2, sonido: "grunido", escala: 1.2, vida: 160 },
  mohan:     { crear: crearMohan,          nombre: "El Mohán",              patrulla: 2.0, persigue: 5.3, vista: 28, oido: 1.1, sonido: "bramido", escala: 1.3, vida: 240 },
  sombreron: { crear: crearSombreron,      nombre: "El Sombrerón",          patrulla: 1.8, persigue: 4.8, vista: 34, oido: 1.0, sonido: "lamento", escala: 1.3, vida: 300, teletransporta: true },
};

/* ---------------------------------------------------------------------
   A* sobre la grilla del barrio
   --------------------------------------------------------------------- */
function crearBuscador(grilla) {
  const { tam, celda, caminable, origen } = grilla;
  const g = new Float32Array(tam * tam);
  const f = new Float32Array(tam * tam);
  const padre = new Int32Array(tam * tam);
  const marca = new Uint32Array(tam * tam);
  const cerrado = new Uint32Array(tam * tam);
  let turno = 0;

  const aCelda = (x, z) => [
    Math.max(0, Math.min(tam - 1, Math.floor((x - origen) / celda))),
    Math.max(0, Math.min(tam - 1, Math.floor((z - origen) / celda))),
  ];
  const aMundo = (i) => new THREE.Vector3(origen + ((i % tam) + 0.5) * celda, 0, origen + (Math.floor(i / tam) + 0.5) * celda);
  const libre = (cx, cz) => cx >= 0 && cz >= 0 && cx < tam && cz < tam && caminable[cz * tam + cx] === 1;

  /** la celda caminable más cercana (por si el objetivo cae encima de algo) */
  function cercana(cx, cz) {
    if (libre(cx, cz)) return cz * tam + cx;
    for (let r = 1; r < 6; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (libre(cx + dx, cz + dz)) return (cz + dz) * tam + cx + dx;
      }
    }
    return -1;
  }

  /** ¿línea recta despejada? (para ir directo sin dar vueltas y para "ver") */
  function despejado(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const pasos = Math.ceil(d / (celda * 0.5));
    for (let k = 1; k < pasos; k++) {
      const t = k / pasos;
      const [cx, cz] = aCelda(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      if (!libre(cx, cz)) return false;
    }
    return true;
  }

  function ruta(desde, hasta) {
    turno++;
    const [ax, az] = aCelda(desde.x, desde.z);
    const [bx, bz] = aCelda(hasta.x, hasta.z);
    const ini = cercana(ax, az);
    const fin = cercana(bx, bz);
    if (ini < 0 || fin < 0) return [];
    const fx = fin % tam;
    const fz = Math.floor(fin / tam);
    const h = (i) => { const dx = Math.abs((i % tam) - fx); const dz = Math.abs(Math.floor(i / tam) - fz); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz); };
    // montículo binario
    const monton = [ini];
    marca[ini] = turno;
    g[ini] = 0;
    f[ini] = h(ini);
    padre[ini] = -1;
    let iter = 0;
    while (monton.length && iter++ < 30000) {
      // sacar el menor
      const actual = monton[0];
      const ult = monton.pop();
      if (monton.length) {
        monton[0] = ult;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          const r = l + 1;
          let m = k;
          if (l < monton.length && f[monton[l]] < f[monton[m]]) m = l;
          if (r < monton.length && f[monton[r]] < f[monton[m]]) m = r;
          if (m === k) break;
          [monton[k], monton[m]] = [monton[m], monton[k]];
          k = m;
        }
      }
      if (actual === fin) break;
      if (cerrado[actual] === turno) continue;
      cerrado[actual] = turno;
      const cx = actual % tam;
      const cz = Math.floor(actual / tam);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (!libre(nx, nz)) continue;
        if (dx && dz && (!libre(cx + dx, cz) || !libre(cx, cz + dz))) continue;     // no cortar esquinas
        const vec = nz * tam + nx;
        const costo = g[actual] + (dx && dz ? 1.414 : 1);
        if (marca[vec] !== turno || costo < g[vec]) {
          marca[vec] = turno;
          g[vec] = costo;
          f[vec] = costo + h(vec);
          padre[vec] = actual;
          // meter al montón
          monton.push(vec);
          let k = monton.length - 1;
          while (k > 0) {
            const p = (k - 1) >> 1;
            if (f[monton[p]] <= f[monton[k]]) break;
            [monton[k], monton[p]] = [monton[p], monton[k]];
            k = p;
          }
        }
      }
    }
    if (marca[fin] !== turno) return [];
    const camino = [];
    for (let i = fin; i !== -1 && camino.length < tam * 4; i = padre[i]) camino.push(aMundo(i));
    camino.reverse();
    // suavizar: saltarse puntos si hay línea directa (mirando máx. ~50 m adelante:
    // revisar todo el camino contra todo era carísimo en rutas largas)
    const suave = [camino[0]];
    let k = 0;
    while (k < camino.length - 1) {
      let lejos = k + 1;
      for (let m = Math.min(camino.length - 1, k + 25); m > k + 1; m--) if (despejado(camino[k], camino[m])) { lejos = m; break; }
      suave.push(camino[lejos]);
      k = lejos;
    }
    return suave;
  }

  return { ruta, despejado };
}

/* ---------------------------------------------------------------------
   Los perseguidores
   --------------------------------------------------------------------- */
export function crearPerseguidores({ scene, mundo, tipos, dificultad, audio, noche, alDetectar, alDerrotar, factorVel = 1, factorVida = 1 }) {
  const buscador = crearBuscador(mundo.grilla);
  const lista = [];

  function crearUno(tipo, pos) {
    const cfg = TIPOS[tipo];
    const modelo = cfg.crear();
    compactar(modelo.grupo);
    modelo.grupo.scale.setScalar(cfg.escala);
    // ojos que brillan (de noche dan miedo de verdad)
    const ojos = new THREE.Group();
    for (const x of [-0.07, 0.07]) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: noche ? 0xff2020 : 0xffaa00, fog: false }));
      o.position.set(x, 0, 0);
      ojos.add(o);
    }
    if (modelo.ojos) ojos.position.set(0, modelo.ojos.y, modelo.ojos.z);
    else {
      const caja = new THREE.Box3().setFromObject(modelo.grupo);
      ojos.position.set(0, (caja.max.y - modelo.grupo.position.y) / cfg.escala - 0.22, 0.2);
    }
    ojos.visible = (noche || cfg.fantasma) && !modelo.sinOjos;
    modelo.grupo.add(ojos);
    scene.add(modelo.grupo);

    // barra de vida (sprites: siempre miran a la cámara de cada jugador)
    const barra = new THREE.Group();
    const fondoBarra = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x111111, depthTest: false, transparent: true, opacity: 0.8 }));
    fondoBarra.scale.set(0.9, 0.11, 1);
    const rellenoBarra = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x4cff7a, depthTest: false }));
    rellenoBarra.center.set(0, 0.5);
    rellenoBarra.position.x = -0.43;
    rellenoBarra.scale.set(0.86, 0.075, 1);
    rellenoBarra.renderOrder = 2;
    fondoBarra.renderOrder = 1;
    barra.add(fondoBarra, rellenoBarra);
    barra.visible = false;
    const cajaAlto = new THREE.Box3().setFromObject(modelo.grupo);
    barra.userData.alto = cajaAlto.max.y + 0.35;
    scene.add(barra);
    // estrellitas de "noqueado"
    const estrellas = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
      e.position.set(Math.cos(k * Math.PI / 2) * 0.35, 0, Math.sin(k * Math.PI / 2) * 0.35);
      estrellas.add(e);
    }
    estrellas.visible = false;
    scene.add(estrellas);
    const p = {
      tipo, cfg, modelo, ojos, barra, rellenoBarra, estrellas,
      vida: Math.round((cfg.vida || 100) * factorVida),
      vidaMax: Math.round((cfg.vida || 100) * factorVida),
      derrotado: 0,              // > 0: se está cayendo noqueado (segundos)
      verBarra: 0,
      pos: pos ? pos.clone() : mundo.puntoLibre(mundo.salida, 25),
      estado: "patrulla",
      objetivo: null,          // jugador que persigue
      ultimoVisto: null,
      camino: [],
      recalcular: 0,
      buscando: 0,
      aturdido: 0,
      embestida: 0,
      dirEmbestida: new THREE.Vector3(),
      teletransporte: 6 + Math.random() * 6,
      sonido: Math.random() * 3,
      rumbo: 0,
      vel: 0,
      fasePaso: 0,
      golpes: 0,
    };
    lista.push(p);
    return p;
  }
  for (const tipo of tipos) crearUno(tipo);

  /** ¿el perseguidor ve al jugador? */
  function ve(p, j) {
    const dx = j.pos.x - p.pos.x;
    const dz = j.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    let alcance = p.cfg.vista * (noche ? 0.6 : 1) * (0.8 + dificultad * 0.2);
    if (j.linternaOn) alcance *= 1.5;              // la linterna te delata
    if (j.agachado) alcance *= 0.55;
    if (d > alcance) return false;
    if (d > 4 && p.estado === "patrulla") {
      // campo de visión de 130°
      const ang = Math.atan2(dx, dz) - p.rumbo;
      const dif = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(dif) > 1.13) return false;
    }
    return p.cfg.fantasma ? d < alcance * 0.8 : buscador.despejado(p.pos, j.pos);
  }

  function oye(p, j) {
    const d = p.pos.distanceTo(j.pos);
    return d < j.ruido * 17 * p.cfg.oido;
  }

  function mover(p, destino, velocidad, dt) {
    const dx = destino.x - p.pos.x;
    const dz = destino.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return d;
    const paso = Math.min(d, velocidad * dt);
    const nx = p.pos.x + (dx / d) * paso;
    const nz = p.pos.z + (dz / d) * paso;
    if (p.cfg.fantasma || !chocaCon(mundo.solidos, nx, nz, 0.35)) {
      p.pos.x = nx;
      p.pos.z = nz;
    } else if (!chocaCon(mundo.solidos, nx, p.pos.z, 0.35)) p.pos.x = nx;
    else if (!chocaCon(mundo.solidos, p.pos.x, nz, 0.35)) p.pos.z = nz;
    // girar suave hacia donde camina
    const objetivo = Math.atan2(dx, dz);
    const dif = Math.atan2(Math.sin(objetivo - p.rumbo), Math.cos(objetivo - p.rumbo));
    p.rumbo += dif * Math.min(1, dt * 8);
    p.vel = velocidad;
    return d;
  }

  function seguirCamino(p, velocidad, dt) {
    while (p.camino.length && p.pos.distanceTo(p.camino[0]) < 0.6) p.camino.shift();
    if (!p.camino.length) { p.vel = 0; return true; }
    mover(p, p.camino[0], velocidad, dt);
    return false;
  }

  return {
    lista,
    /**
     * Le pega a un perseguidor. Devuelve true si quedó NOQUEADO.
     * @param atacante jugador FP que le pegó (lo va a perseguir)
     */
    danar(p, cantidad, atacante, empujon = null) {
      if (p.derrotado > 0) return false;
      p.vida = Math.max(0, p.vida - cantidad);
      p.verBarra = 4;
      if (empujon && !chocaCon(mundo.solidos, p.pos.x + empujon.x, p.pos.z + empujon.z, 0.35)) p.pos.add(empujon);
      if (p.vida <= 0) {
        p.derrotado = 3.2;
        p.estado = "patrulla";
        p.embestida = 0;
        p.baila = false;
        p.aturdido = 0;
        return true;
      }
      // se enoja y va por el que le pegó
      if (atacante && p.aturdido <= 0) {
        p.estado = "persigue";
        p.objetivo = atacante;
        p.ultimoVisto = atacante.pos.clone();
        p.recalcular = 0;
      }
      return false;
    },
    /** sacar a uno del juego (los refuerzos se van después de un rato) */
    quitar(p) {
      liberar(p.modelo.grupo, p.barra, p.estrellas);
      const k = lista.indexOf(p);
      if (k >= 0) lista.splice(k, 1);
    },
    /** refuerzos (los manda El Doctor) */
    agregar(tipo, pos, objetivo) {
      const p = crearUno(tipo, pos);
      if (objetivo) { p.estado = "persigue"; p.objetivo = objetivo; p.ultimoVisto = objetivo.pos.clone(); }
      return p;
    },
    /**
     * @param jugadores lista de jugadores FP vivos (no atrapados)
     * @returns {Array} capturas [{p, j}]
     */
    actualizar(dt, t, jugadores) {
      const capturas = [];
      const vel = (b) => b * (0.85 + dificultad * 0.15) * factorVel;

      for (const p of [...lista]) {
        p.sonido -= dt;
        // barra de vida: aparece un rato cuando le pegas
        p.verBarra = Math.max(0, p.verBarra - dt);
        p.barra.visible = p.verBarra > 0 && p.derrotado <= 0;
        if (p.barra.visible) {
          p.barra.position.set(p.pos.x, p.modelo.grupo.position.y + p.barra.userData.alto, p.pos.z);
          const r = p.vida / p.vidaMax;
          p.rellenoBarra.scale.x = 0.86 * r;
          p.rellenoBarra.material.color.setHex(r > 0.5 ? 0x4cff7a : r > 0.25 ? 0xffd23f : 0xff3b30);
        }
        // NOQUEADO: se cae, le dan vueltas las estrellitas y desaparece en un "puf"
        if (p.derrotado > 0) {
          p.derrotado -= dt;
          const g = p.modelo.grupo;
          const caer = Math.min(1, (3.2 - p.derrotado) / 0.5);
          const cuatroPatas = p.tipo === "toro" || p.tipo === "perro" || p.tipo === "moto";
          g.rotation.x = cuatroPatas ? 0 : -caer * Math.PI / 2;
          g.rotation.z = cuatroPatas ? caer * Math.PI / 2 : 0;
          g.position.y = 0.15 * caer;
          p.estrellas.visible = p.derrotado > 0.6;
          p.estrellas.position.set(p.pos.x, 0.9 + Math.sin(t * 3) * 0.05, p.pos.z);
          p.estrellas.rotation.y = t * 6;
          if (p.derrotado < 0.6) g.scale.setScalar(p.cfg.escala * Math.max(0.01, p.derrotado / 0.6));
          if (p.derrotado <= 0) {
            this.quitar(p);
            alDerrotar?.(p);
          }
          continue;
        }
        if (p.aturdido > 0) {
          p.aturdido -= dt;
          p.vel = 0;
          if (p.baila) p.rumbo += dt * 4;            // ¡se puso a bailar con la música!
          animar(p, t);
          p.modelo.grupo.rotation.z = p.baila ? Math.sin(t * 9) * 0.18 : Math.sin(t * 20) * 0.08;
          if (p.baila) p.modelo.grupo.position.y += Math.abs(Math.sin(t * 9)) * 0.25;
          continue;
        }
        p.baila = false;
        p.modelo.grupo.rotation.z = 0;

        /* --- percepción: ¿a quién ve u oye? --- */
        let mejor = null;
        let mejorD = Infinity;
        for (const j of jugadores) {
          const d = p.pos.distanceTo(j.pos);
          if ((ve(p, j) || oye(p, j)) && d < mejorD) { mejor = j; mejorD = d; }
        }
        if (mejor) {
          if (p.estado !== "persigue") {
            p.recalcular = 0;
            alDetectar?.(p, mejor);
            if (p.sonido < 0) { emitir(p, jugadores, 1); p.sonido = 4; }
          }
          p.estado = "persigue";
          p.objetivo = mejor;
          p.ultimoVisto = mejor.pos.clone();
        } else if (p.estado === "persigue") {
          p.estado = "busca";
          p.camino = buscador.ruta(p.pos, p.ultimoVisto);
          p.buscando = 5;
        }

        /* --- comportamiento --- */
        if (p.estado === "persigue") {
          const j = p.objetivo;
          const d = p.pos.distanceTo(j.pos);
          // EL TORO EMBISTE: cuando te ve en línea recta, arranca a toda
          if (p.cfg.embiste && p.embestida <= 0 && d < 16 && d > 4 && buscador.despejado(p.pos, j.pos) && Math.random() < dt * 0.9) {
            p.embestida = 1.4;
            p.dirEmbestida.set(j.pos.x - p.pos.x, 0, j.pos.z - p.pos.z).normalize();
            emitir(p, jugadores, 1.2);
          }
          if (p.embestida > 0) {
            p.embestida -= dt;
            const destino = p.pos.clone().addScaledVector(p.dirEmbestida, 3);
            mover(p, destino, 11.5, dt);
            if (chocaCon(mundo.solidos, p.pos.x + p.dirEmbestida.x * 0.6, p.pos.z + p.dirEmbestida.z * 0.6, 0.35)) {
              p.embestida = 0;
              p.aturdido = 1.6;          // se estrelló contra la pared
            }
          } else if (p.cfg.fantasma || buscador.despejado(p.pos, j.pos)) {
            mover(p, j.pos, vel(p.cfg.persigue), dt);
          } else {
            p.recalcular -= dt;
            if (p.recalcular <= 0 || !p.camino.length) {
              p.camino = buscador.ruta(p.pos, j.pos);
              p.recalcular = 0.45;
            }
            seguirCamino(p, vel(p.cfg.persigue), dt);
          }
          if (p.sonido < 0) { emitir(p, jugadores, 0.8); p.sonido = 3 + Math.random() * 3; }
        } else if (p.estado === "busca") {
          if (seguirCamino(p, vel(p.cfg.persigue * 0.7), dt)) {
            p.buscando -= dt;
            p.rumbo += dt * 1.5;             // mira alrededor
            if (p.buscando <= 0) { p.estado = "patrulla"; p.camino = []; }
          }
        } else {
          // PATRULLA: va hacia el jugador más cercano "a ojo" (sabe más o menos dónde andas)
          if (!p.camino.length) {
            const cerca = jugadores.length ? jugadores[(Math.random() * jugadores.length) | 0].pos : null;
            const destino = cerca && Math.random() < 0.35 + dificultad * 0.12
              ? cerca.clone().add(new THREE.Vector3((Math.random() - 0.5) * 30, 0, (Math.random() - 0.5) * 30))
              : mundo.puntoLibre();
            p.camino = buscador.ruta(p.pos, destino);
          }
          seguirCamino(p, vel(p.cfg.patrulla), dt);
          // EL SOMBRERÓN aparece de la nada detrás de ti
          if (p.cfg.teletransporta) {
            p.teletransporte -= dt;
            if (p.teletransporte <= 0 && jugadores.length) {
              p.teletransporte = 14 + Math.random() * 8;
              const j = jugadores[(Math.random() * jugadores.length) | 0];
              const atras = new THREE.Vector3(Math.sin(j.yaw), 0, Math.cos(j.yaw)).multiplyScalar(11);
              const punto = j.pos.clone().add(atras);
              if (!chocaCon(mundo.solidos, punto.x, punto.z, 0.6)) {
                p.pos.copy(punto);
                p.estado = "persigue";
                p.objetivo = j;
                p.ultimoVisto = j.pos.clone();
                emitir(p, jugadores, 1);
              }
            }
          }
        }

        /* --- pasos del perseguidor: los oyes acercarse (más fuerte y más rápido si corre) --- */
        if (!p.modelo.flota && p.vel > 0.5 && jugadores.length) {
          p.pasoT = (p.pasoT || 0) - dt * p.vel * (p.tipo === "toro" ? 0.9 : 1.6);
          if (p.pasoT <= 0) {
            p.pasoT = 1;
            let cerca = jugadores[0];
            for (const j of jugadores) if (j.pos.distanceTo(p.pos) < cerca.pos.distanceTo(p.pos)) cerca = j;
            const d = cerca.pos.distanceTo(p.pos);
            if (d < 22) {
              const ang = Math.atan2(p.pos.x - cerca.pos.x, p.pos.z - cerca.pos.z) - (cerca.yaw + Math.PI);
              const pesado = p.tipo === "toro" ? 0.55 : p.tipo === "perro" ? 1.4 : 0.8;
              audio.efecto3d(`paso${1 + ((Math.random() * 3) | 0)}`, (1 - d / 22) * (p.estado === "persigue" ? 0.75 : 0.35), -Math.sin(ang), pesado);
            }
          }
        }

        /* --- ¿atrapó a alguien? --- */
        for (const j of jugadores) {
          if (Math.hypot(j.pos.x - p.pos.x, j.pos.z - p.pos.z) < 1.15 && j.pos.y < 1.6) {
            capturas.push({ p, j });
            p.estado = "patrulla";
            p.camino = [];
            p.aturdido = 2.5;
          }
        }
        animar(p, t);
      }
      return capturas;
    },

    /** ¿qué tan cerca está el peligro de este jugador? (0..1) para el corazón */
    peligroPara(j) {
      let max = 0;
      for (const p of lista) {
        if (p.derrotado > 0) continue;
        const d = p.pos.distanceTo(j.pos);
        const base = p.estado === "persigue" && p.objetivo === j ? 1 : 0.55;
        max = Math.max(max, base * Math.max(0, 1 - d / 28));
      }
      return max;
    },

    destruir() {
      for (const p of lista) liberar(p.modelo.grupo, p.barra, p.estrellas);
    },
  };

  function animar(p, t) {
    const g = p.modelo.grupo;
    g.userData.yBase = 0;
    g.position.set(p.pos.x, p.modelo.flota ? 0.3 + Math.sin(t * 2) * 0.12 : 0, p.pos.z);
    g.rotation.y = p.rumbo;
    p.modelo.animar(t, p.baila && p.aturdido > 0 ? 0.8 : Math.min(1, p.vel / 4) + (p.embestida > 0 ? 0.5 : 0), p.aturdido > 0 && !p.baila ? "atrapado" : "corre");
    p.ojos.scale.setScalar(p.estado === "persigue" ? 1.6 : 1);
  }

  /** suena el perseguidor, más fuerte y a un lado según dónde esté de cada jugador */
  function emitir(p, jugadores, vol) {
    let cerca = null;
    for (const j of jugadores) if (!cerca || p.pos.distanceTo(j.pos) < p.pos.distanceTo(cerca.pos)) cerca = j;
    for (const j of cerca ? [cerca] : []) {
      const d = p.pos.distanceTo(j.pos);
      const dx = p.pos.x - j.pos.x;
      const dz = p.pos.z - j.pos.z;
      const ang = Math.atan2(dx, dz) - (j.yaw + Math.PI);
      const pan = -Math.sin(ang);
      audio.efecto3d(p.cfg.sonido, vol * Math.max(0, 1 - d / 45), pan, 0.9 + Math.random() * 0.2);
    }
  }
}
