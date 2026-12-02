# 🧪 Pruebas del juego

Pruebas automáticas de **caja negra** (como un jugador), **casos borde** y **estrés**.
Necesitan el servidor prendido (`uvicorn servidor.main:app --port 8000`) y:

```bash
pip install playwright websockets
playwright install chromium
```

| Archivo | Qué prueba |
|---|---|
| `servidor_test.py` | WebSockets: sala, 4 jugadores + 1 que sobra, nombres raros, basura, mensajes falsos, cierre de pantalla |
| `flujo.py` | Portada → sala → celular + teclado → dificultad → barrio → pausa → joystick del celular → salir → derrota → resultados → otra vez |
| `bordes.py` | Rescate en la bandera, esconderse, celular que se cae en plena partida, pausa al cambiar de pestaña, cauchera y tejo |
| `maraton.py` | Estrés: los 5 barrios seguidos con teclas al azar, midiendo memoria de video (fugas) |
| `carga_servidor.py` | Estrés del servidor: 40 salas × 4 celulares a 40 mensajes/s |

```bash
cd pruebas
python servidor_test.py
PATRIA_URL=http://localhost:8000 python flujo.py
```

Cada prueba termina con `FALLAS: 0` si todo salió bien.
