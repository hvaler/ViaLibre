/**
 * Flujos de la API propia. El modelo propone, las reglas deciden y la persona confirma: `clasificar` no registra
 * nada; `registrar` y `cerrar` exigen `confirmado: true` del operador y vuelven a comprobar con las reglas.
 */
import { z } from "zod";
import { Averia as AveriaEsquema, Aviso as AvisoEsquema, type Averia, type Aviso, type AvisoOficial, NO_DICHO, SUBCATEGORIAS } from "../dominio";
import { crtm, ATRIBUCION_CRTM } from "../fuentes/crtm";
import { avisosOficiales, retrasos } from "../fuentes/gtfsrt";
import { clasificarLlamada, LONGITUD_MAXIMA } from "../modelo/clasificar";
import { averiaACerrar, comprobarAveria, efecto, estadoAveria, prioridad, repetidaEnSieteDias, type Momento } from "../reglas/averias";
import { andenesAccesibles } from "../reglas/averias";
import { elementoDeAviso, llegare, planAlternativo, trenHabitual } from "../reglas/plan";
import { aHora, aMinutos } from "../reglas/texto";
import { viajerosAfectados } from "../reglas/viajeros";
import { enMadrid } from "../fuentes/comun";
import { datos, iris, IRIS, respuestasGuardadas, SESION_API, trayectos } from "./contexto";

export const ATRIBUCIONES = {
  renfe: "Origen de los datos: Renfe Operadora (CC BY 4.0)",
  crtm: ATRIBUCION_CRTM,
  osm: "© OpenStreetMap (ODbL)",
} as const;

export const HoraDemo = z.string().regex(/^\d{1,2}:\d{2}$/, "Hora en formato H:MM");
/** Sesión de la demo: cada pestaña tiene su propio IRIS · simulado. */
export const Sesion = z.string().regex(/^[a-z0-9-]{1,64}$/, "Sesión con letras minúsculas, números y guiones").default(SESION_API);

/** Minutos «ahora» (hora de Madrid) o la hora del reloj de la demo si se pasa. */
function minutosAhora(hora?: string): number {
  return hora ? aMinutos(hora) : enMadrid().minutos;
}

/** Momento de la avería para la regla de prioridad: día de la semana de hoy (Madrid) y la hora (la de la demo si se pasa). */
export function momentoDe(hora?: string): Momento {
  const { fecha } = enMadrid();
  return { diaSemana: new Date(`${fecha}T12:00:00Z`).getUTCDay(), minutos: minutosAhora(hora) };
}

/** Contexto de la regla de prioridad: hora punta y repetición del mismo equipo en los 7 días anteriores. */
export function contextoPrioridad(equipo: { stop_id: string; elemento: string } | null, hora: string | undefined, historial: Pick<Averia, "stop_id" | "elemento" | "abierta_en">[]) {
  return { momento: momentoDe(hora), repetida: equipo ? repetidaEnSieteDias(equipo, new Date(), historial) : false };
}

// ---------- Clasificar ----------

export const PeticionClasificar = z.object({
  transcripcion: z.string().trim().min(5, "La transcripción está vacía.").max(LONGITUD_MAXIMA, `Máximo ${LONGITUD_MAXIMA} caracteres.`),
});

export async function clasificar(transcripcion: string, opciones: { abiertas?: Averia[]; entorno?: Record<string, string | undefined>; hora?: string; historial?: Averia[] } = {}) {
  const { horario, modelo, inventario } = datos();
  const c = await clasificarLlamada(transcripcion, { guardadas: respuestasGuardadas(), ...(opciones.entorno ? { entorno: opciones.entorno } : {}) });
  const abiertas = opciones.abiertas ?? iris.abiertas();
  const base = { campos: c.campos, origen: c.origen, modelo: c.modelo, aviso_modelo: c.aviso, registrado: false, nota: "Propuesta: nada se registra, se avisa ni se cierra sin la confirmación del operador." };

  if (c.campos.tipo_llamada === "cierre") {
    const cierre = averiaACerrar(c.campos, horario, inventario, abiertas);
    return { ...base, propuesta: { tipo: "cierre" as const, ...cierre }, comprobaciones: [], preguntas: cierre.estado === "ok" ? [] : [{ campo: "averia", estado: cierre.estado, mensaje: cierre.mensaje, opciones: cierre.opciones }] };
  }
  const r = comprobarAveria(c.campos, horario, inventario, abiertas);
  const ef = r.stop_id && r.elemento ? efecto({ stop_id: r.stop_id, elemento: r.elemento.codigo }, modelo, abiertas) : null;
  const equipo = r.stop_id && r.elemento ? { stop_id: r.stop_id, elemento: r.elemento.codigo } : null;
  const prio = ef ? prioridad(c.campos, ef, contextoPrioridad(equipo, opciones.hora, opciones.historial ?? iris.todas().filter((a) => iris.sesionDe(a.id) === SESION_API))) : null;
  return {
    ...base,
    propuesta: {
      tipo: r.duplicada_de ? ("ya_existe" as const) : ("apertura" as const),
      stop_id: r.stop_id,
      elemento: r.elemento?.codigo ?? null,
      duplicada_de: r.duplicada_de,
    },
    comprobaciones: r.comprobaciones,
    efecto: ef,
    prioridad: prio,
    preguntas: r.comprobaciones.filter((x) => x.estado === "duda"),
    puede_registrar: !r.comprobaciones.some((x) => x.estado === "error"),
  };
}

// ---------- Registrar ----------

export const PeticionRegistrar = z.object({
  confirmado: z.literal(true, { error: "El operador tiene que confirmar (confirmado: true)." }),
  stop_id: z.string().min(1),
  elemento: z.string().min(1),
  personas_dentro: z.enum(["si", "no", NO_DICHO]),
  estado: z.string().max(200).default(NO_DICHO),
  anden: z.string().max(60).optional(),
  /** Hora del reloj de la demo para calcular cuándo sale cada aviso. */
  hora: HoraDemo.optional(),
  sesion: Sesion,
});

export function registrar(p: z.infer<typeof PeticionRegistrar>): { status: number; cuerpo: unknown } {
  const { modelo, inventario } = datos();
  const el = inventario.find((e) => e.stop_id === p.stop_id && e.codigo === p.elemento);
  if (!el) return { status: 422, cuerpo: { error: `${p.elemento} no está en el inventario de la estación ${p.stop_id}.` } };
  const previa = iris.abiertas(p.sesion).find((a) => a.stop_id === p.stop_id && a.elemento === p.elemento);
  if (previa) {
    const sumada = { ...previa, llamadas: previa.llamadas + 1, actualizada_en: new Date().toISOString() };
    iris.guardar(sumada, p.sesion);
    return { status: 409, cuerpo: { error: `Ya hay una avería abierta de ${p.elemento}: la llamada se suma a ella, no se crea otra.`, averia: sumada } };
  }
  const ef = efecto({ stop_id: p.stop_id, elemento: p.elemento }, modelo, iris.abiertas(p.sesion));
  const historial = iris.todas().filter((a) => iris.sesionDe(a.id) === p.sesion);
  const prio = prioridad({ personas_dentro: p.personas_dentro, estado: p.estado }, ef, contextoPrioridad({ stop_id: p.stop_id, elemento: p.elemento }, p.hora, historial));
  const ahora = new Date().toISOString();
  const averia: Averia = {
    id: iris.nuevoId(), stop_id: p.stop_id, estacion: el.estacion, elemento: p.elemento, tipo: el.tipo as (typeof SUBCATEGORIAS)[number],
    anden: p.anden ?? null, estado_texto: p.estado, personas_dentro: p.personas_dentro, prioridad: prio, efecto: ef,
    abierta_en: ahora, actualizada_en: ahora, cerrada_en: null, llamadas: 1, registro: IRIS,
  };
  iris.guardar(averia, p.sesion);
  const avisos = viajerosAfectados({ ...averia, conecta: el.conecta }, trayectos(), minutosAhora(p.hora), iris.yaAvisados());
  iris.avisar(avisos);
  return { status: 201, cuerpo: { averia, avisos, registro: IRIS } };
}

// ---------- Cerrar ----------

export const PeticionCerrar = z.object({
  confirmado: z.literal(true, { error: "El operador tiene que confirmar el cierre (confirmado: true)." }),
  hora: HoraDemo.optional(),
  sesion: Sesion,
  /**
   * IRIS · simulado vive en la memoria de cada instancia: si la instancia que recibe el cierre no tiene la avería
   * (otra instancia, reinicio), la demo aporta su copia y sus avisos para poder cerrarla.
   */
  copia: z.object({ averia: AveriaEsquema, avisos: z.array(AvisoEsquema).max(50) }).optional(),
});

export function cerrar(id: string, p: z.infer<typeof PeticionCerrar>): { status: number; cuerpo: unknown } {
  // La copia solo vale para sesiones de demo: nunca entra en las averías de la API.
  if (p.copia && p.sesion === SESION_API) return { status: 400, cuerpo: { error: "La copia solo se acepta en una sesión de demo." } };
  if (!iris.obtener(id) && p.copia && p.copia.averia.id === id) {
    iris.guardar(p.copia.averia, p.sesion);
    iris.avisar(p.copia.avisos.filter((x) => x.averia_id === id));
  }
  const a = iris.obtener(id);
  if (!a) return { status: 404, cuerpo: { error: `No hay ninguna avería ${id} en ${IRIS}.` } };
  if (iris.sesionDe(id) !== p.sesion) return { status: 404, cuerpo: { error: `No hay ninguna avería ${id} en esta sesión de ${IRIS}.` } };
  if (a.cerrada_en) return { status: 409, cuerpo: { error: `La avería ${id} ya está cerrada.`, averia: a } };
  // Avisos de la copia que esta instancia no tiene (los de «tu plan cambia» se calculan en la vista): también
  // reciben «vía libre». Solo de esta avería y una vez por trayecto.
  if (p.copia && p.copia.averia.id === id) {
    const ya = new Set(iris.avisos().filter((x) => x.averia_id === id && x.tipo === "averia").map((x) => x.trayecto_id));
    iris.avisar(p.copia.avisos.filter((x) => x.averia_id === id && x.tipo === "averia" && !ya.has(x.trayecto_id)).filter((x, i, l) => l.findIndex((y) => y.trayecto_id === x.trayecto_id) === i));
  }
  const ahora = new Date().toISOString();
  const cerrada = { ...a, cerrada_en: ahora, actualizada_en: ahora };
  iris.guardar(cerrada, p.sesion);
  const hora = aHora(minutosAhora(p.hora));
  const viaLibre: Aviso[] = iris.avisos().filter((x) => x.averia_id === id && x.tipo === "averia").map((x) => ({ ...x, hora, tipo: "via_libre", motivo: `Vía libre: ${a.elemento} de ${a.estacion} vuelve a funcionar.` }));
  iris.avisar(viaLibre);
  return { status: 200, cuerpo: { averia: cerrada, avisos: viaLibre, registro: IRIS } };
}

// ---------- Listados ----------

export function listarAverias() {
  const ahora = new Date();
  return { registro: IRIS, averias: iris.todas().map((a) => ({ ...a, estado: estadoAveria(a, ahora) })) };
}

export async function listarAvisos() {
  const oficiales = await avisosOficiales().catch((e: Error) => ({ dato: [] as AvisoOficial[], origen: "copia local" as const, fecha: null, motivo: e.message }));
  return {
    avisos_via_libre: iris.avisos(),
    oficiales: {
      etiqueta: "Aviso oficial ya publicado",
      enlace: "Ver aviso oficial",
      origen: oficiales.origen,
      fecha: oficiales.fecha,
      motivo: "motivo" in oficiales ? oficiales.motivo : undefined,
      avisos: oficiales.dato,
    },
    usuarios: "Usuarios ficticios",
    registro: IRIS,
  };
}

// ---------- Plan del trayecto ----------

export async function planDeTrayecto(id: string): Promise<{ status: number; cuerpo: unknown }> {
  const t = trayectos().find((x) => x.id === id);
  if (!t) return { status: 404, cuerpo: { error: `No hay ningún trayecto guardado «${id}».`, trayectos: trayectos().map((x) => x.id) } };
  const { horario, modelo } = datos();
  const [oficiales, rt] = await Promise.all([
    avisosOficiales().catch(() => null),
    retrasos().catch(() => null),
  ]);
  const plan = planAlternativo(t, iris.abiertas(), horario, modelo, oficiales?.dato ?? [], { irisConsultado: aHora(minutosAhora()) });
  const habitual = trenHabitual(t, horario);
  const ll = llegare(plan, habitual ? { viaje: habitual.viaje.id, llega: aHora(habitual.llega) } : null, rt?.dato ?? {});
  return {
    status: 200,
    cuerpo: {
      trayecto: t, plan, llegare: ll,
      datos: {
        horario: `${horario.fuente}, ${horario.fecha}`,
        avisos_oficiales: oficiales ? { origen: oficiales.origen, fecha: oficiales.fecha } : "no disponibles",
        retrasos: rt ? { origen: rt.origen, fecha: rt.fecha } : "no disponibles",
      },
      usuarios: "Usuarios ficticios",
    },
  };
}

// ---------- Accesibilidad de una estación ----------

export async function accesibilidad(stopId: string): Promise<{ status: number; cuerpo: unknown }> {
  const { horario, modelo } = datos();
  const parada = horario.paradas[stopId];
  const c = crtm();
  const est = c.dato.estaciones.find((e) => e.stop_id === stopId);
  if (!parada && !est) return { status: 404, cuerpo: { error: `${stopId} no es una estación de Cercanías Madrid.` } };
  const m = modelo.estaciones.find((e) => e.stop_id === stopId);
  const oficiales = await avisosOficiales([stopId]).catch(() => null);
  const averiados = new Set([...iris.abiertas().filter((a) => a.stop_id === stopId).map((a) => a.elemento), ...(oficiales?.dato ?? []).map((a) => elementoDeAviso(a, modelo)).filter((x): x is string => Boolean(x))]);
  const accesibles = m ? andenesAccesibles(m, averiados) : null;
  return {
    status: 200,
    cuerpo: {
      stop_id: stopId,
      nombre: parada?.nombre ?? est?.nombre,
      gtfs: parada ? { wheelchair_boarding: parada.accesible, fuente: `${horario.fuente}, ${horario.fecha}` } : null,
      crtm: est ? { grado: est.grado, lineas: est.lineas, detalle: c.dato.detalle[stopId] ?? null, fecha: c.fecha, atribucion: ATRIBUCION_CRTM } : null,
      modelo: m
        ? {
            version: modelo.version,
            supuesto: "Supuesto: sin plano oficial (asignación de ascensores a andenes).",
            andenes: m.niveles.filter((n) => n.tipo === "anden").map((n) => ({ id: n.id, nombre: n.nombre, vias: n.vias ?? null, sin_escalones: accesibles!.has(n.id) })),
            ascensores: m.ascensores.map((a) => ({ id: a.id, conecta: a.conecta, funciona: !averiados.has(a.id) })),
          }
        : null,
      avisos_oficiales: oficiales ? { etiqueta: "Aviso oficial ya publicado", origen: oficiales.origen, fecha: oficiales.fecha, avisos: oficiales.dato } : null,
      atribuciones: ATRIBUCIONES,
    },
  };
}

// ---------- GTFS-RT Service Alerts ----------

const seg = (iso: string) => String(Math.floor(new Date(iso).getTime() / 1000));

/** Las averías confirmadas como GTFS-RT Service Alerts (JSON con los nombres de campo del feed de Renfe). */
export function feedAlertas() {
  return {
    header: { gtfsRealtimeVersion: "2.0", incrementality: "FULL_DATASET", timestamp: seg(new Date().toISOString()) },
    entity: iris.todas().map((a) => ({
      id: a.id,
      alert: {
        activePeriod: [{ start: seg(a.abierta_en), ...(a.cerrada_en ? { end: seg(a.cerrada_en) } : {}) }],
        informedEntity: [{ agencyId: "1071VC", stopId: a.stop_id }],
        cause: "TECHNICAL_PROBLEM",
        effect: "ACCESSIBILITY_ISSUE",
        headerText: { translation: [{ text: `${a.tipo} ${a.elemento} fuera de servicio · ${a.estacion}`, language: "es" }] },
        descriptionText: {
          translation: [{
            text: `${a.elemento} (${a.tipo.toLowerCase()}) de ${a.estacion} fuera de servicio. ${a.efecto.andenes_sin_acceso.length ? `Sin acceso sin escalones: ${a.efecto.andenes_sin_acceso.map((x) => x.nombre).join("; ")}.` : "Los andenes mantienen acceso sin escalones."}${a.cerrada_en ? " Resuelta." : ""}`,
            language: "es",
          }],
        },
      },
    })),
  };
}
