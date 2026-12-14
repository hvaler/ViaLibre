/**
 * Esquemas de los agregados que publica el notebook M2 en `datos-publicos/`.
 * Solo se validan los campos que se pintan; el resto se ignora. Si un fichero no cumple, se trata como ausente.
 */
import { z } from "zod";

const Fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);

export const Resumen = z.object({
  generado: Fecha,
  fuentes: z.object({ incidencias: z.string(), gtfsrt: z.string().optional() }),
  incidencias_total: z.number().int(),
  elevadores: z.object({
    total: z.number().int(),
    por_subcategoria: z.record(z.string(), z.number().int()),
  }),
  duracion_negocio_cero: z.object({
    incidencias: z.number().int(),
    con_0_segundos: z.number().int(),
    pct_0_segundos: z.number(),
    real_mediana_h: z.number(),
  }),
  duracion_real: z.object({
    filtro: z.string(),
    ascensor: z.object({ n: z.number(), mediana_h: z.number() }),
  }),
  caso_marta: z.object({
    numero: z.string(),
    ci: z.string(),
    creado: Fecha,
    resuelto: Fecha,
    duracion_real_dias: z.number(),
  }),
});
export type Resumen = z.infer<typeof Resumen>;

export const Prioridad = z.object({
  cifras_pitch: z.object({
    definicion: z.string(),
    averias_sin_escalones_madrid: z.number().int(),
    registradas_moderado: z.number().int(),
    alto_con_regla_via_libre: z.number().int(),
  }),
  critica_piloto: z
    .object({
      filtro: z.string(),
      sin_acceso: z.number().int(),
      registradas_moderado: z.number().int(),
      en_hora_punta: z.number().int(),
      repetidas_7_dias: z.number().int(),
      criticas: z.number().int(),
      altas: z.number().int(),
    })
    .optional(),
});
export type Prioridad = z.infer<typeof Prioridad>;

const Tren = z.object({
  "tren habitual": z.string(),
  "llega Atocha": z.string(),
  "llega Sol": z.string(),
  "vuelve en": z.string(),
  "llega Atocha con alternativa": z.string(),
  "minutos de más": z.number().int(),
});
export const TrayectoMarta = z.object({
  dia: z.string(),
  fuente: z.string(),
  trenes: z.array(Tren),
  tren_755: Tren.optional(),
});
export type TrayectoMarta = z.infer<typeof TrayectoMarta>;
export type TrenMarta = z.infer<typeof Tren>;

export const AvisosHoy = z.object({
  fecha_feed: Fecha,
  origen: z.string(),
  avisos_ascensores_escaleras: z.number().int(),
  sin_estacion: z.number().int(),
  madrid: z.number().int(),
  formatos_distintos: z.number().int(),
});
export type AvisosHoy = z.infer<typeof AvisosHoy>;

/** Una fila de `ascensores-por-estacion.csv` (averías de noviembre por subcategoría). */
export const FilaEstacion = z.object({
  estacion: z.string(),
  stop_id: z.string(),
  Ascensor: z.coerce.number().int(),
  "Escaleras mecánicas": z.coerce.number().int(),
  Plataforma: z.coerce.number().int().default(0),
  "Rampa móvil": z.coerce.number().int().default(0),
  Montaambulancia: z.coerce.number().int().default(0),
});
export type FilaEstacion = z.infer<typeof FilaEstacion>;

/** Lo que ve la pantalla 8. Cada parte es `null` si su fichero falta o no es válido. */
export interface Analisis {
  resumen: Resumen | null;
  prioridad: Prioridad | null;
  estaciones: FilaEstacion[] | null;
  avisos: AvisosHoy | null;
  trayecto: TrayectoMarta | null;
}
