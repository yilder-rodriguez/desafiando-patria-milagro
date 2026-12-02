/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — hud.js
   HUD en pantalla dividida: cada jugador tiene su propio recuadro con
   mira, vidas, energía, brújula al objetivo, minimapa, viñeta roja de
   peligro y el flash del susto. Más los textos grandes globales.
   ===================================================================== */
const $ = (s) => document.querySelector(s);

export function crearHud() {
  const caja = $("#hudVistas");
  let vistas = [];
  let timerNivel;
  let timerMensaje;

  function crearVista() {
    const el = document.createElement("div");
    el.className = "vista";
    el.innerHTML = `
      <div class="vista__vineta"></div>
      <div class="vista__sangre"></div>
      <div class="vista__flash"></div>
      <div class="vista__rendija"></div>
      <div class="vista__mira"></div>
      <div class="vista__rescate"><i></i></div>
      <div class="vista__arriba">
        <span class="vista__punto"></span><b class="vista__nombre"></b>
        <span class="vista__vidas"></span>
        <span class="vista__puntos"></span>
      </div>
      <div class="vista__objetivo"></div>
      <div class="vista__brujula"><i></i><span></span></div>
      <canvas class="vista__mapa" width="300" height="300"></canvas>
      <div class="vista__abajo">
        <div class="vista__energia"><i></i></div>
        <span class="vista__aji"></span>
        <span class="vista__linterna">🔦</span>
      </div>
      <div class="vista__atras">👀 MIRANDO ATRÁS</div>
      <div class="vista__aviso"><h3></h3><p></p></div>
      <span class="vista__flotante"></span>`;
    caja.appendChild(el);
    const q = (s) => el.querySelector(s);
    return {
      el,
      mapa: q(".vista__mapa").getContext("2d"),
      partes: {
        vineta: q(".vista__vineta"), sangre: q(".vista__sangre"), flash: q(".vista__flash"),
        nombre: q(".vista__nombre"), vidas: q(".vista__vidas"), puntos: q(".vista__puntos"),
        objetivo: q(".vista__objetivo"), brujula: q(".vista__brujula"), flecha: q(".vista__brujula i"), dist: q(".vista__brujula span"),
        energia: q(".vista__energia i"), aji: q(".vista__aji"), linterna: q(".vista__linterna"), atras: q(".vista__atras"),
        rescate: q(".vista__rescate i"),
        aviso: q(".vista__aviso"), avisoT: q(".vista__aviso h3"), avisoP: q(".vista__aviso p"), flotante: q(".vista__flotante"),
      },
      cache: {},
    };
  }

  const poner = (v, k, valor, f) => {
    if (v.cache[k] === valor) return;
    v.cache[k] = valor;
    f(valor);
  };

  return {
    mostrar(si) { $("#hud").classList.toggle("oculto", !si); },

    /** crea un recuadro por jugador según los rectángulos del motor */
    prepararVistas(rects, datos, { mapa = true } = {}) {
      caja.replaceChildren();
      vistas = rects.map((r, i) => {
        const v = crearVista();
        Object.assign(v.el.style, { left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%` });
        v.el.style.setProperty("--color", datos[i].color);
        v.el.classList.toggle("chica", rects.length > 2);
        v.el.classList.toggle("media", rects.length === 2);
        v.el.classList.toggle("sinMapa", !mapa);
        v.partes.nombre.textContent = datos[i].nombre;
        return v;
      });
    },

    /** actualiza el recuadro i */
    vista(i, d) {
      const v = vistas[i];
      if (!v) return;
      const p = v.partes;
      poner(v, "vidas", d.vidas, (x) => (p.vidas.textContent = x > 0 ? "❤️".repeat(x) : "💀"));
      poner(v, "puntos", d.puntos, (x) => (p.puntos.textContent = x.toLocaleString("es-CO")));
      poner(v, "objetivo", d.objetivo || "", (x) => (p.objetivo.textContent = x));
      poner(v, "energia", Math.round((d.energia ?? 1) * 100), (x) => {
        p.energia.style.transform = `scaleX(${x / 100})`;
        p.energia.parentElement.classList.toggle("baja", x < 30);
        p.energia.parentElement.classList.toggle("oculta", d.energia == null);
      });
      poner(v, "agotado", Boolean(d.agotado), (x) => p.energia.parentElement.classList.toggle("agotado", x));
      const textoArmas = d.armas ? d.armas.map((a) => `${a.activa ? "[" : ""}${a.icono}${a.n}${a.activa ? "]" : ""}`).join(" ") : null;
      poner(v, "armas", textoArmas, () => {
        p.aji.hidden = !d.armas;
        if (!d.armas) return;
        p.aji.replaceChildren(...d.armas.map((a) => {
          const el = document.createElement("span");
          el.className = `arma${a.activa ? " activa" : ""}${a.n === 0 ? " vacia" : ""}`;
          el.textContent = `${a.icono} ${a.n}`;
          return el;
        }));
      });
      poner(v, "golpe", (d.golpe || 0) > 0, (x) => v.el.classList.toggle("golpe", x));
      poner(v, "linterna", Boolean(d.linterna), (x) => p.linterna.classList.toggle("on", x));
      poner(v, "atras", Boolean(d.atras), (x) => p.atras.classList.toggle("ver", x));
      poner(v, "fuera", Boolean(d.fuera), (x) => v.el.classList.toggle("fuera", x));
      poner(v, "escondido", Boolean(d.escondido), (x) => v.el.classList.toggle("escondido", x));
      poner(v, "rescate", d.rescate ? Math.round(d.rescate * 20) / 20 : 0, (x) => {
        v.el.classList.toggle("rescatando", x > 0);
        p.rescate.style.transform = `scaleX(${x})`;
      });
      poner(v, "salvo", Boolean(d.salvo), (x) => v.el.classList.toggle("salvo", x));
      // peligro: viñeta roja que late
      const pel = Math.round((d.peligro || 0) * 50) / 50;
      poner(v, "peligro", pel, (x) => {
        p.vineta.style.opacity = x;
        p.vineta.style.animationDuration = `${1.1 - x * 0.6}s`;
      });
      poner(v, "sangre", Math.round((d.sangre || 0) * 20) / 20, (x) => (p.sangre.style.opacity = x));
      poner(v, "flash", Math.round((d.flash || 0) * 20) / 20, (x) => (p.flash.style.opacity = x));
      // brújula hacia el objetivo
      if (d.brujula == null) poner(v, "bruV", false, () => p.brujula.classList.add("oculta"));
      else {
        poner(v, "bruV", true, () => p.brujula.classList.remove("oculta"));
        p.flecha.style.transform = `rotate(${d.brujula}rad)`;
        poner(v, "dist", d.distancia, (x) => (p.dist.textContent = `${x} m`));
      }
    },

    /** contexto 2D del minimapa del jugador i */
    mapa(i) { return vistas[i]?.mapa; },

    aviso(i, titulo, sub = "", ms = 2200) {
      const v = vistas[i];
      if (!v) return;
      v.partes.avisoT.textContent = titulo;
      v.partes.avisoP.textContent = sub;
      v.partes.aviso.classList.add("ver");
      clearTimeout(v.timerAviso);
      v.timerAviso = setTimeout(() => v.partes.aviso.classList.remove("ver"), ms);
    },

    flotante(i, texto) {
      const el = vistas[i]?.partes.flotante;
      if (!el) return;
      el.textContent = texto;
      el.classList.remove("ver");
      void el.offsetWidth;
      el.classList.add("ver");
    },

    cuenta(texto) {
      const el = $("#hudCuenta");
      el.textContent = texto;
      el.classList.remove("pop");
      if (texto) { void el.offsetWidth; el.classList.add("pop"); }
    },

    nivel(titulo, sub) {
      const el = $("#hudNivel");
      el.querySelector("h2").textContent = titulo;
      el.querySelector("p").textContent = sub;
      el.classList.add("ver");
      clearTimeout(timerNivel);
      timerNivel = setTimeout(() => el.classList.remove("ver"), 4800);
    },

    mensaje(titulo, sub = "", ms = 3500) {
      const el = $("#hudMensaje");
      el.querySelector("h2").textContent = titulo;
      el.querySelector("p").textContent = sub;
      el.classList.add("ver");
      clearTimeout(timerMensaje);
      timerMensaje = setTimeout(() => el.classList.remove("ver"), ms);
    },

    limpiar() {
      caja.replaceChildren();
      vistas = [];
      this.cuenta("");
      $("#hudMensaje").classList.remove("ver");
      $("#hudNivel").classList.remove("ver");
    },
  };
}
