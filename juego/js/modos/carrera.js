/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — modos/carrera.js
   MODO CARRERA EN PRIMERA PERSONA: 3 carriles por 5 ciudades de Colombia
   y algo te persigue POR DETRÁS (oprime Y para mirar… si te atreves).
   A salta (bajos), B se desliza (altos), joystick/LB/RB cambia de carril.
   Recoge monedas, arepas, tinto (turbo) y sombrero (escudo).
   ===================================================================== */
import * as THREE from "three";
import { crearJugador, crearAgenteTransito, crearPerro, crearCobradorMoto, crearToro, crearLlorona, crearPatasola, crearMohan, crearSombreron } from "../mundo/personajes.js";
import { crearObstaculo, crearColeccionable } from "../mundo/objetos.js";
import { crearEscenarioCorredor, CARRILES } from "../mundo/escenarios.js";
import { NIVELES_CORREDOR } from "../mundo/niveles.js";

const FABRICAS = {
  agente: crearAgenteTransito, perro: crearPerro, moto: crearCobradorMoto, toro: crearToro,
  llorona: crearLlorona, patasola: crearPatasola, mohan: crearMohan, sombreron: crearSombreron,
};
const SONIDO_PERSEGUIDOR = { agente: "pito", perro: "ladrido", moto: "moto", toro: "bramido", llorona: "lamento", patasola: "lamento", mohan: "bramido", sombreron: "lamento" };

const GRAVEDAD = 26;
const SALTO = 9;
const Z_APARECER = -95;

export function crearCarrera({ motor, audio, red, hud, jugadores, alTerminar, alPausar }) {
  const { scene } = motor;
  const corazon = audio.bucle("latido");
  let ultimaCuenta = null;
  let nivelIdx = 0;
  let nivel = NIVELES_CORREDOR[0];
  let escenario = null;
  let estado = "cuenta";
  let reloj = 0;
  let distancia = 0;
  let proximoSpawn = 30;
  let velocidad = 0;
  let temblor = 0;
  let ultimoEnvio = -1;
  const objetos = [];          // obstáculos y coleccionables activos
  const prototipos = new Map();

  /* ---------- jugadores ---------- */
  const js = jugadores.map((d, i) => {
    const modelo = crearJugador(d.color);
    modelo.grupo.traverse((o) => o.layers.set(1 + i));          // tu cuerpo no tapa tu cámara
    scene.add(modelo.grupo);
    const camara = new THREE.PerspectiveCamera(74, 1, 0.05, 600);
    camara.rotation.order = "YXZ";
    for (let k = 0; k < 4; k++) if (k !== i) camara.layers.enable(1 + k);
    return {
      d, modelo, i, camara, mirar: 0, mirarY: 0, flash: 0,
      carril: [1, 0, 2, 1][i], x: CARRILES[[1, 0, 2, 1][i]], y: 0, vy: 0,
      desliza: 0, peligro: 0, vidas: 3, puntos: 0, monedas: 0, arepas: 0,
      escudo: 0, turbo: 0, atrapado: 0, invencible: 0, fuera: false,
      golpeados: new Set(),
      perseguidor: null, tipoPerseguidor: null, zPerseguidor: 12, ultimoSonido: 0,
    };
  });

  function crearPerseguidores() {
    for (const j of js) {
      if (j.perseguidor) scene.remove(j.perseguidor.grupo);
      const tipo = nivel.tipos[j.i % nivel.tipos.length];
      j.tipoPerseguidor = tipo;
      j.perseguidor = FABRICAS[tipo]();
      j.perseguidor.grupo.scale.setScalar(1.35);            // en primera persona se ven más grandes
      scene.add(j.perseguidor.grupo);
    }
  }

  /* ---------- nivel ---------- */
  function cargarNivel(idx) {
    nivelIdx = idx;
    nivel = NIVELES_CORREDOR[idx];
    escenario?.destruir();
    for (const o of objetos) scene.remove(o.obj);
    objetos.length = 0;
    escenario = crearEscenarioCorredor(scene, nivel);
    crearPerseguidores();
    distancia = 0;
    proximoSpawn = 35;
    velocidad = 0;
    for (const j of js) {
      j.peligro = 0;
      j.golpeados.clear();
      if (!j.fuera) j.modelo.grupo.visible = true;
    }
    hud.nivel(`Nivel ${idx + 1} · ${nivel.ciudad}`, nivel.frase);
    motor.dividir(js.map((j) => j.camara));
    hud.prepararVistas(motor.rectangulosHud(), js.map((j) => j.d), { mapa: false });
    ultimaCuenta = null;
    audio.musica(nivel.persigue === "leyendas" ? "vallenato_noche" : idx % 2 === 0 ? "vallenato" : "carrera");
    audio.ritmo(1 + idx * 0.04);
    estado = "cuenta";
    reloj = 0;
  }

  /* ---------- aparecer obstáculos y cosas ---------- */
  function clonar(tipo, crear) {
    if (!prototipos.has(tipo)) prototipos.set(tipo, crear(tipo));
    const p = prototipos.get(tipo);
    return p.grupo ? { ...p, grupo: p.grupo.clone() } : p.clone();
  }

  function agregarObstaculo(tipo, carril, z) {
    const o = clonar(tipo, crearObstaculo);
    o.grupo.position.set(CARRILES[carril], 0, z);
    scene.add(o.grupo);
    objetos.push({ obj: o.grupo, tipo, clase: o.clase, largo: o.largo, carril, z, id: Math.random() });
  }

  function agregarCosa(tipo, carril, z, y = 1.0) {
    const g = clonar(tipo, crearColeccionable);
    g.position.set(CARRILES[carril], y, z);
    scene.add(g);
    objetos.push({ obj: g, tipo, clase: "cosa", carril, z, y, id: Math.random() });
  }

  function generarPatron() {
    const tipos = nivel.obstaculos;
    const bloques = tipos.filter((t) => ["buseta", "chiva", "willys", "coche", "carreta"].includes(t));
    const bajos = tipos.filter((t) => ["cono", "valla", "hueco", "costal", "barril", "tronco", "silleta"].includes(t));
    const altos = tipos.filter((t) => t === "pasacalle");
    const elegir = (l) => l[(Math.random() * l.length) | 0];
    const r = Math.random();
    const z = Z_APARECER;
    const libre = (Math.random() * 3) | 0;
    const dificultad = Math.min(1, nivelIdx / 4 + distancia / nivel.meta * 0.3);

    if (r < 0.3 && bloques.length) {
      // dos carriles bloqueados, uno libre con monedas
      for (let c = 0; c < 3; c++) {
        if (c === libre) continue;
        if (Math.random() < 0.5 + dificultad * 0.4) agregarObstaculo(elegir(bloques), c, z - Math.random() * 3);
      }
      for (let k = 0; k < 6; k++) agregarCosa("moneda", libre, z + 6 - k * 2.2);
    } else if (r < 0.55) {
      // obstáculo bajo con arco de monedas encima
      const c = (Math.random() * 3) | 0;
      agregarObstaculo(elegir(bajos), c, z);
      for (let k = 0; k < 5; k++) agregarCosa("moneda", c, z + 4 - k * 2, 1.0 + Math.sin((k / 4) * Math.PI) * 1.6);
      if (Math.random() < dificultad) agregarObstaculo(elegir(bajos), (c + 1 + ((Math.random() * 2) | 0)) % 3, z - 1);
    } else if (r < 0.72 && altos.length) {
      // pasacalle: hay que deslizarse
      const c = (Math.random() * 3) | 0;
      agregarObstaculo("pasacalle", c, z);
      if (Math.random() < 0.3 + dificultad * 0.5) agregarObstaculo("pasacalle", (c + 1) % 3, z);
      agregarCosa("moneda", c, z + 2, 0.5);
    } else if (r < 0.86) {
      // fila de monedas que cambia de carril
      let c = (Math.random() * 3) | 0;
      for (let k = 0; k < 10; k++) {
        if (k === 5) c = Math.max(0, Math.min(2, c + (Math.random() < 0.5 ? -1 : 1)));
        agregarCosa("moneda", c, z + 10 - k * 2.2);
      }
    } else {
      // premio especial
      const c = (Math.random() * 3) | 0;
      const premio = Math.random();
      agregarCosa(premio < 0.5 ? "arepa" : premio < 0.78 ? "tinto" : "sombrero", c, z, 1.2);
      if (bloques.length) agregarObstaculo(elegir(bloques), (c + 1) % 3, z - 4);
    }
    // cada vez más seguidos
    proximoSpawn = distancia + Math.max(11, 22 - nivelIdx * 2 - dificultad * 6) + Math.random() * 6;
  }

  /* ---------- golpes ---------- */
  function golpear(j, o) {
    if (j.invencible > 0 || j.atrapado > 0) return;
    if (j.turbo > 0) {
      // con tinto vas imparable: ¡mandas a volar el obstáculo!
      o.volando = { vx: (Math.random() - 0.5) * 12, vy: 10, rot: Math.random() * 10 };
      j.puntos += 50;
      audio.efecto("choque", 0.5, 1.4);
      return;
    }
    if (j.escudo > 0) {
      j.escudo = 0;
      j.invencible = 1.2;
      audio.efecto("escudo", 0.9);
      hud.flotante(j.i, "¡El sombrero te salvó!");
      return;
    }
    j.peligro = Math.min(1.2, j.peligro + 0.55);
    j.invencible = 0.8;
    temblor = 0.35;
    audio.efecto("choque", 0.9);
    red?.vibrar(j.d.id, 250);
    if (j.peligro >= 1) atrapar(j);
  }

  function atrapar(j) {
    j.vidas--;
    j.atrapado = 2.4;
    audio.efecto("atrapado", 1);
    audio.efecto(SONIDO_PERSEGUIDOR[j.tipoPerseguidor], 0.9);
    red?.vibrar(j.d.id, 700);
    hud.aviso(j.i, "¡TE ATRAPÓ!", j.vidas > 0 ? j.perseguidor.nombre : "Quedaste por fuera", 2000);
  }

  /* =====================================================================
     BUCLE
     ===================================================================== */
  function actualizar(dt, t) {
    reloj += dt;

    if (estado === "cuenta") {
      const n = 3 - Math.floor(reloj);
      if (n !== ultimaCuenta) {
        ultimaCuenta = n;
        if (n > 0) { hud.cuenta(String(n)); audio.efecto("cuenta", 0.8); }
        else { hud.cuenta("¡CORRE!"); audio.efecto("ya", 0.9); }
      }
      if (reloj > 3.6) { estado = "jugando"; hud.cuenta(""); }
    }

    if (estado === "nivelSuperado") {
      velocidad *= 0.96;
      if (reloj > 4) {
        if (nivelIdx + 1 < NIVELES_CORREDOR.length) cargarNivel(nivelIdx + 1);
        else terminar("victoria");
      }
    }

    // velocidad del mundo
    const objetivo = estado === "jugando" ? nivel.velocidad * (1 + (distancia / nivel.meta) * 0.18) : estado === "cuenta" ? 0 : velocidad;
    const algunTurbo = js.some((j) => j.turbo > 0 && !j.fuera);
    velocidad += ((objetivo * (algunTurbo ? 1.45 : 1)) - velocidad) * Math.min(1, dt * 2);
    const dz = velocidad * dt;
    distancia += dz;
    escenario.avanzar(dz, t);

    // aparecer cosas
    if (estado === "jugando" && distancia > proximoSpawn && distancia < nivel.meta - 40) generarPatron();

    // mover y limpiar objetos
    for (let k = objetos.length - 1; k >= 0; k--) {
      const o = objetos[k];
      o.z += dz;
      o.obj.position.z = o.z;
      if (o.clase === "cosa") o.obj.rotation.y += dt * 3;
      if (o.volando) {
        o.volando.vy -= GRAVEDAD * dt;
        o.obj.position.x += o.volando.vx * dt;
        o.obj.position.y += o.volando.vy * dt;
        o.obj.rotation.x += o.volando.rot * dt;
      }
      if (o.z > 14 || o.obj.position.y < -10) {
        scene.remove(o.obj);
        objetos.splice(k, 1);
      }
    }

    // jugadores
    let vivos = 0;
    for (const j of js) {
      j.d.control.actualizar(dt);
      if (j.d.control.oprimio("start")) alPausar?.();
      if (j.fuera) {
        // espectador: mira desde arriba
        j.camara.position.set(0, 9, 9);
        j.camara.lookAt(0, 0, -6);
        continue;
      }
      vivos++;
      const c = j.d.control;
      const puedeMover = estado === "jugando" && j.atrapado <= 0;

      if (puedeMover) {
        if (c.izquierda && j.carril > 0) j.carril--;
        if (c.derecha && j.carril < 2) j.carril++;
        if (c.oprimio("a") && j.y <= 0.001) { j.vy = SALTO; j.desliza = 0; audio.efecto("salto", 0.7, 0.95 + j.i * 0.05); }
        if (c.oprimio("b")) { j.desliza = 0.75; if (j.y > 0) j.vy = -SALTO; audio.efecto("paso2", 0.5, 0.6); }
      }
      // física
      const enAire = j.y > 0;
      const vyAntes = j.vy;
      j.vy -= GRAVEDAD * dt;
      j.y = Math.max(0, j.y + j.vy * dt);
      if (j.y === 0) {
        if (enAire) { audio.efecto("aterrizaje", 0.7); j.caida = Math.min(0.3, -vyAntes * 0.025); }
        j.vy = 0;
      }
      j.desliza = Math.max(0, j.desliza - dt);
      const objetivoX = CARRILES[j.carril] + (j.i - (js.length - 1) / 2) * 0.22;
      j.x += (objetivoX - j.x) * Math.min(1, dt * 14);

      for (const k of ["escudo", "turbo", "invencible"]) j[k] = Math.max(0, j[k] - dt);
      j.peligro = Math.max(0, j.peligro - dt * 0.055);
      j.flash = Math.max(0, j.flash - dt * 1.2);

      // atrapado: el perseguidor lo alcanza
      if (j.atrapado > 0) {
        j.atrapado -= dt;
        if (j.atrapado <= 0) {
          if (j.vidas > 0) { j.peligro = 0.3; j.invencible = 2; }
          else { j.fuera = true; j.modelo.grupo.visible = false; j.perseguidor.grupo.visible = false; continue; }
        }
      }

      // colisiones
      if (estado === "jugando" && j.atrapado <= 0) {
        const miCarril = CARRILES.reduce((m, cx, idx) => (Math.abs(j.x - cx) < Math.abs(j.x - CARRILES[m]) ? idx : m), 0);
        for (const o of objetos) {
          if (o.volando || o.carril !== miCarril) continue;
          const zona = (o.largo || 0.6) / 2 + 0.35;
          if (Math.abs(o.z) > zona) continue;
          if (o.clase === "cosa") {
            if (Math.abs((o.y ?? 1) - (j.y + 1)) < 1.3 && !o.tomada) recoger(j, o);
            continue;
          }
          if (j.golpeados.has(o.id)) continue;
          const pega = o.clase === "bloque" || (o.clase === "bajo" && j.y < 0.75) || (o.clase === "alto" && j.desliza <= 0);
          if (pega) { j.golpeados.add(o.id); golpear(j, o); }
        }
      }

      if (estado === "jugando") j.puntos += dz * (j.turbo > 0 ? 2 : 1) * 0.5;

      // modelo
      const m = j.modelo;
      m.grupo.position.set(j.x, j.y, j.i * 0.4);
      m.grupo.rotation.y = Math.PI + (objetivoX - j.x) * 0.15;
      const anim = j.atrapado > 0 ? "atrapado" : j.desliza > 0 ? "desliza" : j.y > 0.05 ? "salta" : "corre";
      m.animar(t, velocidad > 1 ? 1 : 0.2, anim);
      m.grupo.visible = j.invencible > 0 ? Math.floor(t * 12) % 2 === 0 : true;

      // ---- CÁMARA EN PRIMERA PERSONA ----
      const c2 = j.d.control;
      j.mirar += ((c2.ahora.rx || 0) * 0.55 - j.mirar) * Math.min(1, dt * 6);
      j.mirarY += ((c2.ahora.ry || 0) * 0.35 - j.mirarY) * Math.min(1, dt * 6);
      j.caida = (j.caida || 0) * Math.pow(0.002, dt);
      const atras = c2.sostiene("y") || j.atrapado > 0;
      const fase = t * 11;
      const bob = j.y > 0 || velocidad < 1 ? 0 : Math.abs(Math.sin(fase)) * 0.09;
      const ojos = j.desliza > 0 ? 0.75 : 1.62;
      j.ojos = (j.ojos ?? 1.62) + (ojos - (j.ojos ?? 1.62)) * Math.min(1, dt * 14);
      const tr = temblor + (j.atrapado > 0 ? 0.12 : 0);
      j.camara.position.set(j.x + Math.cos(fase) * 0.04 + (Math.random() - 0.5) * tr, j.y + j.ojos + bob - j.caida + (Math.random() - 0.5) * tr, j.i * 0.4 - 0.1);
      j.camara.rotation.set(j.mirarY - (atras ? 0.15 : 0.04), (atras ? Math.PI : 0) - j.mirar, (j.x - objetivoX) * 0.12 + Math.sin(fase) * 0.01);
      const fov = 74 + (j.turbo > 0 ? 14 : 0) + Math.min(10, velocidad * 0.3);
      if (Math.abs(j.camara.fov - fov) > 0.1) { j.camara.fov += (fov - j.camara.fov) * Math.min(1, dt * 4); j.camara.updateProjectionMatrix(); }
      if (j.atrapado > 0 && !j.vioSusto) { j.vioSusto = true; j.flash = 1; audio.efecto("susto", 0.9); }
      if (j.atrapado <= 0) j.vioSusto = false;

      // perseguidor: más cerca entre más peligro
      const p = j.perseguidor;
      const zObjetivo = j.atrapado > 0 ? 0.9 : 2.1 + (1 - Math.min(1, j.peligro)) * 3.2;     // siempre se ve abajo, amenazando
      j.zPerseguidor += (zObjetivo - j.zPerseguidor) * Math.min(1, dt * 3);
      p.grupo.position.set(j.x + Math.sin(t * 2 + j.i) * 0.3, p.flota ? 0.3 : 0, j.zPerseguidor + j.i * 0.4);
      p.grupo.rotation.y = Math.PI;
      p.animar(t, 1);
      if (p.salta) p.grupo.userData.yBase = 0;
      // gruñe/pita cuando está cerca
      if (j.peligro > 0.35 && t - j.ultimoSonido > 3.5 && estado === "jugando") {
        j.ultimoSonido = t;
        audio.efecto(SONIDO_PERSEGUIDOR[j.tipoPerseguidor], 0.45);
      }
    }

    // ¿llegaron a la meta?
    if (estado === "jugando" && distancia >= nivel.meta) {
      estado = "nivelSuperado";
      reloj = 0;
      audio.efecto("nivel", 1);
      for (const j of js) if (!j.fuera) { j.puntos += 500; if (j.vidas < 5) j.vidas++; }
      const siguiente = NIVELES_CORREDOR[nivelIdx + 1];
      hud.mensaje("¡NIVEL SUPERADO!", siguiente ? `+1 vida · Siguiente: ${siguiente.ciudad}` : "¡Escaparon de toda Colombia!");
    }
    if (vivos === 0 && estado !== "fin") terminar("derrota");

    temblor *= Math.pow(0.02, dt);
    const peligroMax = Math.max(0, ...js.filter((j) => !j.fuera).map((j) => j.peligro));
    corazon.volumen(peligroMax > 0.2 ? 0.3 + Math.min(1, peligroMax) * 0.7 : 0);
    corazon.velocidad(0.9 + Math.min(1, peligroMax) * 0.7);

    // HUD
    hud.progreso(Math.min(1, distancia / nivel.meta), `${nivel.ciudad} · ${Math.floor(distancia)} / ${nivel.meta} m`);
    for (const j of js) {
      hud.vista(j.i, {
        vidas: j.vidas, puntos: Math.floor(j.puntos), fuera: j.fuera,
        objetivo: j.turbo > 0 ? "☕ ¡TINTO! Imparable" : j.escudo > 0 ? "🎩 Sombrero: escudo" : "Y = mirar atrás 👀",
        peligro: j.fuera ? 0 : Math.min(1, j.peligro), flash: j.flash, atras: j.d.control.sostiene("y"),
        energia: null, aji: null, brujula: null,
      });
    }
    if (Math.floor(t * 2) !== ultimoEnvio) {
      ultimoEnvio = Math.floor(t * 2);
      for (const j of js) red?.estado(j.d.id, { vidas: j.vidas, puntos: Math.floor(j.puntos), fuera: j.fuera, nivel: nivel.ciudad });
    }
  }

  function recoger(j, o) {
    o.tomada = true;
    o.obj.visible = false;
    o.z = 999;
    if (o.tipo === "moneda") { j.monedas++; j.puntos += 10; audio.efecto("moneda", 0.35, 0.9 + Math.random() * 0.25); }
    if (o.tipo === "arepa") { j.arepas++; j.puntos += 100; j.peligro = Math.max(0, j.peligro - 0.4); audio.efecto("arepa", 0.8); hud.flotante(j.i, "¡Arepa! +100 y te alejas"); }
    if (o.tipo === "tinto") { j.turbo = 5; audio.efecto("turbo", 0.9); hud.flotante(j.i, "☕ ¡TINTO! Modo imparable"); }
    if (o.tipo === "sombrero") { j.escudo = 15; audio.efecto("escudo", 0.8); hud.flotante(j.i, "Sombrero vueltiao: escudo"); }
    red?.vibrar(j.d.id, 40);
  }

  function terminar(resultado) {
    if (estado === "fin") return;
    estado = "fin";
    audio.pararMusica(1);
    corazon.volumen(0);
    audio.efecto(resultado === "victoria" ? "victoria" : "derrota", 1);
    setTimeout(() => alTerminar({
      resultado,
      nivel: nivelIdx + 1,
      ciudad: nivel.ciudad,
      jugadores: js.map((j) => ({ nombre: j.d.nombre, color: j.d.color, puntos: Math.floor(j.puntos), detalle: `🪙 ${j.monedas} · 🫓 ${j.arepas}` })),
    }), 1800);
  }

  // ?nivel=3 en la URL arranca en otra ciudad (útil para probar)
  const inicial = Math.min(NIVELES_CORREDOR.length, Math.max(1, Number(new URLSearchParams(location.search).get("nivel")) || 1)) - 1;
  cargarNivel(inicial);

  return {
    actualizar,
    destruir() {
      escenario?.destruir();
      for (const o of objetos) scene.remove(o.obj);
      for (const j of js) {
        scene.remove(j.modelo.grupo);
        if (j.perseguidor) scene.remove(j.perseguidor.grupo);
      }
      corazon.parar();
      scene.fog = null;
      motor.unaVista();
    },
  };
}
