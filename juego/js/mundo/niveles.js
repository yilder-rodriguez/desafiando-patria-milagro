/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — niveles.js
   Datos de cada nivel: ciudad, colores, quién persigue, velocidad.
   (Aquí puedes cambiar casi todo el juego sin tocar la lógica.)
   ===================================================================== */

export const NIVELES_CORREDOR = [
  {
    ciudad: "Bogotá",
    frase: "¡Arranca en la capital! Esquiva el trancón y los huecos.",
    persigue: "caos",
    tipos: ["agente", "perro"],
    cielo: ["#7d8ea6", "#c9d3de"], niebla: "#b8c4d2", nieblaDensidad: 0.018,
    suelo: "#3c3f45", anden: "#8d8f93",
    fachadas: ["#b5482f", "#9c3b2a", "#c9c0b0", "#8a7b6a", "#6f7c8a", "#d1a77a"],
    fondo: "montanas",          // Monserrate y los cerros orientales
    lluvia: true,
    velocidad: 13, meta: 900,
    obstaculos: ["buseta", "cono", "hueco", "valla", "pasacalle"],
  },
  {
    ciudad: "Medellín",
    frase: "¡La Eterna Primavera! Ojo con el cobrador del gota a gota.",
    persigue: "caos",
    tipos: ["moto", "perro"],
    cielo: ["#5fa8e8", "#f6d6a8"], niebla: "#e9d7b9", nieblaDensidad: 0.014,
    suelo: "#3a3a3f", anden: "#a7a29a",
    fachadas: ["#c0532f", "#a5432a", "#d47a3a", "#e3c08a", "#9b3d2c"],
    fondo: "metrocable",
    flores: true,
    velocidad: 15, meta: 1100,
    obstaculos: ["buseta", "cono", "carreta", "valla", "pasacalle", "silleta"],
  },
  {
    ciudad: "Eje Cafetero",
    frase: "Entre cafetales… algo se mueve. ¡Es la Patasola y el Mohán!",
    persigue: "leyendas",
    tipos: ["patasola", "mohan"],
    cielo: ["#5d8f6a", "#e5efc8"], niebla: "#cfe0b8", nieblaDensidad: 0.022,
    suelo: "#6b4a2e", anden: "#4f7a3a",
    fachadas: ["#f2f2f2", "#e23b4e", "#2f80ed", "#2fbf6b", "#ffd23f"],     // casas de colores del Quindío
    fondo: "palmas",
    velocidad: 16.5, meta: 1200,
    obstaculos: ["willys", "costal", "tronco", "valla", "pasacalle", "carreta"],
  },
  {
    ciudad: "Sincelejo · Corraleja",
    frase: "¡Se soltaron los toros! Corre como si fuera fiesta en 20 de enero.",
    persigue: "corraleja",
    tipos: ["toro"],
    cielo: ["#f39a4a", "#ffe2a8"], niebla: "#f7cf95", nieblaDensidad: 0.016,
    suelo: "#b4875a", anden: "#8a6a44",
    fachadas: ["#f6e7c9", "#e5a74a", "#3aa0a8", "#e86a5a", "#f4f4f4"],
    fondo: "palcos",
    confeti: true,
    velocidad: 18, meta: 1300,
    obstaculos: ["barril", "valla", "costal", "chiva", "pasacalle", "carreta"],
  },
  {
    ciudad: "Cartagena de noche",
    frase: "La ciudad amurallada… se oye un llanto. ¡Es La Llorona y El Sombrerón!",
    persigue: "leyendas",
    tipos: ["llorona", "sombreron"],
    cielo: ["#0b1030", "#2a1d4a"], niebla: "#1a1630", nieblaDensidad: 0.025,
    suelo: "#3b3630", anden: "#5c544a",
    fachadas: ["#f2c14e", "#e86a5a", "#3aa0a8", "#9b5de5", "#f4a261", "#2a9d8f"],
    fondo: "murallas",
    noche: true,
    velocidad: 20, meta: 1500,
    obstaculos: ["coche", "barril", "valla", "chiva", "pasacalle", "carreta"],
  },
];

/* modo pueblo: cada nivel trae perseguidores nuevos */
export const NIVELES_PUEBLO = [
  { titulo: "El pueblo despierta", tipos: ["perro", "agente"], arepas: 10, velocidad: 4.2, noche: false },
  { titulo: "Llegó el cobrador", tipos: ["moto", "perro", "agente"], arepas: 12, velocidad: 4.6, noche: false },
  { titulo: "¡Corraleja en la plaza!", tipos: ["toro", "toro"], arepas: 14, velocidad: 5.0, noche: false },
  { titulo: "Cae la tarde en el monte", tipos: ["patasola", "mohan", "perro"], arepas: 15, velocidad: 5.3, noche: false, tarde: true },
  { titulo: "La noche de las leyendas", tipos: ["llorona", "sombreron", "patasola", "toro"], arepas: 18, velocidad: 5.6, noche: true },
];

/* =====================================================================
   MODO ESCAPE EN BOGOTÁ (primera persona)
   estilo: candelaria | ladrillo | centro      hora: tarde | lluvia | atardecer | noche
   ===================================================================== */
export const NIVELES_ESCAPE = [
  {
    barrio: "La Candelaria",
    frase: "Recojan las arepas y lleguen a la estación de TransMilenio. ¡Ojo con el agente y el perro!",
    estilo: "candelaria", hora: "tarde",
    tipos: ["agente", "perro"], arepas: 6, dificultad: 0,
    musica: "vallenato",
  },
  {
    barrio: "Chapinero bajo la lluvia",
    frase: "Llueve en Bogotá (raro, ¿no?). El cobrador del gota a gota anda en moto…",
    estilo: "ladrillo", hora: "lluvia",
    tipos: ["agente", "moto", "perro"], arepas: 8, dificultad: 1,
    musica: "vallenato",
  },
  {
    barrio: "El Centro · ¡se soltaron los toros!",
    frase: "Dos toros sueltos por la Séptima. Cuando embisten van en línea recta: ¡esquívenlos!",
    estilo: "centro", hora: "atardecer",
    tipos: ["toro", "toro", "agente"], arepas: 8, dificultad: 1.5,
    musica: "vallenato",
  },
  {
    barrio: "La Candelaria de noche",
    frase: "Se oye un llanto en el empedrado… Prendan la linterna (LT), pero ella los verá.",
    estilo: "candelaria", hora: "noche",
    tipos: ["llorona", "patasola", "mohan"], arepas: 10, dificultad: 2,
    musica: "vallenato_noche",
  },
  {
    barrio: "El Centro a medianoche",
    frase: "El Sombrerón aparece detrás de ti. No te quedes quieto. ¡Última estación!",
    estilo: "centro", hora: "noche",
    tipos: ["sombreron", "llorona", "patasola", "toro"], arepas: 10, dificultad: 3,
    musica: "vallenato_noche",
  },
];
