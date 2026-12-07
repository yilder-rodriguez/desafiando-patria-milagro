/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — motor.js
   Renderer con PANTALLA DIVIDIDA: cada jugador tiene su propia cámara
   en primera persona (1, 2, 3 o 4 vistas).
   ===================================================================== */
import * as THREE from "three";
import { AJUSTES } from "./ajustes.js";

export function crearMotor(canvas) {
  const movil = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.2 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;          // la sombra se calcula UNA vez por cuadro, no por cada vista
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  /** calidad gráfica: baja (rápido), media, alta (sombras suaves y más resolución) */
  let prTope = 1;          // resolución máxima según la calidad elegida
  let prActual = 1;
  function calidad(c) {
    const base = window.devicePixelRatio || 1;
    prTope = c === "baja" ? Math.min(base, 0.75)
      : c === "media" ? Math.min(base, 1)
        : Math.min(base, movil ? 1.2 : 1.75);
    prActual = prTope;
    renderer.setPixelRatio(prActual);
    const sombras = c !== "baja";
    const tipo = c === "alta" ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.enabled !== sombras || renderer.shadowMap.type !== tipo) {
      renderer.shadowMap.enabled = sombras;
      renderer.shadowMap.type = tipo;
      scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); });
    }
    if (typeof ajustar === "function") ajustar();
  }

  const scene = new THREE.Scene();
  const camaraMenu = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  let vistas = [{ camara: camaraMenu, x: 0, y: 0, w: 1, h: 1 }];

  /** distribución de la pantalla según cuántos jugadores hay */
  function distribucion(n) {
    if (n <= 1) return [[0, 0, 1, 1]];
    if (n === 2) return [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    return [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]].slice(0, n);
  }

  function ajustar() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    for (const v of vistas) {
      v.camara.aspect = (window.innerWidth * v.w) / (window.innerHeight * v.h);
      v.camara.updateProjectionMatrix();
    }
  }
  window.addEventListener("resize", ajustar);
  calidad(AJUSTES.calidad);
  ajustar();

  let actualizador = null;
  let pausa = false;
  const reloj = new THREE.Clock();
  // RESOLUCIÓN DINÁMICA: si el PC no da, baja un poquito la resolución
  // (se nota mucho menos que un juego trabado); si sobra, la vuelve a subir
  let cuadros = 0;
  let acumulado = 0;
  let holgura = 0;
  let fpsMedido = 60;
  function medir(dt) {
    cuadros++;
    acumulado += dt;
    if (acumulado < 1) return;
    const fps = cuadros / acumulado;
    fpsMedido = Math.round(fps);
    cuadros = 0;
    acumulado = 0;
    if (fps < 42 && prActual > prTope * 0.55) {
      prActual = Math.max(prTope * 0.55, prActual - 0.12);
      renderer.setPixelRatio(prActual);
      ajustar();
      holgura = 0;
    } else if (fps > 57 && prActual < prTope) {
      if (++holgura >= 3) {
        prActual = Math.min(prTope, prActual + 0.08);
        renderer.setPixelRatio(prActual);
        ajustar();
        holgura = 0;
      }
    } else holgura = 0;
  }

  renderer.setAnimationLoop(() => {
    const crudo = reloj.getDelta();
    const dt = Math.min(crudo, 0.05);
    const t = reloj.elapsedTime;
    if (document.visibilityState === "visible") medir(crudo);
    if (actualizador && !pausa) actualizador(dt, t);
    const W = window.innerWidth;
    const H = window.innerHeight;
    renderer.setScissorTest(vistas.length > 1);
    renderer.shadowMap.needsUpdate = true;
    renderer.info.autoReset = false;
    renderer.info.reset();
    for (const v of vistas) {
      v.antesDeDibujar?.();
      renderer.setViewport(v.x * W, v.y * H, v.w * W, v.h * H);
      renderer.setScissor(v.x * W, v.y * H, v.w * W, v.h * H);
      renderer.render(scene, v.camara);
      renderer.shadowMap.needsUpdate = false;
    }
  });

  return {
    renderer, scene, camaraMenu, calidad,
    get resolucion() { return prActual; },
    get fps() { return fpsMedido; },
    get camera() { return vistas[0].camara; },
    usar(f) { actualizador = f; },
    pausar(p) { pausa = p; },
    get pausado() { return pausa; },
    /** pone una vista por cada cámara (pantalla dividida) */
    dividir(camaras) {
      const d = distribucion(camaras.length);
      vistas = camaras.map((c, i) => ({ camara: c, x: d[i][0], y: d[i][1], w: d[i][2], h: d[i][3] }));
      ajustar();
      return vistas;
    },
    unaVista(camara = camaraMenu) {
      vistas = [{ camara, x: 0, y: 0, w: 1, h: 1 }];
      ajustar();
    },
    /** rectángulos en CSS (top/left en %) para poner el HUD de cada jugador */
    rectangulosHud() {
      return vistas.map((v) => ({ left: v.x * 100, top: (1 - v.y - v.h) * 100, width: v.w * 100, height: v.h * 100 }));
    },
  };
}
