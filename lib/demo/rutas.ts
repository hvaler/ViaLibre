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
