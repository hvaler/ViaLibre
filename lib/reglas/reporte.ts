/**
 * «Reportar incidencia» de la viajera: entra en Pulso · simulado. Sin datos personales. Lo no confirmado nunca cambia
 * una ruta a «accesible»: el reporte no toca el plan; solo IRIS (confirmado por el personal) puede cambiarlo.
 */
import { z } from "zod";
import { UMBRAL_PULSO } from "./pulso";

export const TIPOS_FALLO = ["Ascensor", "Escalera mecánica", "Tornos o paso sin escalones", "Acceso a la calle", "Otros"] as const;

export const EntradaReporte = z.object({
  stop_id: z.string().regex(/^\d{4,6}$/),
  tipo: z.enum(TIPOS_FALLO),
  elemento: z.string().trim().max(40),
  texto: z.string().trim().max(280, "Máximo 280 caracteres."),
  /** Reportes previos de viajeros del mismo elemento en esta demo. */
  previos: z.number().int().min(0).max(50),
  /** El personal ya lo confirmó en IRIS · simulado. */
  confirmadaIris: z.boolean(),
});
export type EntradaReporte = z.infer<typeof EntradaReporte>;

export const PENDIENTE = "Pulso · reportada por viajeros · pendiente de confirmar";
export const VERIFICADA = "Pulso · verificada";

/** Pendiente hasta 3 viajeros distintos o la confirmación del personal en IRIS. */
export function estadoReporte(viajeros: number, confirmadaIris: boolean): { verificada: boolean; etiqueta: string } {
  const verificada = confirmadaIris || viajeros >= UMBRAL_PULSO;
  return { verificada, etiqueta: verificada ? VERIFICADA : PENDIENTE };
}
