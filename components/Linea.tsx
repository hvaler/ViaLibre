"use client";

import { useDemo } from "./Demo";

/** Distintivo de línea: texto del color indicado sobre el color de la línea (nunca solo color: lleva su nombre). */
export function Linea({ id }: { id: string }) {
  const { lineas } = useDemo();
  const l = lineas.find((x) => x.id === id);
  return (
    <span className="ln" style={{ background: l?.color ?? "#40474E", color: l?.texto ?? "#FFFFFF" }}>
      {id}
    </span>
  );
}
