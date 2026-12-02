/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — fp/espuma.js
   La PISTOLA DE ESPUMA DE CARNAVAL (como en el Carnaval de Barranquilla):
   le disparas espuma a los perseguidores y quedan ciegos un rato.
   No le hace daño a nadie: solo los deja "espumados" y aturdidos.
   ===================================================================== */
import * as THREE from "three";
import { chocaCon } from "../mundo/bogota.js";

const MAX = 240;
const VEL = 26;
const VIDA = 1.1;

export function crearEspuma({ scene, mundo, audio }) {
  // chorros de espuma: bolitas blancas (una sola malla instanciada)
  const bolas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x333333 }),
    MAX,
  );
  bolas.frustumCulled = false;
  bolas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(bolas);
  const libres = [];
  const vivas = [];          // { i, pos, vel, vida, tam, tipo: "chorro"|"salpica", jugador }
  const o = new THREE.Object3D();
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < MAX; i++) {
    libres.push(i);
    bolas.setMatrixAt(i, o.matrix);           // todas escondidas al comienzo
  }

  let disparos = 0;
  function nueva(pos, vel, vida, tam, tipo, jugador, disparo = 0) {
    const i = libres.pop();
    if (i === undefined) return;
    vivas.push({ i, pos: pos.clone(), vel: vel.clone(), vida, total: vida, tam, tipo, jugador, disparo });
  }

  function salpicar(pos, n = 10) {
    for (let k = 0; k < n; k++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6);
      nueva(pos, v, 0.5 + Math.random() * 0.4, 0.5 + Math.random() * 0.6, "salpica");
    }
  }

  return {
    /** dispara desde la cámara del jugador hacia donde mira */
    disparar(jugador) {
      const cam = jugador.camara;
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      const origen = cam.position.clone().addScaledVector(dir, 0.6).add(new THREE.Vector3(0, -0.12, 0));
      const id = ++disparos;
      for (let k = 0; k < 3; k++) {
        const d = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04 + 0.02, (Math.random() - 0.5) * 0.04)).normalize();
        nueva(origen.clone().addScaledVector(d, k * 0.25), d.multiplyScalar(VEL * (0.92 + k * 0.04)), VIDA, 1 - k * 0.15, "chorro", jugador, id);
      }
      audio.efecto("espuma", 0.6, 0.9 + Math.random() * 0.2);
    },

    /**
     * @param perseguidores lista de la IA
     * @param alPegar (p, jugador) se llama cuando un chorro le pega a alguien
     */
    actualizar(dt, perseguidores, gente, alPegar) {
      for (let k = vivas.length - 1; k >= 0; k--) {
        const b = vivas[k];
        b.vida -= dt;
        b.vel.y -= (b.tipo === "chorro" ? 4 : 12) * dt;
        let muere = b.vida <= 0;
        // pasitos chiquitos para que la espuma no "atraviese" a nadie cuando el juego va lento
        const pasos = b.tipo === "chorro" ? Math.max(1, Math.ceil((b.vel.length() * dt) / 0.3)) : 1;
        for (let n = 0; n < pasos && !muere; n++) {
          b.pos.addScaledVector(b.vel, dt / pasos);
          if (b.pos.y < 0.05) { muere = true; if (b.tipo === "chorro") salpicar(b.pos, 3); break; }
          if (b.tipo !== "chorro") continue;
          // ¿le pegó a una pared?
          const pared = chocaCon(mundo.solidos, b.pos.x, b.pos.z, 0.05);
          if (pared && b.pos.y < pared.alto) { muere = true; salpicar(b.pos, 4); break; }
          // ¿le pegó a un perseguidor?
          for (const p of perseguidores) {
            const r = 0.5 * p.cfg.escala;
            if (Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < r && b.pos.y < 2.1 * p.cfg.escala) {
              muere = true;
              salpicar(b.pos, 8);
              // un disparo (3 bolitas) cuenta como UN espumazo
              if (p.ultimoDisparo !== b.disparo) { p.ultimoDisparo = b.disparo; alPegar(p, b.jugador); }
              break;
            }
          }
          // a la gente solo la asusta
          if (!muere && gente) {
            for (const g of gente) {
              if (Math.abs(b.pos.x - g.pos.x) < 0.4 && Math.abs(b.pos.z - g.pos.z) < 0.4 && b.pos.y < 1.9) {
                g.miedo = 2.5;
                muere = true;
                salpicar(b.pos, 5);
                break;
              }
            }
          }
        }
        if (muere) {
          libres.push(b.i);
          o.scale.setScalar(0);
          o.updateMatrix();
          bolas.setMatrixAt(b.i, o.matrix);
          vivas.splice(k, 1);
          continue;
        }
        const crece = b.tipo === "chorro" ? 0.7 + (1 - b.vida / b.total) * 1.6 : (b.vida / b.total);
        o.position.copy(b.pos);
        o.scale.setScalar(b.tam * crece);
        o.updateMatrix();
        bolas.setMatrixAt(b.i, o.matrix);
      }
      bolas.instanceMatrix.needsUpdate = true;
    },

    destruir() {
      scene.remove(bolas);
      bolas.geometry.dispose();
      bolas.material.dispose();
    },
  };
}
