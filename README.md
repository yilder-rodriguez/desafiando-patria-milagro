<div align="center">

# 🇨🇴 DESAFIANDO A LA PATRIA MILAGRO

### Juego de miedo y risa en PRIMERA PERSONA: escapa por las calles de Bogotá mientras te persiguen el agente de tránsito, los toros… ¡y La Llorona!

Juego 3D para el navegador, **hasta 4 jugadores en la misma pantalla**.
Cada uno escanea un **código QR y su celular se vuelve un control tipo Xbox**, o usa un control de verdad. 📱🎮

<br />

![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-010101?style=flat-square&logo=socketdotio&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black)

<br />

<img src="docs/capturas/portada.jpg" width="90%" alt="Portada del juego" />

</div>

---

## 🎮 Dos modos en PRIMERA PERSONA

### 🏙️ Escape en Bogotá (mapa abierto · 5 barrios)
Estás **dentro** de una Bogotá en 3D: calles y carreras, casas coloniales de La Candelaria con balcones y geranios, ladrillo bogotano, plaza con catedral, cables enredados en los postes, taxis amarillos, carretas, grafitis y Monserrate en los cerros orientales.
**Recojan entre todos las arepas** y cuando estén todas se abre la **estación de TransMilenio**: lleguen sin que los atrapen.

Los perseguidores tienen inteligencia de verdad (buscan el camino con **A\***): patrullan, **te ven** (la linterna te delata, agachado te escondes), **te oyen correr**, y si te pierden van a buscarte donde te vieron por última vez. Si te alcanzan… **susto** en tu cara. 😱

| Nivel | Barrio | Hora | Te persigue |
|:-:|---|---|---|
| 1 | **La Candelaria** | ☀️ tarde | Agente de tránsito y perro callejero |
| 2 | **Chapinero** | 🌧️ lluvia | + el cobrador del gota a gota en moto |
| 3 | **El Centro** | 🌇 atardecer | ¡Dos toros sueltos! (embisten en línea recta) |
| 4 | **La Candelaria de noche** | 🌙 noche | La Llorona (atraviesa paredes), La Patasola, El Mohán |
| 5 | **El Centro a medianoche** | 🌙 noche | El Sombrerón (aparece detrás de ti) y todos los demás |

Tienes **energía para correr** (se gasta y te quedas jadeando), **ají** para aturdir a quien tengas enfrente, **linterna** de noche y puedes **mirar atrás** mientras huyes. Hay latidos del corazón que se aceleran, viñeta roja cuando están cerca, minimapa y brújula a la arepa más cercana.

### 🏃 Carrera (5 ciudades)
Corres en primera persona por Bogotá, Medellín, el Eje Cafetero, la Corraleja de Sincelejo y Cartagena de noche. Algo te persigue **por detrás**: oprime **Y** para mirar… si te atreves.

<div align="center">
<img src="docs/capturas/escape-dia.jpg" width="49%" alt="Escape en La Candelaria" />
<img src="docs/capturas/escape-noche.jpg" width="49%" alt="La Candelaria de noche" />
<img src="docs/capturas/susto.jpg" width="49%" alt="Te atrapó" />
<img src="docs/capturas/lluvia.jpg" width="49%" alt="Chapinero con lluvia" />
<img src="docs/capturas/cuatro-jugadores.jpg" width="49%" alt="Pantalla dividida para 4" />
<img src="docs/capturas/carrera.jpg" width="49%" alt="Modo carrera" />
</div>

---

## 🕹️ Controles (tipo Xbox / PlayStation)

Hasta **4 jugadores con pantalla dividida**. Cada uno usa lo que tenga:

- 📱 **Celular:** escanea el QR y se vuelve un **control completo**: 2 joysticks, cruceta, **A B X Y**, **LB RB LT RT**, Select y Start. Vibra cuando te atrapan.
- 🎮 **Control de Xbox o PlayStation** (USB o Bluetooth): conéctalo al PC y oprime **A** en la sala.
- ⌨️🖱️ **Teclado y mouse:** tecla `K` en la sala.

| Acción | Celular / Xbox / PlayStation | Teclado + mouse |
|---|---|---|
| Moverse | Joystick izquierdo | `W` `A` `S` `D` |
| Mirar | Joystick derecho | Mouse |
| Saltar | **A** / ✕ | `Espacio` |
| Agacharse / deslizar | **B** / ○ | `C` |
| Ají (aturde) | **X** / □ | `E` o clic |
| Mirar atrás | **Y** / △ | `Q` o clic derecho |
| Correr | **RT** / R2 | `Shift` |
| Linterna | **LT** / L2 | `F` |
| Mapa grande | Select | `Tab` |
| Pausa | Start | `Esc` o `P` |

<div align="center">
<img src="docs/capturas/sala-qr.jpg" width="60%" alt="Sala con el QR" />
<img src="docs/capturas/control-celular.jpg" width="36%" alt="Control en el celular" />
</div>

## 🎵 Música y sonido
Todo está **hecho con código** (Python + NumPy), nada descargado:
- **Vallenato original** al estilo de los clásicos: acordeón de 3 lengüetas, caja vallenata, guacharaca y bajo (uno alegre de día y uno en menor para la noche). *Las canciones de Diomedes Díaz o de otros artistas tienen derechos de autor, por eso no van incluidas; esta música es propia y del mismo estilo.*
- **Saltos realistas:** raspón del tenis + el "¡jah!" del aliento + la ropa, y un golpe al caer.
- Pasos en el andén, latidos, jadeo cuando te cansas, el pito del agente, el bramido del toro, el lamento de La Llorona y el golpe del susto.

---

## 🚀 Probarlo en tu PC (local)

```bash
bash scripts/iniciar.sh
```

El script crea el entorno de Python, instala lo necesario, prende el servidor y abre el juego.

- **En el PC:** http://localhost:8000
- **Celulares:** escanean el QR. Deben estar en **la misma red WiFi** que el PC.

> 💡 Si el celular no conecta, puede que el firewall del PC esté bloqueando el puerto 8000. En Linux: `sudo ufw allow 8000` (si usas ufw).

## 🌐 Publicarlo gratis en Render

1. Sube este proyecto a un repositorio de GitHub.
2. Entra a [render.com](https://render.com) → **New → Blueprint** → elige el repositorio.
3. Render lee el archivo `render.yaml` y lo publica solo, en el plan **gratis**.
4. Te da un link tipo `https://desafiando-patria-milagro.onrender.com`. Ahí el QR funciona **desde cualquier red** (datos móviles incluidos).

> ⏳ En el plan gratis, el servidor "se duerme" después de 15 minutos sin uso. La primera vez que alguien entra tarda unos 30 a 50 segundos en despertar.

---

## 🧩 Tecnologías

| Lenguaje | Dónde | Para qué |
|---|---|---|
| **JavaScript** | `juego/js/` | El juego: Three.js (3D), modos, física, IA de los perseguidores, HUD |
| **Python + FastAPI** | `servidor/main.py` | Servidor de salas por **WebSockets**: conecta los celulares con la pantalla |
| **Python + NumPy** | `scripts/generar_sonidos.py` | **Vallenato y cumbia originales** (acordeón, caja, guacharaca, tambores, gaita) y más de 30 efectos, todos sintetizados |
| **HTML5 / CSS3** | `juego/` | Portada, sala con QR, HUD y el control del celular |
| **YAML** | `render.yaml` | Despliegue gratis en Render |
| **Bash** | `scripts/iniciar.sh` | Prender todo con un comando |

## 📁 Estructura

```
servidor/main.py              ← salas y WebSockets
juego/
├── index.html                ← pantalla (PC/TV)
├── control.html              ← control del celular
├── css/                      ← estilos.css · control.css
├── audio/*.mp3               ← generados con Python
└── js/
    ├── main.js               ← portada → sala → juego → resultados
    ├── motor.js · hud.js · audio.js · entrada.js · red.js · control.js
    ├── motor.js              ← pantalla dividida (1 a 4 cámaras)
    ├── entrada.js            ← control tipo Xbox: celular, mando real o teclado+mouse
    ├── fp/jugadorFP.js       ← primera persona: correr, saltar, agacharse, linterna
    ├── fp/ia.js              ← IA de los perseguidores (A*, vista, oído, embestida…)
    ├── modos/escape.js       ← Escape en Bogotá
    ├── modos/carrera.js      ← Carrera por 5 ciudades
    └── mundo/
        ├── bogota.js         ← la ciudad: manzanas, plaza, parque, estación, lluvia
        ├── personajes.js     ← jugador + 8 perseguidores en 3D
        ├── objetos.js        ← busetas, chivas, huecos, arepas, tinto…
        ├── escenarios.js     ← las 5 ciudades de la carrera
        └── niveles.js        ← barrios, horas y quién persigue
```

## ✏️ Personalizar

- **Barrios, hora del día, cuántas arepas y quién persigue:** `juego/js/mundo/niveles.js`
- **Velocidad y vista de cada perseguidor:** `juego/js/fp/ia.js` (arriba, `TIPOS`)
- **Probar un nivel directo:** agrega `?nivel=4` a la dirección (sirve en los dos modos)
- **Textos de los pasacalles:** `juego/js/mundo/objetos.js`, busca `pasacalle`
- **Música:** edita `scripts/generar_sonidos.py` y vuelve a correrlo

---

<div align="center">

Juego de humor con **personajes ficticios** y leyendas del folclor colombiano.
No representa a ninguna persona real.

Hecho con 💛💙❤️ por **Yilder Rodriguez** · CodeFusion YD

</div>
