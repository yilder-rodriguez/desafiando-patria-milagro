/* =====================================================================
   DESAFIANDO A LA PATRIA MILAGRO — liberar.js
   Suelta la memoria de la tarjeta de video de objetos que ya no se usan
   (perseguidores noqueados, carros, banderas, el bus…). Solo libera las
   GEOMETRÍAS: los materiales y texturas se comparten entre personajes y
   three.js los vuelve a subir solo si se necesitan.
   ===================================================================== */
export function liberar(...objetos) {
  for (const o of objetos) {
    if (!o) continue;
    o.parent?.remove(o);
    o.traverse?.((h) => h.geometry?.dispose());
  }
}
