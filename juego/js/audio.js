import { AJUSTES } from "./ajustes.js";
/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — audio.js
   Música 100% colombiana y original hecha con Python: vallenato, cumbia,
   champeta, salsa caleña, porro y joropo. y efectos de sonido.
   ===================================================================== */

const ARCHIVOS = {
  // música
  vallenato: "audio/vallenato.mp3",
  vallenato_noche: "audio/vallenato_noche.mp3",
  vallenato_puya: "audio/vallenato_puya.mp3",
  cumbia: "audio/cumbia.mp3",
  cumbia_noche: "audio/cumbia_noche.mp3",
  champeta: "audio/champeta.mp3",
  salsa: "audio/salsa.mp3",
  porro: "audio/porro.mp3",
  joropo: "audio/joropo.mp3",
  espuma: "audio/espuma.mp3",
  plop: "audio/plop.mp3",
  doctor: "audio/doctor.mp3",
  cauchera: "audio/cauchera.mp3",
  lanzar: "audio/lanzar.mp3",
  explosion: "audio/explosion.mp3",
  golpe: "audio/golpe.mp3",
  noqueo: "audio/noqueo.mp3",
  polvora: "audio/polvora.mp3",
  mona: "audio/mona.mp3",
  gente: "audio/gente.mp3",
  grito1: "audio/grito1.mp3",
  grito2: "audio/grito2.mp3",
  grito3: "audio/grito3.mp3",
  bocina: "audio/bocina.mp3",
  frenazo: "audio/frenazo.mp3",
  motor: "audio/motor.mp3",
  ciudad: "audio/ciudad.mp3",
  // primera persona
  aterrizaje: "audio/aterrizaje.mp3",
  paso1: "audio/paso1.mp3",
  paso2: "audio/paso2.mp3",
  paso3: "audio/paso3.mp3",
  latido: "audio/latido.mp3",
  respiracion: "audio/respiracion.mp3",
  susto: "audio/susto.mp3",
  grunido: "audio/grunido.mp3",
  estacion: "audio/estacion.mp3",
  linterna: "audio/linterna.mp3",
  // efectos
  salto: "audio/salto.mp3",
  arepa: "audio/arepa.mp3",
  nivel: "audio/nivel.mp3",
  pito: "audio/pito.mp3",
  ladrido: "audio/ladrido.mp3",
  moto: "audio/moto.mp3",
  bramido: "audio/bramido.mp3",
  lamento: "audio/lamento.mp3",
  cuenta: "audio/cuenta.mp3",
  ya: "audio/ya.mp3",
  derrota: "audio/derrota.mp3",
  victoria: "audio/victoria.mp3",
  unirse: "audio/unirse.mp3",
  clic: "audio/clic.mp3",
};

export function crearAudio() {
  let ctx = null;
  let maestro, busMusica, duck;
  const buffers = {};
  let musica = null;
  let musicaPendiente = null;
  let silencio = false;

  const contexto = () => {
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try { ctx = new AudioContext(); } catch (e) {
      console.warn("Audio no disponible", e);
      return;
    }
    maestro = ctx.createGain();
    maestro.gain.value = 0.85;
    maestro.connect(ctx.destination);
    busMusica = ctx.createGain();
    busMusica.gain.value = 0.55 * (AJUSTES.musica ?? 0.7) / 0.7;
    // "duck": baja la música de fondo cuando estás cerca de un músico de la calle
    duck = ctx.createGain();
    busMusica.connect(duck).connect(maestro);
  };

  return {
    async cargar(progreso = () => {}) {
      contexto();
      const nombres = Object.keys(ARCHIVOS);
      if (!ctx) {
        progreso(1);
        return;
      }
      let n = 0;
      await Promise.all(nombres.map(async (k) => {
        try {
          const mp3 = ARCHIVOS[k];
          let respuesta = await fetch(mp3);
          if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
          try {
            buffers[k] = await ctx.decodeAudioData(await respuesta.arrayBuffer());
          } catch (e) {
            // El generador deja WAV si ffmpeg no está instalado.
            const wav = mp3.replace(/\.mp3$/i, ".wav");
            respuesta = await fetch(wav);
            if (!respuesta.ok) throw e;
            buffers[k] = await ctx.decodeAudioData(await respuesta.arrayBuffer());
          }
        } catch (e) {
          console.warn("audio", k, e);
        }
        progreso(++n / nombres.length);
      }));
    },
    async desbloquear() {
      contexto();
      if (!ctx || ctx.state === "running") return Boolean(ctx);
      try {
        await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 800))]);
      } catch (e) {
        // Un dispositivo de audio bloqueado no debe impedir iniciar el juego.
        console.warn("No se pudo activar el audio", e);
      }
      return ctx.state === "running";
    },
    musica(nombre, fundido = 1.5) {
      if (!ctx || !buffers[nombre]) return;
      if (musica?.nombre === nombre) return;
      // En Safari/Firefox móvil el contexto puede seguir suspendido justo
      // después del toque. Conserva la pista solicitada y arráncala al reanudar.
      if (ctx.state !== "running") {
        musicaPendiente = nombre;
        void ctx.resume().then(() => {
          if (ctx.state === "running" && musicaPendiente === nombre) {
            musicaPendiente = null;
            this.musica(nombre, fundido);
          }
        }).catch((e) => console.warn("No se pudo iniciar la música", e));
        return;
      }
      musicaPendiente = null;
      this.pararMusica(fundido);
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.loop = true;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(1, ctx.currentTime + fundido);
      f.connect(g).connect(busMusica);
      f.start();
      musica = { nombre, f, g };
    },
    pararMusica(fundido = 1) {
      if (!musica) return;
      const { f, g } = musica;
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fundido);
      f.stop(t + fundido + 0.05);
      musica = null;
    },
    /** velocidad de la música (se acelera en los niveles altos) */
    ritmo(v) { if (musica) musica.f.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.5); },
    efecto(nombre, volumen = 1, velocidad = 1) {
      if (!ctx || !buffers[nombre]) return;
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.playbackRate.value = velocidad;
      const g = ctx.createGain();
      g.gain.value = volumen;
      f.connect(g).connect(maestro);
      f.start();
    },
    /** efecto "en el espacio": pan -1 (izquierda) .. 1 (derecha) y volumen por distancia */
    efecto3d(nombre, volumen = 1, pan = 0, velocidad = 1) {
      if (!ctx || !buffers[nombre] || volumen < 0.01) return;
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.playbackRate.value = velocidad;
      const g = ctx.createGain();
      g.gain.value = volumen;
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      f.connect(g).connect(p).connect(maestro);
      f.start();
    },
    /** sonido en bucle con volumen ajustable (latido, jadeo, ambiente) */
    bucle(nombre) {
      if (!ctx || !buffers[nombre]) return { volumen() {}, velocidad() {}, parar() {} };
      const f = ctx.createBufferSource();
      f.buffer = buffers[nombre];
      f.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      f.connect(g).connect(maestro);
      f.start();
      return {
        volumen: (v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.15),
        velocidad: (v) => f.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.3),
        parar: () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); f.stop(ctx.currentTime + 1); },
      };
    },
    /** 1 = música normal, 0.2 = casi apagada (cuando suena un músico cerca) */
    atenuarMusica(f) {
      if (duck && ctx) duck.gain.setTargetAtTime(f, ctx.currentTime, 0.25);
    },
    volumenMusica(v) {
      if (busMusica && ctx) busMusica.gain.setTargetAtTime(0.55 * v / 0.7, ctx.currentTime, 0.1);
    },
    alternarSilencio() {
      if (!ctx) return false;
      silencio = !silencio;
      maestro.gain.setTargetAtTime(silencio ? 0 : 0.85, ctx.currentTime, 0.1);
      return silencio;
    },
  };
}
