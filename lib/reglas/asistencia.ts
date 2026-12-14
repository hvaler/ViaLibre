/**
 * Solicitud de asistencia a Renfe Atendo · simulado. Vía Libre no envía nada a Renfe: prepara la solicitud,
 * la comprueba y muestra el acuse. Nunca promete la asistencia: Atendo confirma si hay personal disponible.
 */
export const TIPOS_AYUDA = [
  "Silla de ruedas: acompañamiento y rampa al tren",
  "Acompañamiento",
  "Rampa de acceso al tren",
  "Ayuda para persona con discapacidad visual",
] as const;
export type TipoAyuda = (typeof TIPOS_AYUDA)[number];

export const PUNTOS_ENCUENTRO = ["Andén de llegada", "Vestíbulo o punto de atención", "Acceso desde la calle"] as const;
export type PuntoEncuentro = (typeof PUNTOS_ENCUENTRO)[number];

export type SolicitudAsistencia = { estacion: string; tipo: TipoAyuda; punto: PuntoEncuentro; tren: string; hora: string };

export const ACUSE_ATENDO = "Solicitud enviada a Renfe Atendo · simulado. Te confirmaremos si hay personal disponible.";

/** Errores de la solicitud, por campo; vacío si se puede enviar. */
export function comprobarSolicitud(s: Partial<SolicitudAsistencia>): Partial<Record<keyof SolicitudAsistencia, string>> {
  const e: Partial<Record<keyof SolicitudAsistencia, string>> = {};
  if (!s.estacion?.trim()) e.estacion = "Escribe la estación.";
  if (!s.tipo || !TIPOS_AYUDA.includes(s.tipo)) e.tipo = "Elige el tipo de ayuda.";
  if (!s.punto || !PUNTOS_ENCUENTRO.includes(s.punto)) e.punto = "Elige el punto de encuentro.";
  if (!s.tren?.trim()) e.tren = "Escribe el tren.";
  if (!s.hora || !/^\d{1,2}:\d{2}$/.test(s.hora.trim())) e.hora = "Escribe la hora como 7:55.";
  return e;
}

/** Resumen de la solicitud enviada, para el acuse. */
export function resumenSolicitud(s: SolicitudAsistencia): string {
  return `${s.tipo} · ${s.estacion} · ${s.punto} · tren ${s.tren} de las ${s.hora}`;
}

/** «Si Sol también falla» → «Sol». */
export function estacionDeFalla(tab: string | undefined | null): string | null {
  const m = tab?.match(/^Si (.+?) también falla/);
  return m ? m[1]! : null;
}
