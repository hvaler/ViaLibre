/** Utilidades de texto y hora compartidas por las reglas. Funciones puras. */

/** Minúsculas, sin tildes ni signos, con los espacios compactados. «Madrid-Atocha Cercanías» → «madrid atocha cercanias». */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim();
}

/** «07:55», «7:55» o «07:55:00» → minutos desde medianoche. Admite horas ≥ 24 (servicio nocturno del GTFS). */
export function aMinutos(hora: string): number {
  const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/.exec(hora);
  if (!m) throw new Error(`Hora no válida: «${hora}»`);
  return Number(m[1]) * 60 + Number(m[2]);
}

/** 457 → «7:37». Sin cero inicial, como en la maqueta. */
export function aHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}

/** «C-4», «c4», «C4a» → «C4» (la línea comercial, sin la variante a/b). */
export function lineaBase(linea: string): string {
  const m = /^\s*c\s*-?\s*(\d+)/i.exec(linea);
  return m ? `C${m[1]}` : linea.trim().toUpperCase();
}

/** Lista legible en español: «a, b y c». */
export function enumerar(partes: string[]): string {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
}
