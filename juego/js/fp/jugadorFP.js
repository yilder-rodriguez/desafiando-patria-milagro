/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — fp/jugadorFP.js
   Jugador en PRIMERA PERSONA: cámara a la altura de los ojos, brazos,
   correr con energía, agacharse, saltar (con sonido real), linterna,
   mirar atrás, vaivén de la cabeza y pasos que suenan.
   Cada jugador ve a los demás (su propio cuerpo se oculta con "layers").
   ===================================================================== */
import * as THREE from "three";
import { crearJugador, mat } from "../mundo/personajes.js";
import { compactar } from "../mundo/humanoide.js";
import { chocaCon } from "../mundo/bogota.js";
import { AJUSTES } from "../ajustes.js";

const OJOS = 1.65;
const OJOS_AGACHADO = 1.0;
const CAMINAR = 4.2;
const CORRER = 7.0;
const AGACHADO = 2.0;
const GRAVEDAD = 16;
const IMPULSO = 5.6;
const RADIO = 0.35;
const SENS_X = 0.0026;
const SENS_Y = 0.0022;

export function crearJugadorFP({ scene, mundo, color, indice, audio, noche, perfil }) {
  const camara = new THREE.PerspectiveCamera(72, 1, 0.05, Math.max(120, mundo.lejos || 700));
  camara.rotation.order = "YXZ";
  // capas: 0 = mundo, 1+i = cuerpo del jugador i (los otros sí lo ven), 10+i = brazos (solo él)
  camara.layers.enable(0);
  for (let k = 0; k < 4; k++) if (k !== indice) camara.layers.enable(1 + k);
  camara.layers.enable(10 + indice);
  scene.add(camara);

  /* ---------- cuerpo que ven los demás ---------- */
  const modelo = crearJugador(color, perfil);
  compactar(modelo.grupo);
  modelo.grupo.traverse((o) => o.layers.set(1 + indice));
  scene.add(modelo.grupo);

  /* ---------- brazos en primera persona ---------- */
  const brazos = new THREE.Group();
  // la manga es del color de la camiseta que escogiste en el celular
  const manga = mat({ seleccion: "#ffd23f", color, blanca: "#f2f2f2", negra: "#1c1c22" }[perfil?.camiseta || "seleccion"] || color);
  const piel = mat("#c98e67");
  // brazos redondeados: manga, muñeca con pulsera tricolor y mano con dedos
  const mManga = new THREE.MeshStandardMaterial({ color: manga.color, roughness: 0.7 });
  const mPiel = new THREE.MeshStandardMaterial({ color: piel.color, roughness: 0.6 });
  const hacerBrazo = (lado) => {
    const b = new THREE.Group();
    const antebrazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.32, 4, 12), mManga);
    antebrazo.rotation.x = Math.PI / 2;
    antebrazo.position.z = -0.1;
    const muneca = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.08, 4, 10), mPiel);
    muneca.rotation.x = Math.PI / 2;
    muneca.position.z = -0.3;
    const pulsera = new THREE.Group();
    ["#ffd23f", "#2f80ed", "#e23b4e"].forEach((c, k) => {
      const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.007, 6, 16), mat(c));
      anillo.position.z = -0.27 - k * 0.014;
      pulsera.add(anillo);
    });
    // mano: palma + 4 dedos doblados + pulgar
    const mano = new THREE.Group();
    mano.position.z = -0.37;
    const palma = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mPiel);
    palma.scale.set(1.05, 0.65, 1.2);
    mano.add(palma);
    for (let k = 0; k < 4; k++) {
      const dedo = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 3, 6), mPiel);
      dedo.position.set((k - 1.5) * 0.022, -0.012, -0.05);
      dedo.rotation.x = Math.PI / 2 + 0.9;          // doblados como agarrando
      mano.add(dedo);
    }
    const pulgar = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.035, 3, 6), mPiel);
    pulgar.position.set(-lado * 0.045, 0.005, -0.02);
    pulgar.rotation.set(Math.PI / 2, 0, -lado * 0.8);
    mano.add(pulgar);
    b.add(antebrazo, muneca, pulsera, mano);
    b.position.set(lado * 0.2, -0.24, -0.12);
    b.rotation.set(0.12, -lado * 0.12, 0);
    return b;
  };
  // Mantener las manos fuera del centro de la cámara: estaban tan cerca del
  // plano de visión que ocupaban casi toda la pantalla en algunos móviles.
  brazos.scale.setScalar(0.46);
  brazos.position.set(0.02, -0.17, -0.24);
  const brazoI = hacerBrazo(-1);
  const brazoD = hacerBrazo(1);
  brazos.add(brazoI, brazoD);
  // la mano derecha sostiene la linterna
  const linternaModelo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.18, 10), mat("#2a2a2a", { metalness: 0.6 }));
  linternaModelo.rotation.x = Math.PI / 2;
  linternaModelo.position.set(0, 0.06, -0.38);
  const vidrioLinterna = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), new THREE.MeshBasicMaterial({ color: 0x333333 }));
  vidrioLinterna.position.set(0, 0.06, -0.471);
  if (noche) brazoD.add(linternaModelo, vidrioLinterna);     // de día no carga linterna
  // lata de ESPUMA DE CARNAVAL en la otra mano (para dispararle a los perseguidores)
  const lata = new THREE.Group();
  const cuerpoLata = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 14), mat("#e23b4e", { metalness: 0.5, roughness: 0.3 }));
  const franjaLata = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14), mat("#ffd23f", { metalness: 0.4 }));
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.04, 10), mat("#f4f4f4"));
  tapa.position.y = 0.12;
  const boquilla = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.04), mat("#1a1a1a"));
  boquilla.position.set(0, 0.135, 0.02);
  lata.add(cuerpoLata, franjaLata, tapa, boquilla);
  lata.rotation.x = -Math.PI / 2 + 0.25;
  lata.position.set(-0.02, 0.05, -0.36);
  lata.scale.setScalar(0.62);
  brazoI.add(lata);
  // CAUCHERA: horqueta de madera con caucho
  const cauchera = new THREE.Group();
  const madera = mat("#8a5a2b");
  const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 6), madera);
  cauchera.add(mango);
  for (const lx of [-1, 1]) {
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.08, 6), madera);
    brazo.position.set(lx * 0.025, 0.08, 0);
    brazo.rotation.z = -lx * 0.5;
    cauchera.add(brazo);
  }
  const caucho = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.006), mat("#e23b4e"));
  caucho.position.y = 0.115;
  cauchera.add(caucho);
  cauchera.rotation.x = -0.4;
  cauchera.position.set(0, 0.03, -0.4);
  cauchera.scale.setScalar(1.1);
  brazoI.add(cauchera);
  // TEJO: disco de metal con la mecha roja
  const tejo = new THREE.Group();
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 14), mat("#8a8f99", { metalness: 0.7, roughness: 0.35 }));
  const mechaT = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.05), mat("#e23b4e"));
  mechaT.position.y = 0.02;
  tejo.add(disco, mechaT);
  tejo.rotation.x = -1.1;
  tejo.position.set(0, 0.04, -0.42);
  brazoI.add(tejo);
  cauchera.visible = tejo.visible = false;
  const modelosArma = { espuma: lata, cauchera, tejo };
  brazos.traverse((o) => o.layers.set(10 + indice));
  camara.add(brazos);

  /* ---------- linterna ---------- */
  // (solo existe de noche: así de día el juego corre más liviano)
  const linterna = new THREE.SpotLight(0xfff1d6, 0, 38, 0.42, 0.45, 1.3);
  linterna.position.set(0.12, -0.12, -0.5);       // delante de las manos para no encandilarlas
  linterna.target.position.set(0, 0, -10);
  if (noche) camara.add(linterna, linterna.target);

  const j = {
    camara, modelo, brazos, linterna,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    vy: 0,
    yaw: 0,
    pitch: 0,
    enSuelo: true,
    agachado: false,
    altura: OJOS,
    energia: 1,
    agotado: false,
    corriendo: false,
    linternaOn: noche,
    mirandoAtras: false,
    ruido: 0,              // qué tanto ruido hace (lo escuchan los perseguidores)
    rapidez: 0,
    fase: 0,
    temblor: 0,
    congelado: false,      // durante el susto / reaparición
    quieto: false,         // puede mirar pero no moverse (cuenta regresiva)
    mirarHacia: null,      // Vector3: la cámara se voltea a ver algo (susto)
    retroceso: 0,          // empujoncito del brazo al disparar espuma
    /** muestra en la mano el arma escogida */
    ponerArma(id) {
      for (const [k, m] of Object.entries(modelosArma)) m.visible = k === id;
    },
    turbo: 0,              // segundos de "tinto": corres más y no te cansas

    colocar(p, yaw = 0) {
      this.pos.copy(p);
      this.vel.set(0, 0, 0);
      this.vy = 0;
      this.yaw = yaw;
      this.pitch = 0;
    },

    actualizar(dt, c, t) {
      /* --- mirar --- */
      if (!this.congelado) {
        this.yaw -= c.mirarX * SENS_X;
        this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - c.mirarY * SENS_Y));
      }
      this.mirandoAtras = !this.congelado && (c.sostiene("y") || c.sostiene("lb"));

      /* --- linterna (LT) --- */
      if (c.oprimio("lt")) {
        this.linternaOn = !this.linternaOn;
        audio.efecto("linterna", 0.5);
      }
      linterna.intensity += ((this.linternaOn ? 60 : 0) - linterna.intensity) * Math.min(1, dt * 18);
      vidrioLinterna.material.color.set(this.linternaOn ? 0xfff6d0 : 0x333333);

      /* --- agacharse (B) --- */
      if (c.oprimio("b")) this.agachado = !this.agachado;
      const m = this.congelado || this.quieto ? { x: 0, y: 0 } : c.movimiento;
      const largo = Math.min(1, Math.hypot(m.x, m.y));

      /* --- correr (RT o L3) con energía --- */
      const quiereCorrer = c.sostiene("rt") && m.y > 0.2 && !this.agachado;
      if (quiereCorrer && this.agachado) this.agachado = false;
      this.corriendo = quiereCorrer && !this.agotado && this.energia > 0;
      this.turbo = Math.max(0, this.turbo - dt);
      if (this.corriendo && this.turbo <= 0) this.energia = Math.max(0, this.energia - dt / 6.5);        // 6,5 s de pique
      else this.energia = Math.min(1, this.energia + dt / (largo > 0.1 ? 9 : 5));
      if (this.energia <= 0) this.agotado = true;
      if (this.agotado && this.energia > 0.35) this.agotado = false;

      const tope = (this.agachado ? AGACHADO : this.corriendo ? CORRER : CAMINAR * (this.agotado ? 0.75 : 1)) * (this.turbo > 0 ? 1.22 : 1);

      /* --- dirección según hacia dónde miras --- */
      const sen = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      const adelante = new THREE.Vector3(-sen, 0, -cos);
      const derecha = new THREE.Vector3(cos, 0, -sen);
      const deseo = adelante.multiplyScalar(m.y).add(derecha.multiplyScalar(m.x));
      if (deseo.lengthSq() > 1) deseo.normalize();
      deseo.multiplyScalar(tope);
      // arranca rápido y frena rápido (control preciso); en el aire se controla poco
      const frenando = deseo.lengthSq() < this.vel.x * this.vel.x + this.vel.z * this.vel.z;
      const accel = this.enSuelo ? (frenando ? 20 : 15) : 3;
      this.vel.x += (deseo.x - this.vel.x) * Math.min(1, dt * accel);
      this.vel.z += (deseo.z - this.vel.z) * Math.min(1, dt * accel);

      /* --- saltar (A) --- */
      // salto con "colchón": si oprimes A un poquito antes de caer, o justo después
      // de bajarte de un andén, igual salta (se siente mucho más justo)
      if (c.oprimio("a")) this.bufferSalto = 0.15;
      this.bufferSalto = Math.max(0, (this.bufferSalto || 0) - dt);
      this.coyote = this.enSuelo ? 0.12 : Math.max(0, (this.coyote || 0) - dt);
      if (this.bufferSalto > 0 && this.coyote > 0 && !this.congelado && !this.quieto) {
        this.bufferSalto = 0;
        this.coyote = 0;
        if (this.agachado) this.agachado = false;
        else {
          this.vy = IMPULSO * (this.agotado ? 0.8 : 1);
          this.enSuelo = false;
          this.energia = Math.max(0, this.energia - 0.06);
          audio.efecto("salto", 0.75, 0.92 + Math.random() * 0.12 + indice * 0.03);
        }
      }

      /* --- mover con colisiones (eje por eje para deslizar en las paredes) --- */
      const nx = this.pos.x + this.vel.x * dt;
      const b1 = chocaCon(mundo.solidos, nx, this.pos.z, RADIO) || (mundo.dinamicos && chocaCon(mundo.dinamicos, nx, this.pos.z, RADIO));
      if (!b1 || b1.alto <= this.pos.y + 0.05) this.pos.x = nx;
      else this.vel.x = 0;
      const nz = this.pos.z + this.vel.z * dt;
      const b2 = chocaCon(mundo.solidos, this.pos.x, nz, RADIO) || (mundo.dinamicos && chocaCon(mundo.dinamicos, this.pos.x, nz, RADIO));
      if (!b2 || b2.alto <= this.pos.y + 0.05) this.pos.z = nz;
      else this.vel.z = 0;

      /* --- gravedad: el piso puede ser una banca o un carro --- */
      let suelo = 0;
      const debajo = chocaCon(mundo.solidos, this.pos.x, this.pos.z, RADIO * 0.7);
      if (debajo && debajo.alto <= this.pos.y + 0.05) suelo = debajo.alto;
      const estabaEnAire = !this.enSuelo;
      const vyAntes = this.vy;
      this.vy -= GRAVEDAD * dt;
      this.pos.y += this.vy * dt;
      if (this.pos.y <= suelo) {
        this.pos.y = suelo;
        this.vy = 0;
        if (estabaEnAire) {
          // aterrizaje: golpe + la cámara baja un poquito
          audio.efecto("aterrizaje", Math.min(1, 0.35 + -vyAntes * 0.09), 0.95 + Math.random() * 0.1);
          this.temblor = Math.min(0.25, -vyAntes * 0.03);
          this.caida = Math.min(0.22, -vyAntes * 0.035);
        }
        this.enSuelo = true;
      } else if (this.pos.y > suelo + 0.02) {
        this.enSuelo = false;
      }

      /* --- ruido que hace --- */
      this.rapidez = Math.hypot(this.vel.x, this.vel.z);
      this.ruido = this.rapidez < 0.5 ? 0 : this.agachado ? 0.12 : this.corriendo ? 1 : 0.4;

      /* --- pasos y vaivén de la cabeza --- */
      const antesFase = this.fase;
      if (this.enSuelo) this.fase += dt * this.rapidez * (this.corriendo ? 1.55 : 1.85);
      if (Math.floor(antesFase / Math.PI) !== Math.floor(this.fase / Math.PI) && this.rapidez > 0.8) {
        const vol = this.agachado ? 0.12 : this.corriendo ? 0.6 : 0.32;
        audio.efecto(`paso${1 + ((Math.random() * 3) | 0)}`, vol, 0.9 + Math.random() * 0.2);
      }
      const intensidad = Math.min(1, this.rapidez / CORRER) * (this.enSuelo ? 1 : 0);
      const bobY = Math.abs(Math.sin(this.fase)) * 0.07 * intensidad;
      const bobX = Math.cos(this.fase) * 0.04 * intensidad;

      this.altura += ((this.agachado ? OJOS_AGACHADO : OJOS) - this.altura) * Math.min(1, dt * 10);
      this.caida = (this.caida || 0) * Math.pow(0.001, dt);
      this.temblor *= Math.pow(0.02, dt);

      /* --- cámara --- */
      const tr = this.temblor;
      camara.position.set(
        this.pos.x + cos * bobX + (Math.random() - 0.5) * tr,
        this.pos.y + this.altura + bobY - this.caida + (Math.random() - 0.5) * tr,
        this.pos.z - sen * bobX,
      );
      if (this.mirarHacia) {
        camara.lookAt(this.mirarHacia);
      } else {
        camara.rotation.set(this.pitch, this.yaw + (this.mirandoAtras ? Math.PI : 0), Math.sin(this.fase) * 0.012 * intensidad - this.vel.dot(new THREE.Vector3(cos, 0, -sen)) * 0.004);
      }
      // al correr se abre el campo de visión (sensación de velocidad)
      const fov = AJUSTES.fov + (this.corriendo ? 8 : 0) + tr * 30;
      if (Math.abs(camara.fov - fov) > 0.05) {
        camara.fov += (fov - camara.fov) * Math.min(1, dt * 6);
        camara.updateProjectionMatrix();
      }

      /* --- brazos: se balancean al caminar, suben al correr --- */
      brazos.visible = !this.mirandoAtras;
      const swing = Math.sin(this.fase) * 0.06 * intensidad;
      this.retroceso = Math.max(0, this.retroceso - dt * 6);
      brazoI.position.set(-0.2 + swing * 0.3, -0.24 - Math.abs(swing) * 0.4 + (this.corriendo ? 0.03 : 0), -0.12 + swing + this.retroceso * 0.06);
      brazoD.position.set(0.2 + swing * 0.3, -0.24 - Math.abs(swing) * 0.4 + (this.corriendo ? 0.03 : 0), -0.12 - swing);
      brazoI.rotation.x = 0.12 + (this.corriendo ? Math.sin(this.fase) * 0.35 : 0) + (this.enSuelo ? 0 : 0.5);
      brazoD.rotation.x = 0.12 - (this.corriendo ? Math.sin(this.fase) * 0.35 : 0) + (this.enSuelo ? 0 : 0.5);
      brazos.position.y = -0.17 - this.caida * 0.6;

      /* --- cuerpo para los demás --- */
      modelo.grupo.position.copy(this.pos);
      modelo.grupo.rotation.y = this.yaw + Math.PI;
      modelo.grupo.scale.y = this.agachado ? 0.65 : 1;
      modelo.animar(t, Math.min(1, this.rapidez / 5), this.enSuelo ? "corre" : "salta");
    },

    destruir() {
      scene.remove(camara);
      scene.remove(modelo.grupo);
      linterna.dispose();
    },
  };
  return j;
}
