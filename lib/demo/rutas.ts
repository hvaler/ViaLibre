import type { Alta } from "./vista";

/** Canal del aviso. WhatsApp es simulado: no se pide ni se guarda ningún número de teléfono. */
export const CANALES = { app: "En la app", whatsapp: "Por WhatsApp · simulado" } as const;
export type Canal = keyof typeof CANALES;
export const NOTA_CANAL = "En la app real te pediríamos el número y tu consentimiento. En la demo el aviso se muestra aquí.";

export type RutaHabitual = { origen: string; destino: string; hora: string; linea: string; canal: string };

/** «Mis rutas habituales»: los trayectos guardados de la demo (usuarios ficticios), con origen, destino, hora y canal. */
export function rutasHabituales(altas: (Alta | null | undefined)[], nombre: (stopId: string) => string): RutaHabitual[] {
  return altas
    .filter((a): a is Alta => Boolean(a))
    .map((a) => ({ origen: nombre(a.origen), destino: nombre(a.destino), hora: a.sale, linea: a.linea, canal: CANALES[a.canal ?? "app"] }));
}

/** Búsqueda reciente de «Otra ruta sin escalones». */
export type Busqueda = { origen: string; destino: string; origenNombre: string; destinoNombre: string };
export const CLAVE_RECIENTES = "vl-recientes";
export const CLAVE_RUTAS = "vl-rutas";
export const CLAVE_ASISTENCIAS = "vl-asistencias";

/** Las últimas 5 búsquedas, la más nueva primero y sin repetir. */
export function anadirReciente(lista: Busqueda[], b: Busqueda, max = 5): Busqueda[] {
  return [b, ...lista.filter((x) => !(x.origen === b.origen && x.destino === b.destino))].slice(0, max);
}

/** «Hoy Vía Libre ha ayudado a N personas · simulado»: trayectos avisados (distintos) + asistencias simuladas. */
export function personasAyudadas(averias: { avisos: { trayecto_id: string }[] }[], asistencias: number): number {
  return new Set(averias.flatMap((a) => a.avisos.map((x) => x.trayecto_id))).size + Math.max(0, asistencias);
}

/** Lee una lista de `localStorage` sin romper si no hay almacenamiento o el JSON no vale. */
export function leerLista<T>(clave: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(clave) ?? "[]");
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
export function guardarLista<T>(clave: string, v: T[]): void {
  try {
    localStorage.setItem(clave, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
}
