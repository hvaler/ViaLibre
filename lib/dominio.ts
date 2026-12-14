/**
 * Tipos del dominio de M3 (lógica real). Se exportan también desde `lib/tipos.ts` como `dominio`, porque allí
 * los nombres `Averia`, `Comprobacion`, `Trayecto`, `Plan` y `Aviso` ya los usan las pantallas de la maqueta.
 */
import { z } from "zod";

export const NO_DICHO = "no_dicho" as const;

export const SUBCATEGORIAS = ["Ascensor", "Escaleras mecánicas", "Plataforma", "Rampa móvil", "Montaambulancia"] as const;

/** Confianza del modelo, de 0 a 1, para un campo. */
const Confianza = z.number().min(0).max(1);

/**
 * Lo que el modelo propone a partir de la transcripción. Todos los campos son obligatorios (modo estricto): lo que
 * la llamada no dice va como `"no_dicho"`.
 */
export const CamposLlamada = z.object({
  tipo_llamada: z.enum(["apertura", "cierre"]),
  estacion: z.string(),
  elemento: z.string(),
  anden: z.string(),
  subcategoria: z.enum([...SUBCATEGORIAS, NO_DICHO]),
  estado: z.string(),
  personas_dentro: z.enum(["si", "no", NO_DICHO]),
  confianza: z.object({
    tipo_llamada: Confianza,
    estacion: Confianza,
    elemento: Confianza,
    anden: Confianza,
    subcategoria: Confianza,
    estado: Confianza,
    personas_dentro: Confianza,
  }),
});
export type CamposLlamada = z.infer<typeof CamposLlamada>;
export type CampoLlamada = keyof CamposLlamada["confianza"];

export const EstadoComprobacion = z.enum(["ok", "duda", "error"]);

/** Resultado de comprobar un campo. Lo que sale `duda` se pregunta al operador; `error` impide registrar. */
export const Comprobacion = z.object({
  campo: z.string(),
  estado: EstadoComprobacion,
  mensaje: z.string(),
  /** Valor que la regla da por bueno (por ejemplo, el código del inventario). */
  valor: z.string().optional(),
  opciones: z.array(z.string()).optional(),
  /** El dato sale de un supuesto (sin plano oficial). */
  supuesto: z.boolean().optional(),
});
export type Comprobacion = z.infer<typeof Comprobacion>;

export const Efecto = z.object({
  stop_id: z.string(),
  /** Andenes que se quedan sin camino sin escalones entre la calle y el andén. */
  andenes_sin_acceso: z.array(z.object({ id: z.string(), nombre: z.string() })),
  /** Elementos que siguen funcionando en la estación. */
  funcionan: z.array(z.string()),
  supuesto: z.boolean(),
  mensaje: z.string(),
});
export type Efecto = z.infer<typeof Efecto>;

export const PrioridadCalculada = z.object({
  /** Tipología de prioridad de IRIS. */
  valor: z.enum(["1 - Crítico", "2 - Alto", "3 - Moderado"]),
  motivos: z.array(z.string()),
  regla: z.string(),
  /** La regla en una línea, para la pantalla: «Andén sin acceso → Alto · hora punta → Crítico». */
  corto: z.string(),
  /** El mismo equipo se repite en 7 días: hay que avisar a mantenimiento. */
  mantenimiento: z.boolean(),
});
export type PrioridadCalculada = z.infer<typeof PrioridadCalculada>;

/** Avería registrada en IRIS (simulado) tras la confirmación del operador. */
export const Averia = z.object({
  id: z.string(),
  stop_id: z.string(),
  estacion: z.string(),
  elemento: z.string(),
  tipo: z.enum(SUBCATEGORIAS),
  anden: z.string().nullable(),
  estado_texto: z.string(),
  personas_dentro: z.enum(["si", "no", NO_DICHO]),
  prioridad: PrioridadCalculada,
  efecto: Efecto,
  /** ISO 8601. */
  abierta_en: z.string(),
  actualizada_en: z.string(),
  cerrada_en: z.string().nullable(),
  llamadas: z.number().int().min(1),
  registro: z.literal("IRIS · simulado"),
});
export type Averia = z.infer<typeof Averia>;

export const EstadoAveria = z.enum(["abierta", "requiere_revision", "cerrada"]);
export type EstadoAveria = z.infer<typeof EstadoAveria>;

/** Trayecto guardado por una persona usuaria (ficticio en la demo). */
export const Trayecto = z.object({
  id: z.string(),
  nombre: z.string(),
  origen: z.string(),
  destino: z.string(),
  linea: z.string(),
  /** Hora de salida del tren («7:55»). */
  sale: z.string().optional(),
  sale_de_casa: z.string().optional(),
  perfil: z.enum(["sin escalones", "evito escaleras"]),
  /** Vía de llegada si se sabe sin el horario (8). El andén se busca por su número en `vias`. Si falta, se deduce del tren y del modelo. */
  via_llegada: z.number().int().optional(),
  /** Qué necesita (columna «Necesita» de la pantalla 3). Si falta, se deduce del perfil. */
  necesita: z.array(z.enum(["sin escalones", "avisos por voz", "avisos visuales", "evita escaleras"])).optional(),
  ficticio: z.literal(true),
});
export type Trayecto = z.infer<typeof Trayecto>;

export const TramoPlan = z.object({
  linea: z.string(),
  viaje: z.string(),
  desde: z.string(),
  sale: z.string(),
  hasta: z.string(),
  llega: z.string(),
  accesible: z.boolean().nullable(),
  anden_llegada: z.string().nullable(),
  via_llegada: z.number().int().nullable(),
});
export type TramoPlan = z.infer<typeof TramoPlan>;

export const Plan = z.object({
  tipo: z.enum(["sin_cambios", "dentro_de_la_estacion", "otro_tren", "estacion_cercana", "solo_asistencia"]),
  pasos: z.array(z.string()),
  /** Hora de llegada del plan («8:37») o `null` si no hay plan con tren. */
  llegada: z.string().nullable(),
  llegada_a: z.string().nullable(),
  tramos: z.array(TramoPlan),
  descartes: z.array(z.string()),
  asistencia: z.literal("Pedir asistencia"),
  avisos: z.array(z.string()),
  supuesto: z.string().optional(),
  /** Qué datos usa el plan y de cuándo. Lo no confirmado lleva «sin confirmar» y nunca se presenta como accesible. */
  datos: z.array(z.object({ texto: z.string(), confirmado: z.boolean() })).optional(),
});
export type Plan = z.infer<typeof Plan>;

export const Llegare = z.object({
  llegada: z.string().nullable(),
  habitual: z.string().nullable(),
  minutos_de_mas: z.number().int().nullable(),
  retraso_min: z.number().int(),
  texto: z.string(),
});
export type Llegare = z.infer<typeof Llegare>;

/** Aviso a una persona usuaria por una avería. Uno por avería y trayecto. */
export const Aviso = z.object({
  averia_id: z.string(),
  trayecto_id: z.string(),
  perfil: Trayecto.shape.perfil,
  hora: z.string(),
  motivo: z.string(),
  tipo: z.enum(["averia", "via_libre"]),
});
export type Aviso = z.infer<typeof Aviso>;

/** Aviso oficial de Renfe (GTFS-RT `alerts.json`) sobre un ascensor o una escalera. */
export const AvisoOficial = z.object({
  id: z.string(),
  stop_id: z.string().nullable(),
  texto: z.string(),
  inicio: z.string().nullable(),
  url: z.string(),
});
export type AvisoOficial = z.infer<typeof AvisoOficial>;
