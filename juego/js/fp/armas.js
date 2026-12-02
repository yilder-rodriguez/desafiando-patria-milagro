/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — fp/armas.js
   Las armas del juego (todas de caricatura, sin sangre):
     🫧 ESPUMA de carnaval ... (en espuma.js) chorro que frena y quita poquito
     🎯 CAUCHERA ............. bolitas de pintura: rápidas y duelen
     💥 TEJO con mecha ........ se lanza en curva y ¡PUM! explota (como en
                               el tejo de verdad), noquea a varios a la vez
   Cuando a un perseguidor se le acaba la vida queda NOQUEADO: se cae, le
   dan vueltas las estrellitas y desaparece en un "puf".
   ===================================================================== */
import * as THREE from "three";
import { chocaCon } from "../mundo/bogota.js";
import { liberar } from "../mundo/liberar.js";

export const ARMAS = [
  { id: "espuma",   icono: "🫧", nombre: "Espuma",   max: 12, recarga: 1.2, cadencia: 0.16, dano: 7 },
  { id: "cauchera", icono: "🎯", nombre: "Cauchera", max: 15, recarga: 2.2, cadencia: 0.42, dano: 34 },
  { id: "tejo",     icono: "💥", nombre: "Tejo",     max: 3,  recarga: 12,  cadencia: 0.9,  dano: 140 },
];

const COLORES_PINTURA = [0xff3b8a, 0x30e0ff, 0xffd23f, 0x7dff6a, 0xff7a1a, 0xb06aff];

export function crearArmas({ scene, mundo, audio }) {
  const balas = [];       // { malla, vel, vida, tipo, jugador }
  const efectos = [];     // explosiones y manchas de pintura

  const geoBola = new THREE.SphereGeometry(0.07, 8, 6);
  const geoTejo = new THREE.CylinderGeometry(0.12, 0.14, 0.06, 14);
  const matTejo = new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 0.7, roughness: 0.35 });

  function lanzar(jugador, tipo) {
    const cam = jugador.camara;
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const origen = cam.position.clone().addScaledVector(dir, 0.5).add(new THREE.Vector3(0, -0.1, 0));
    let malla;
    let vel;
    if (tipo === "cauchera") {
      const color = COLORES_PINTURA[(Math.random() * COLORES_PINTURA.length) | 0];
      malla = new THREE.Mesh(geoBola, new THREE.MeshBasicMaterial({ color }));
      vel = dir.clone().multiplyScalar(48);
      audio.efecto("cauchera", 0.7, 0.9 + Math.random() * 0.2);
    } else {
      malla = new THREE.Mesh(geoTejo, matTejo);
      // la mecha (papelito de pólvora) roja encima
      const mecha = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: 0xe23b4e }));
      mecha.position.y = 0.04;
      malla.add(mecha);
      vel = dir.clone().multiplyScalar(17).add(new THREE.Vector3(0, 5.5, 0));       // se tira en curva
      audio.efecto("lanzar", 0.6, 1);
    }
    malla.position.copy(origen);
    malla.castShadow = true;
    scene.add(malla);
    balas.push({ malla, vel, vida: tipo === "tejo" ? 4 : 1.2, tipo, jugador });
  }

  function mancha(pos, color, tam = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 * tam, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.copy(pos);
    scene.add(m);
    efectos.push({ malla: m, vida: 0.35, total: 0.35, crece: 3 });
  }

  function explosion(pos) {
    // bola de fuego naranja + humo + destello
    const fuego = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true }));
    fuego.position.copy(pos);
    const humo = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), new THREE.MeshBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.6, depthWrite: false }));
    humo.position.copy(pos);
    scene.add(fuego, humo);
    efectos.push({ malla: fuego, vida: 0.45, total: 0.45, crece: 9 });
    efectos.push({ malla: humo, vida: 1.4, total: 1.4, crece: 4, sube: 1.2 });
    for (let k = 0; k < 10; k++) {
      const chispa = new THREE.Mesh(geoBola, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffd23f : 0xff5a10, transparent: true }));
      chispa.position.copy(pos);
      scene.add(chispa);
      efectos.push({ malla: chispa, vida: 0.6, total: 0.6, crece: 0, vel: new THREE.Vector3((Math.random() - 0.5) * 12, Math.random() * 9, (Math.random() - 0.5) * 12) });
    }
    audio.efecto("explosion", 1, 0.9 + Math.random() * 0.15);
  }

  function quitarBala(k) {
    scene.remove(balas[k].malla);
    balas[k].malla.material.dispose?.();
    balas.splice(k, 1);
  }

  return {
    disparar(jugador, tipo) { lanzar(jugador, tipo); },

    /**
     * @param perseguidores lista de la IA (con .pos, .cfg, .derrotado)
     * @param alPegar (p, jugador, daño, tipo, empujon) — devuelve nada
     * @param alExplotar (pos, jugador) — para el daño en área del tejo
     */
    actualizar(dt, perseguidores, gente, alPegar, alExplotar) {
      for (let k = balas.length - 1; k >= 0; k--) {
        const b = balas[k];
        b.vida -= dt;
        b.vel.y -= (b.tipo === "tejo" ? 16 : 3) * dt;
        if (b.tipo === "tejo") { b.malla.rotation.x += dt * 12; b.malla.rotation.z += dt * 5; }
        const pasos = Math.max(1, Math.ceil((b.vel.length() * dt) / 0.3));
        let fin = b.vida <= 0;
        for (let n = 0; n < pasos && !fin; n++) {
          b.malla.position.addScaledVector(b.vel, dt / pasos);
          const pos = b.malla.position;
          // ¿pared o piso?
          const pared = chocaCon(mundo.solidos, pos.x, pos.z, 0.05);
          if (pos.y < 0.08 || (pared && pos.y < pared.alto)) {
            fin = true;
            if (b.tipo === "tejo") { explosion(pos); alExplotar(pos.clone(), b.jugador); }
            else mancha(pos, b.malla.material.color.getHex());
            break;
          }
          // ¿le pegó a un perseguidor?
          for (const p of perseguidores) {
            if (p.derrotado > 0) continue;
            const r = 0.55 * p.cfg.escala;
            if (Math.hypot(pos.x - p.pos.x, pos.z - p.pos.z) < r && pos.y < 2.1 * p.cfg.escala) {
              fin = true;
              if (b.tipo === "tejo") { explosion(pos); alExplotar(pos.clone(), b.jugador); }
              else {
                mancha(pos, b.malla.material.color.getHex(), 1.4);
                const empujon = b.vel.clone().setY(0).normalize().multiplyScalar(0.35);
                alPegar(p, b.jugador, ARMAS[1].dano, "cauchera", empujon);
              }
              break;
            }
          }
          // a la gente solo la asusta (nunca se le hace daño a la gente)
          if (!fin && gente) {
            for (const g of gente) {
              if (Math.abs(pos.x - g.pos.x) < 0.4 && Math.abs(pos.z - g.pos.z) < 0.4 && pos.y < 1.9) {
                g.miedo = 3;
                fin = true;
                mancha(pos, 0xffffff);
                break;
              }
            }
          }
        }
        if (fin) quitarBala(k);
      }
      // efectos
      for (let k = efectos.length - 1; k >= 0; k--) {
        const e = efectos[k];
        e.vida -= dt;
        const r = 1 - e.vida / e.total;
        if (e.vel) { e.vel.y -= 20 * dt; e.malla.position.addScaledVector(e.vel, dt); }
        if (e.sube) e.malla.position.y += e.sube * dt;
        if (e.crece) e.malla.scale.setScalar(1 + r * e.crece);
        e.malla.material.opacity = Math.max(0, (e.malla.material.opacity ?? 1) > 0 ? 1 - r : 0) * (e.sube ? 0.6 : 1);
        if (e.vida <= 0) {
          scene.remove(e.malla);
          e.malla.geometry !== geoBola && e.malla.geometry.dispose();
          e.malla.material.dispose();
          efectos.splice(k, 1);
        }
      }
    },

    destruir() {
      for (const b of balas) liberar(b.malla);
      for (const e of efectos) liberar(e.malla);
      balas.length = 0;
      efectos.length = 0;
    },
  };
}
