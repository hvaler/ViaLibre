/**
 * Tipos de la demo enganchada (M3b): lo que las pantallas reciben de las acciones del servidor y el estado que
 * guarda la pestaña. Sin dependencias de servidor: lo importan cliente y servidor.
 */
import { z } from "zod";
import { Averia as AveriaDominio, Aviso as AvisoDominio } from "@/lib/dominio";
import type { Comprobacion, Escenario, Plan as PlanUI, Texto } from "@/lib/tipos";
import type { EsquemaEstacion } from "@/lib/reglas/esquema";

export const Hora = z.string().regex(/^\d{1,2}:\d{2}$/, "Hora en formato H:MM");

/** Alta de la viajera: lo único que se guarda (en la demo, solo en esta pestaña). */
export const NECESIDADES = ["sin escalones", "evito escaleras", "avisos por voz", "avisos visuales", "lectura fácil"] as const;
export type Necesidad = (typeof NECESIDADES)[number];

export const Alta = z.object({
  perfil: z.enum(["sin escalones", "evito escaleras"]),
  origen: z.string().regex(/^\d{4,6}$/),
  destino: z.string().regex(/^\d{4,6}$/),
  linea: z.string().regex(/^C-\d{1,2}[a-z]?$/),
  sale: Hora,
  sale_de_casa: Hora,
  /** Lo que marca en el alta. Los avisos usan el perfil (sin escalones o evito escaleras); el resto se guarda y se muestra. */
  necesidades: z.array(z.enum(NECESIDADES)).max(5).optional(),
  /** Por dónde quiere el aviso. WhatsApp es simulado: no se pide ni se guarda ningún número. */
  canal: z.enum(["app", "whatsapp"]).optional(),
  consentimiento: z.literal(true, { error: "Hace falta tu consentimiento para guardar el trayecto." }),
});
export type Alta = z.infer<typeof Alta>;

/** Una avería de la sesión de demo: la registrada en IRIS · simulado y sus avisos, o una previa del escenario. */
export const AveriaDemo = z.object({
  averia: AveriaDominio,
  avisos: z.array(AvisoDominio).max(50),
  hora: Hora,
  cerrada: Hora.nullable(),
  /** «Registrada en el escenario A a las 7:41»: avería de partida del escenario, no registrada en esta sesión. */
  previa: z.string().nullable(),
});
export type AveriaDemo = z.infer<typeof AveriaDemo>;

export type Origen = "modelo" | "respuesta guardada" | "reglas";

/** Fila de «Campos propuestos y comprobaciones» (la de la maqueta, con `duda` y `error`). */
export type Fila = Comprobacion & { clave?: string };

export interface Pregunta {
  campo: string;
  texto: string;
  motivo: string;
  opciones: { etiqueta: string; valor: string; texto: string; bloquea?: boolean }[];
}

export interface PrioridadVista { valor: string; regla: string }

export interface VistaClasificacion {
  tipo: "apertura" | "ya_existe" | "cierre";
  origen: Origen;
  /** Por qué no respondió el modelo (si no respondió). */
  aviso: string | null;
  modelo: string;
  transcripcion: Texto;
  titulo: string;
  estacion: string;
  filas: Fila[];
  preguntas: Pregunta[];
  /** Prioridad según la respuesta a «¿hay alguien dentro?» (o la que diga la llamada). */
  prioridad: { si: PrioridadVista; no: PrioridadVista; dicho: "si" | "no" | null };
  errores: string[];
  registrable: { stop_id: string; elemento: string; estado: string; anden: string | null } | null;
  cierre: { averia_id: string | null; propuesta: string; detalle: string; estado: "ok" | "duda" | "error"; mensaje: string } | null;
}

export interface VistaRegistro {
  demo: AveriaDemo;
  viajeros: Escenario["viajeros"];
  origen: "api" | "respuesta guardada";
  aviso: string | null;
}

export interface VistaCierre {
  id: string;
  hora: string;
  avisados: number;
  mensaje: string;
  origen: "api" | "respuesta guardada";
  aviso: string | null;
}

export interface VistaViajera {
  estado: "sin_avisos" | "avisada" | "via_libre";
  /** Aviso programado que aún no ha llegado («Te avisaremos a las 7:53»). */
  proximo: string | null;
  viajera: Escenario["viajera"];
  plan: PlanUI & { tipo: string; tabFalla: string | null; datos: { texto: string; confirmado: boolean }[] };
  esquemas: EsquemaEstacion[];
  fuentes: string;
  origen: "directo" | "respuesta guardada";
}

/** Trenes para el alta: por par origen-destino, los de la mañana. */
export interface OpcionesAlta {
  estaciones: { stop_id: string; nombre: string }[];
  destinos: { stop_id: string; nombre: string }[];
  trenes: Record<string, { sale: string; linea: string; accesible: boolean | null; llega: string }[]>;
}

/** Lo que el servidor deja calculado con la respuesta guardada, para que la demo funcione sin red. */
export interface Instantanea {
  clasificacion: VistaClasificacion;
  registro: VistaRegistro;
  cierreClasificacion: VistaClasificacion;
  cierre: VistaCierre;
  previas: AveriaDemo[];
  /** La viajera de la demo (alta por defecto del escenario): antes del aviso, avisada y tras el cierre. */
  viajera: { antes: VistaViajera; avisada: VistaViajera; cerrada: VistaViajera };
}

export type Resultado<T> = { ok: true; dato: T } | { ok: false; error: string };

/** Alta precargada de la demo: Parla → Atocha, C-4 de las 7:55, sale de casa a las 7:45 (perfil del escenario). */
export function altaPorDefecto(perfil: Alta["perfil"] = "sin escalones"): Alta {
  return { perfil, origen: "37012", destino: "18000", linea: "C-4", sale: "7:55", sale_de_casa: "7:45", consentimiento: true };
}
