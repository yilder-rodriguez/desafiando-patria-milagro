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

  const nivelMusica = () => {
    const valor = Number(AJUSTES.musica);
    return Number.isFinite(valor) ? Math.max(0, Math.min(1, valor)) : 0.7;
  };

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
    busMusica.gain.value = 0.55 * nivelMusica() / 0.7;
    // "duck": baja la música de fondo cuando estás cerca de un músico de la calle
    duck = ctx.createGain();
    busMusica.connect(duck).connect(maestro);
  };

  const iniciarMusica = (nombre, fundido = 1.5) => {
    if (!ctx || ctx.state !== "running" || !buffers[nombre]) return false;
    if (musica?.nombre === nombre) {
      musicaPendiente = null;
      return true;
    }
    if (musica) {
      const anterior = musica;
      const t = ctx.currentTime;
      anterior.g.gain.cancelScheduledValues(t);
      anterior.g.gain.setValueAtTime(anterior.g.gain.value, t);
      anterior.g.gain.linearRampToValueAtTime(0, t + fundido);
      anterior.f.stop(t + fundido + 0.05);
      musica = null;
    }
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffers[nombre];
    fuente.loop = true;
    const ganancia = ctx.createGain();
    ganancia.gain.setValueAtTime(0, ctx.currentTime);
    ganancia.gain.linearRampToValueAtTime(1, ctx.currentTime + fundido);
    fuente.connect(ganancia).connect(busMusica);
    fuente.start();
    musica = { nombre, f: fuente, g: ganancia };
    musicaPendiente = null;
    return true;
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
      // Un jugador puede entrar con el mando mientras se descargan los audios.
      // Si el navegador ya autorizó sonido, reproduce la pista que pidió la sala.
      if (ctx?.state === "running" && musicaPendiente) iniciarMusica(musicaPendiente);
    },
    disponible(nombre) { return Boolean(buffers[nombre]); },
    async desbloquear() {
      contexto();
      if (!ctx) return false;
      try {
        if (ctx.state !== "running") await ctx.resume();
      } catch (e) {
        // Un dispositivo de audio bloqueado no debe impedir iniciar el juego.
        console.warn("No se pudo activar el audio", e);
      }
      if (ctx.state === "running" && musicaPendiente) iniciarMusica(musicaPendiente);
      return ctx.state === "running";
    },
    musica(nombre, fundido = 1.5) {
      if (!ARCHIVOS[nombre]) return false;
      musicaPendiente = nombre;
      if (!buffers[nombre]) return false;
      if (!ctx || ctx.state !== "running") {
        // No intentar autoplay aquí: esta llamada puede venir del mando o del
        // celular y no cuenta como gesto del navegador. `desbloquear()` la
        // ejecutan los toques/teclas del dispositivo que reproduce el juego.
        return false;
      }
      return iniciarMusica(nombre, fundido);
    },
    pararMusica(fundido = 1) {
      musicaPendiente = null;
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
      const nivel = Number(v);
      const seguro = Number.isFinite(nivel) ? Math.max(0, Math.min(1, nivel)) : nivelMusica();
      if (busMusica && ctx) busMusica.gain.setTargetAtTime(0.55 * seguro / 0.7, ctx.currentTime, 0.1);
    },
    alternarSilencio() {
      contexto();
      if (!ctx) return false;
      // El primer toque en navegadores móviles debe activar el audio; no
      // convertir accidentalmente el botón 🔊 en un botón de silencio.
      if (ctx.state !== "running") {
        void this.activar();
        return silencio;
      }
      silencio = !silencio;
      maestro.gain.setTargetAtTime(silencio ? 0 : 0.85, ctx.currentTime, 0.1);
      return silencio;
    },
    async activar() {
      contexto();
      if (!ctx) return false;
      silencio = false;
      maestro.gain.setTargetAtTime(0.85, ctx.currentTime, 0.1);
      return this.desbloquear();
    },
  };
}
