/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — red.js
   Conexión de la PANTALLA con el servidor: crea la sala, recibe a los
   celulares y sus botones, y les manda vibración y puntajes.
   ===================================================================== */

export function conectarPantalla({ alSala, alEntrar, alSalir, alInput, alComando, alError }) {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  let ws;
  let vivo = true;

  function abrir() {
    try {
      ws = new WebSocket(`${proto}://${location.host}/ws/pantalla`);
    } catch {
      alError?.("No se pudo conectar al servidor");
      return;
    }
    ws.onmessage = (e) => {
      let d;
      try { d = JSON.parse(e.data); } catch { return; }
      if (d.tipo === "sala") alSala?.(d.codigo);
      else if (d.tipo === "entra") alEntrar?.(d);
      else if (d.tipo === "sale") alSalir?.(d.jugador);
      else if (d.tipo === "input") alInput?.(d);
      else if (d.jugador !== undefined) alComando?.(d);       // "empezar", "pausa", etc. desde el celular
    };
    ws.onerror = () => alError?.("Sin servidor: se puede jugar con teclado. Para usar celulares, corre el servidor de Python.");
    ws.onclose = () => {
      if (vivo) setTimeout(abrir, 3000);     // intenta reconectar
    };
  }
  abrir();

  const enviar = (datos) => {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(datos));
  };

  return {
    /** vibrar el celular de un jugador */
    vibrar: (jugador, ms = 120) => enviar({ tipo: "vibrar", para: jugador, ms }),
    /** mandar vidas/puntos/estado al celular */
    estado: (jugador, datos) => enviar({ tipo: "estado", para: jugador, ...datos }),
    /** mensaje a todos los celulares */
    todos: (datos) => enviar(datos),
    cerrar() { vivo = false; ws?.close(); },
  };
}

/** dirección para el QR (en local usa la IP de tu red WiFi) */
export async function direccionControl(codigo) {
  let base = location.origin;
  try {
    const r = await fetch("/api/info");
    if (r.ok) base = (await r.json()).base;
  } catch { /* sin servidor */ }
  return `${base}/control.html?sala=${codigo}`;
}
