/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — niveles.js
   Datos de cada nivel: ciudad, colores, quién persigue, velocidad.
   (Aquí puedes cambiar casi todo el juego sin tocar la lógica.)
   ===================================================================== */

/* =====================================================================
   MODO ESCAPE EN BOGOTÁ (primera persona)
   estilo: candelaria | ladrillo | centro      hora: tarde | lluvia | atardecer | noche
   ===================================================================== */
export const NIVELES_ESCAPE = [
  {
    barrio: "La Candelaria",
    frase: "Recojan las arepas y lleguen a TransMilenio. ¡Los tombos patrullan! Con X les tiran espuma de carnaval.",
    estilo: "candelaria", hora: "tarde",
    tipos: ["policia", "agente", "perro"], arepas: 8, dificultad: 0,
    musica: "cumbia",
  },
  {
    barrio: "Chapinero bajo la lluvia",
    frase: "Llueve en Bogotá (raro, ¿no?). El cobrador del gota a gota anda en moto…",
    estilo: "ladrillo", hora: "lluvia",
    tipos: ["policia", "moto", "perro", "policia"], arepas: 10, dificultad: 1,
    musica: "salsa",
  },
  {
    barrio: "El Centro · ¡se soltaron los toros!",
    frase: "Dos toros sueltos por la Séptima. Cuando embisten van en línea recta: ¡esquívenlos!",
    estilo: "centro", hora: "atardecer",
    tipos: ["toro", "toro", "policia", "agente"], arepas: 10, dificultad: 1.5,
    musica: "porro",
  },
  {
    barrio: "La Candelaria de noche",
    frase: "Se oye un llanto en el empedrado… Prendan la linterna (LT), pero ella los verá.",
    estilo: "candelaria", hora: "noche",
    tipos: ["llorona", "patasola", "mohan", "perro"], arepas: 10, dificultad: 2,
    musica: "vallenato_noche",
  },
  {
    barrio: "El Centro a medianoche",
    frase: "El Sombrerón aparece detrás de ti. No te quedes quieto. ¡Última estación!",
    estilo: "centro", hora: "noche",
    tipos: ["sombreron", "llorona", "patasola", "toro", "mohan"], arepas: 12, dificultad: 3,
    musica: "cumbia_noche",
  },
];
