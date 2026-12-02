/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — entrada.js
   Un "mando" por jugador con la misma forma de un control de Xbox:
     joystick izquierdo (moverse) · joystick derecho (mirar)
     A saltar · B agacharse/deslizar · X acción · Y mirar atrás
     LB/RB · LT/RT (RT = correr) · cruceta · Start · Select

   Fuentes: celular (por WebSocket), mando real (Xbox/PlayStation por
   USB o Bluetooth con la Gamepad API) o teclado + mouse.
   ===================================================================== */

export const BOTONES = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "select", "start", "arriba", "abajo", "izq", "der"];
const vacio = () => ({ lx: 0, ly: 0, rx: 0, ry: 0, ...Object.fromEntries(BOTONES.map((b) => [b, false])) });

/* ---------- teclado + mouse ---------- */
const teclas = new Set();
let mouseX = 0;
let mouseY = 0;
window.addEventListener("keydown", (e) => {
  teclas.add(e.code);
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
});
window.addEventListener("keyup", (e) => teclas.delete(e.code));
window.addEventListener("blur", () => teclas.clear());
window.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement) { mouseX += e.movementX; mouseY += e.movementY; }
});
const mouseBotones = new Set();
window.addEventListener("mousedown", (e) => document.pointerLockElement && mouseBotones.add(e.button));
window.addEventListener("mouseup", (e) => mouseBotones.delete(e.button));

/* ---------- zona muerta del joystick ---------- */
const zona = (v, z = 0.15) => (Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z));

export class Control {
  /**
   * @param {"celular"|"teclado"|"mando"} fuente
   * @param {number} indiceMando índice del mando físico (Gamepad API)
   */
  constructor(fuente, indiceMando = 0) {
    this.fuente = fuente;
    this.indiceMando = indiceMando;
    this.remoto = vacio();
    this.antes = vacio();
    this.ahora = vacio();
    this.mirarX = 0;      // giro de cámara acumulado este cuadro (en "píxeles")
    this.mirarY = 0;
  }

  /** estado que llega del celular */
  recibir(d) {
    const r = this.remoto;
    for (const k of ["lx", "ly", "rx", "ry"]) r[k] = Math.max(-1, Math.min(1, Number(d[k]) || 0));
    const bits = Number(d.btn) || 0;
    BOTONES.forEach((b, i) => (r[b] = Boolean(bits & (1 << i))));
  }

  actualizar(dt = 1 / 60) {
    this.antes = { ...this.ahora };
    this.mirarX = this.mirarY = 0;

    if (this.fuente === "celular") {
      this.ahora = { ...this.remoto };
      this.mirarX = this.ahora.rx * 900 * dt;
      this.mirarY = -this.ahora.ry * 600 * dt;
    } else if (this.fuente === "mando") {
      const pad = navigator.getGamepads?.()[this.indiceMando];
      const a = vacio();
      if (pad) {
        const b = (i) => Boolean(pad.buttons[i]?.pressed);
        a.lx = zona(pad.axes[0] || 0);
        a.ly = -zona(pad.axes[1] || 0);
        a.rx = zona(pad.axes[2] || 0);
        a.ry = -zona(pad.axes[3] || 0);
        // distribución "standard" (Xbox / PlayStation)
        Object.assign(a, {
          a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), lt: b(6), rt: b(7),
          select: b(8), start: b(9), arriba: b(12), abajo: b(13), izq: b(14), der: b(15),
        });
      }
      this.ahora = a;
      this.mirarX = a.rx * 900 * dt;
      this.mirarY = -a.ry * 600 * dt;
    } else {
      const t = (c) => teclas.has(c);
      this.ahora = {
        lx: (t("KeyD") ? 1 : 0) - (t("KeyA") ? 1 : 0),
        ly: (t("KeyW") ? 1 : 0) - (t("KeyS") ? 1 : 0),
        rx: (t("ArrowRight") ? 1 : 0) - (t("ArrowLeft") ? 1 : 0),
        ry: (t("ArrowUp") ? 1 : 0) - (t("ArrowDown") ? 1 : 0),
        a: t("Space"), b: t("KeyC") || t("ControlLeft"), x: t("KeyE") || mouseBotones.has(0), y: t("KeyQ") || mouseBotones.has(2),
        lb: t("KeyZ"), rb: t("KeyR"), lt: t("KeyF"), rt: t("ShiftLeft"),
        select: t("Tab"), start: t("KeyP"),
        arriba: t("Digit1"), abajo: t("Digit2"), izq: t("Digit3"), der: t("Digit4"),
      };
      this.mirarX = mouseX + this.ahora.rx * 700 * dt;
      this.mirarY = mouseY - this.ahora.ry * 500 * dt;
      mouseX = mouseY = 0;
    }
  }

  /** ¿se acaba de oprimir? */
  oprimio(b) { return this.ahora[b] && !this.antes[b]; }
  sostiene(b) { return this.ahora[b]; }
  get movimiento() { return { x: this.ahora.lx, y: this.ahora.ly }; }
  /** para el modo carrera: mover el joystick a un lado cambia de carril */
  get izquierda() { return (this.ahora.lx < -0.55 && this.antes.lx >= -0.55) || this.oprimio("izq") || this.oprimio("lb"); }
  get derecha() { return (this.ahora.lx > 0.55 && this.antes.lx <= 0.55) || this.oprimio("der") || this.oprimio("rb"); }
}

/** mandos físicos conectados ahora mismo */
export function mandosConectados() {
  return [...(navigator.getGamepads?.() || [])].filter(Boolean).map((p) => p.index);
}

/** ¿algún mando físico oprimió A? (para unirse en la sala) */
export function mandoOprimioA(indice) {
  const p = navigator.getGamepads?.()[indice];
  return Boolean(p?.buttons[0]?.pressed);
}

export function teclaInicio() {
  return teclas.has("Enter");
}
