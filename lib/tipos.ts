/**
 * Tipos de los datos que ven las pantallas de Vía Libre.
 *
 * La maqueta M1 los lee de `datos/demo/escenario-a.json`. M3 cambiará la fuente (adaptadores de `lib/fuentes/` y
 * reglas de `lib/reglas/`) sin tocar los componentes: basta con devolver un objeto que cumpla `Escenario`.
 * Cada esquema de zod valida los datos al cargarlos; el tipo de TypeScript sale del propio esquema.
 */
import { z } from "zod";

/** Trozo de texto con marcas: etiqueta de la IA, distintivo de línea o negrita. */
export const Trozo = z.object({
  t: z.string().optional(),
  /** Etiqueta que la IA ha puesto a este fragmento de la llamada («Estación», «Ascensor»…). */
  etiqueta: z.string().optional(),
  /** Identificador de línea (`C-3`, `C-4`…): se pinta como distintivo con su color. */
  linea: z.string().optional(),
  fuerte: z.boolean().optional(),
});
export type Trozo = z.infer<typeof Trozo>;
export const Texto = z.array(Trozo);
export type Texto = z.infer<typeof Texto>;

export const Linea = z.object({
  id: z.string(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i),
  texto: z.string().regex(/^#[0-9A-F]{6}$/i),
});
export type Linea = z.infer<typeof Linea>;

/** Hora del reloj de demo y paso del CAU que le corresponde. */
export const Hito = z.object({
  hora: z.string(),
  paso: z.number().int().min(1).max(4),
  evento: z.string(),
});
export type Hito = z.infer<typeof Hito>;

export const Llamada = z.object({
  hora: z.string(),
  quien: z.string(),
  estacion: z.string(),
  /** La llamada, en trozos: los que llevan `etiqueta` son lo que la IA ha entendido. */
  transcripcion: Texto,
});
export type Llamada = z.infer<typeof Llamada>;

/** Una fila de «Campos propuestos y comprobaciones». */
export const Comprobacion = z.object({
  campo: z.string(),
  propuesta: z.string(),
  comprobacion: z.string(),
  /** `ok`: comprobado con datos · `supuesto`: sin dato oficial · `regla`: lo fija la regla de prioridad. */
  tipo: z.enum(["ok", "supuesto", "regla", "duda", "error"]),
  confianza: z.string(),
});
export type Comprobacion = z.infer<typeof Comprobacion>;

export const Prioridad = z.object({ valor: z.string(), regla: z.string() });
export type Prioridad = z.infer<typeof Prioridad>;

export const Averia = z.object({
  ci: z.string(),
  estacion: z.string(),
  quien: z.string(),
  horaLlamada: z.string(),
  titulo: z.string(),
  comprobaciones: z.array(Comprobacion),
  pregunta: z.object({
    texto: z.string(),
    motivo: z.string(),
    respuestaNo: z.string(),
    respuestaSi: z.string(),
    textoNo: z.string(),
    textoSi: z.string(),
  }),
  prioridad: z.object({ sinPersonas: Prioridad, conPersonas: Prioridad }),
  registro: z.object({ sistema: z.string(), hora: z.string() }),
  cierre: z.object({
    hora: z.string(),
    quien: z.string(),
    frase: z.string(),
    propuesta: z.string(),
    detalle: z.string(),
    mensaje: z.string(),
    avisados: z.number().int(),
  }),
});
export type Averia = z.infer<typeof Averia>;

/** Estado del aviso de un trayecto guardado. */
export const Aviso = z.object({
  estado: z.enum(["avisada", "programado", "no"]),
  hora: z.string().optional(),
  texto: z.string(),
});
export type Aviso = z.infer<typeof Aviso>;

export const Trayecto = z.object({
  origen: z.string(),
  destino: z.string(),
  linea: z.string(),
  sale: z.string().optional(),
  necesidad: z.string().optional(),
  necesita: z.array(z.string()).optional(),
  plan: z.string().optional(),
  aviso: Aviso,
});
export type Trayecto = z.infer<typeof Trayecto>;

export const Elemento = z.object({
  nombre: z.string(),
  detalle: z.string(),
  detalleCerrada: z.string().optional(),
  estado: z.enum(["averia", "servicio"]),
  etiqueta: z.string(),
  /** La avería de la demo: cambia cuando el operador confirma el cierre. */
  esLaDeLaDemo: z.boolean(),
});
export type Elemento = z.infer<typeof Elemento>;

export const Estacion = z.object({
  nombre: z.string(),
  lat: z.number(),
  lon: z.number(),
  nota: z.string().optional(),
  ok: z.boolean().optional(),
});
export type Estacion = z.infer<typeof Estacion>;

export const Paso = z.object({ hora: z.string(), icono: z.string(), texto: Texto });
export type Paso = z.infer<typeof Paso>;

/** El plan alternativo de la viajera y su comprobación. */
export const Plan = z.object({
  resumen: Texto,
  llegada: z.string(),
  pasos: z.array(Paso),
  supuesto: z.string(),
  comprobado: z.string(),
  llegadaAnden: z.string(),
  mapa: z.object({
    descripcion: z.string(),
    estaciones: z.array(Estacion),
    tramos: z.array(z.object({ linea: z.string(), estilo: z.enum(["continua", "puntos"]), puntos: z.array(z.tuple([z.number(), z.number()])) })),
  }),
  siFalla: z.object({ etiqueta: z.string(), titulo: z.string(), texto: z.string(), boton: z.string() }),
});
export type Plan = z.infer<typeof Plan>;

export const Viajera = z.object({
  notificacion: z.object({ hora: z.string(), texto: z.string() }),
  trayecto: z.object({ origen: z.string(), destino: z.string(), linea: z.string(), sale: z.string(), saleDeCasa: z.string() }),
  respuestas: z.object({
    quePasa: Texto,
    queHacer: Texto,
    llegare: z.string(),
    retraso: z.string(),
    barras: z.object({ habitual: z.string(), hoySale: z.string(), hoyLlega: z.string(), etiquetaHabitual: z.string(), etiquetaHoy: z.string() }).nullable(),
  }),
  confirmacion: z.string(),
  voz: z.string(),
  asistencia: z.string(),
  avisoOficial: z.object({ titulo: z.string(), texto: z.string(), nota: z.string() }),
  viaLibre: z.object({ hora: z.string(), notificacion: z.string(), etiqueta: z.string(), titulo: z.string(), texto: z.string(), confirmacion: z.string() }),
});
export type Viajera = z.infer<typeof Viajera>;

export const Resultados = z.object({
  periodo: z.string(),
  cifras: z.array(z.object({ valor: z.string(), texto: Texto })),
  regla: z.object({ texto: Texto, fuente: z.string() }),
  barras: z.object({
    titulo: z.string(),
    subtitulo: z.string(),
    series: z.array(z.object({ id: z.string(), nombre: z.string(), corto: z.string() })),
    estaciones: z.array(z.object({ nombre: z.string(), valores: z.array(z.number().int()) })),
    nota: z.string(),
  }),
  hoy: z.array(z.object({ icono: z.string(), texto: Texto })),
  flujo: z.array(z.string()),
});
export type Resultados = z.infer<typeof Resultados>;

export const Escala = z.object({
  hoy: z.object({ subtitulo: z.string(), piezas: z.array(z.object({ nombre: z.string(), texto: z.string() })) }),
  red: z.object({
    etiqueta: z.string(),
    /** Quién detecta la avería: Pulso (viajeros) e IRIS (personal). */
    origenes: z.array(z.object({ nombre: z.string(), texto: z.string() })).optional(),
    fuentes: z.array(z.object({ nombre: z.string(), texto: z.string() })),
    nucleo: z.object({ nombre: z.string(), texto: z.string() }),
    salidas: z.array(z.object({ nombre: z.string(), texto: z.string() })),
    nota: z.string(),
  }),
  principios: z.array(z.object({ icono: z.string(), titulo: z.string(), texto: z.string() })),
});
export type Escala = z.infer<typeof Escala>;

export const Escenario = z.object({
  id: z.string(),
  descripcion: z.string(),
  pie: z.string(),
  lineas: z.array(Linea),
  reloj: z.array(Hito),
  llamada: Llamada,
  averia: Averia,
  viajeros: z.object({ afectados: z.string(), titulo: z.string(), lista: z.string(), destacado: z.object({ titulo: z.string(), texto: Texto }), trayectos: z.array(Trayecto), privacidad: z.string() }),
  elementos: z.object({ titulo: z.string(), lista: z.array(Elemento) }),
  historial: z.object({ etiqueta: z.string(), valor: z.string(), texto: z.string(), fuente: z.string() }),
  viajera: Viajera,
  plan: Plan,
  resultados: Resultados,
  escala: Escala,
});
export type Escenario = z.infer<typeof Escenario>;

/** Tipos del dominio de M3 (lógica real): `dominio.Averia`, `dominio.Plan`… Ver `lib/dominio.ts`. */
export * as dominio from "./dominio";
