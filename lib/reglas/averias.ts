/**
 * Reglas de la avería: `comprobarAveria`, `efecto`, `prioridad`, `estadoAveria` y el reconocimiento del cierre.
 * El modelo propone los campos; estas funciones deciden con datos; el operador confirma.
 */
import { type Averia, type CampoLlamada, type CamposLlamada, type Comprobacion, type Efecto, type EstadoAveria, NO_DICHO, type PrioridadCalculada } from "../dominio";
import { buscarElemento, buscarEstacion } from "./buscar";
import type { ElementoInventario, EstacionModelo, ModeloEstaciones } from "./estaciones";
import type { Horario } from "./horario";
import { enumerar, normalizar } from "./texto";

/** Por debajo de esta confianza del modelo, el campo se pregunta. */
export const CONFIANZA_MINIMA = 0.6;

const dicho = (v: string) => v.trim() !== "" && v !== NO_DICHO;

/** Avería abierta, para buscar duplicados (basta con estación, elemento y si está cerrada). */
export type AveriaAbierta = Pick<Averia, "id" | "stop_id" | "elemento" | "abierta_en" | "cerrada_en">;

export interface ResultadoComprobacion {
  comprobaciones: Comprobacion[];
  stop_id: string | null;
  elemento: ElementoInventario | null;
  /** Avería abierta del mismo elemento: la llamada se suma a ella, no crea otra. */
  duplicada_de: string | null;
}

/**
 * Comprueba los campos propuestos: estación en el horario, código en el inventario, tipología, andén, duplicado
 * abierto, personas dentro y confianza baja. `error` impide registrar; `duda` se pregunta al operador.
 */
export function comprobarAveria(campos: CamposLlamada, horario: Pick<Horario, "paradas">, inventario: ElementoInventario[], abiertas: AveriaAbierta[]): ResultadoComprobacion {
  const c: Comprobacion[] = [];
  const res: ResultadoComprobacion = { comprobaciones: c, stop_id: null, elemento: null, duplicada_de: null };

  // Estación
  const est = buscarEstacion(dicho(campos.estacion) ? campos.estacion : "", horario.paradas);
  c.push({
    campo: "estacion",
    estado: est.estado,
    mensaje: est.mensaje,
    valor: est.valor?.stop_id,
    opciones: est.estado === "duda" ? est.opciones.map((o) => `${o.nombre} (${o.stop_id})`) : undefined,
  });
  res.stop_id = est.valor?.stop_id ?? null;

  // Código en el inventario
  if (res.stop_id) {
    const elementos = inventario.filter((e) => e.stop_id === res.stop_id);
    if (elementos.length === 0) {
      c.push({ campo: "elemento", estado: "duda", mensaje: `${est.valor!.nombre} no está en el modelo de estaciones: no se puede comprobar el código.` });
    } else {
      const el = buscarElemento(elementos, dicho(campos.elemento) ? campos.elemento : "");
      res.elemento = el.valor ?? null;
      c.push({ campo: "elemento", estado: el.estado, mensaje: el.mensaje, valor: el.valor?.codigo, opciones: el.estado === "duda" ? el.opciones.map((o) => o.codigo) : undefined, supuesto: el.valor?.supuesto });
    }
  } else {
    c.push({ campo: "elemento", estado: "duda", mensaje: "Sin estación no se puede buscar el código en el inventario." });
  }

  // Tipología
  if (res.elemento) {
    const tipo = res.elemento.tipo;
    if (campos.subcategoria === NO_DICHO) c.push({ campo: "subcategoria", estado: "ok", mensaje: `${tipo}, por el código ${res.elemento.codigo}.`, valor: tipo });
    else if (campos.subcategoria === tipo) c.push({ campo: "subcategoria", estado: "ok", mensaje: `${tipo}: coincide con el código.`, valor: tipo });
    else c.push({ campo: "subcategoria", estado: "duda", mensaje: `La llamada dice ${campos.subcategoria}, pero ${res.elemento.codigo} es ${tipo}.`, opciones: [tipo, campos.subcategoria] });
  } else {
    c.push({ campo: "subcategoria", estado: campos.subcategoria === NO_DICHO ? "duda" : "ok", mensaje: campos.subcategoria === NO_DICHO ? "Sin tipología." : `${campos.subcategoria}, según la llamada.`, valor: campos.subcategoria === NO_DICHO ? undefined : campos.subcategoria });
  }

  // Andén, si la llamada lo dice (la asignación de ascensores a andenes es supuesta)
  if (dicho(campos.anden) && res.elemento) {
    const via = /\b(\d+)\b/.exec(normalizar(campos.anden))?.[1];
    const da = res.elemento.conecta.join(" y ");
    const coincide = via ? (res.elemento.vias.length ? res.elemento.vias.includes(Number(via)) : res.elemento.conecta.some((n) => new RegExp(`(^|\\D)${via}(\\D|$)`).test(n))) : false;
    c.push({
      campo: "anden",
      estado: coincide ? "ok" : "duda",
      mensaje: coincide ? `${res.elemento.codigo} da al andén de la vía ${via}. Supuesto: sin plano oficial.` : `La llamada dice «${campos.anden}»; en el modelo, ${res.elemento.codigo} une ${da}. Supuesto: sin plano oficial.`,
      supuesto: true,
    });
  }

  // Duplicado abierto
  if (res.stop_id && res.elemento) {
    const previa = abiertas.find((a) => !a.cerrada_en && a.stop_id === res.stop_id && a.elemento === res.elemento!.codigo);
    if (previa) {
      res.duplicada_de = previa.id;
      c.push({ campo: "duplicado", estado: "error", mensaje: `Ya hay una avería abierta de ${previa.elemento} (${previa.id}): la llamada se suma a ella, no se crea otra.`, valor: previa.id });
    } else c.push({ campo: "duplicado", estado: "ok", mensaje: `No hay otra avería abierta de ${res.elemento.codigo}.` });
  }

  // Personas dentro (solo si el elemento lleva cabina)
  const conCabina = (res.elemento?.tipo ?? campos.subcategoria) !== "Escaleras mecánicas";
  if (conCabina) {
    if (campos.personas_dentro === NO_DICHO) c.push({ campo: "personas_dentro", estado: "duda", mensaje: "¿Hay alguien dentro? La llamada no lo dice.", opciones: ["Sí", "No"] });
    else c.push({ campo: "personas_dentro", estado: "ok", mensaje: campos.personas_dentro === "si" ? "Hay personas dentro." : "No hay nadie dentro." });
  }

  // Confianza baja del modelo
  const nombres: Record<CampoLlamada, string> = { tipo_llamada: "el tipo de llamada", estacion: "la estación", elemento: "el elemento", anden: "el andén", subcategoria: "la tipología", estado: "el estado", personas_dentro: "si hay personas dentro" };
  for (const [campo, valor] of Object.entries(campos.confianza) as [CampoLlamada, number][]) {
    if (valor >= CONFIANZA_MINIMA) continue;
    const vacio = campo !== "tipo_llamada" && campo !== "personas_dentro" && campo !== "subcategoria" && !dicho(campos[campo]);
    if (vacio) continue;
    const previa = c.find((x) => x.campo === campo);
    const texto = `Confianza baja del modelo (${Math.round(valor * 100)} %) en ${nombres[campo]}.`;
    if (previa && previa.estado === "ok") { previa.estado = "duda"; previa.mensaje = `${previa.mensaje} ${texto}`; }
    else if (!previa) c.push({ campo, estado: "duda", mensaje: texto });
  }
  return res;
}

/** Niveles de entrada a la estación: la calle o, si el modelo no la tiene, el vestíbulo. */
function entradas(e: EstacionModelo): string[] {
  const calles = e.niveles.filter((n) => n.tipo === "calle").map((n) => n.id);
  return calles.length ? calles : e.niveles.filter((n) => n.tipo === "vestibulo").map((n) => n.id);
}

/** Andenes con camino sin escalones desde la entrada, sin los ascensores averiados. */
export function andenesAccesibles(e: EstacionModelo, averiados: Set<string>): Set<string> {
  const aristas = [...e.ascensores.filter((a) => !averiados.has(a.id)), ...(e.sin_escalones ?? [])].map((a) => a.conecta);
  const visto = new Set(entradas(e));
  const cola = [...visto];
  while (cola.length) {
    const n = cola.shift()!;
    for (const [a, b] of aristas) {
      const otro = a === n ? b : b === n ? a : null;
      if (otro && !visto.has(otro)) { visto.add(otro); cola.push(otro); }
    }
  }
  return new Set(e.niveles.filter((n) => n.tipo === "anden" && visto.has(n.id)).map((n) => n.id));
}

/**
 * Qué andenes se quedan sin camino sin escalones (calle ↔ andén) con los ascensores que funcionan. Cuenta también
 * las otras averías abiertas de la estación. Solo se atribuyen a esta avería los andenes que antes sí tenían camino.
 */
export function efecto(averia: { stop_id: string; elemento: string }, modelo: ModeloEstaciones, otras: { stop_id: string; elemento: string }[] = []): Efecto {
  const e = modelo.estaciones.find((x) => x.stop_id === averia.stop_id);
  if (!e) return { stop_id: averia.stop_id, andenes_sin_acceso: [], funcionan: [], supuesto: true, mensaje: "La estación no está en el modelo: no se puede saber qué andén queda sin acceso." };
  const supuesto = e.supuesto ?? modelo.supuesto ?? e.ascensores.some((a) => a.supuesto);
  const esEscalera = (e.escaleras ?? []).some((x) => x.id === averia.elemento) || averia.elemento.startsWith("ESCM");
  const otrasAqui = otras.filter((o) => o.stop_id === averia.stop_id && o.elemento !== averia.elemento).map((o) => o.elemento);
  const antes = andenesAccesibles(e, new Set(otrasAqui));
  const despues = andenesAccesibles(e, new Set([...otrasAqui, averia.elemento]));
  const sin = e.niveles.filter((n) => n.tipo === "anden" && antes.has(n.id) && !despues.has(n.id)).map((n) => ({ id: n.id, nombre: n.nombre }));
  const funcionan = [...e.ascensores, ...(e.escaleras ?? [])].map((a) => a.id).filter((id) => id !== averia.elemento && !otrasAqui.includes(id));
  const mensaje = esEscalera
    ? `${averia.elemento} es una escalera: el camino sin escalones no cambia; afecta a quien evita escaleras.`
    : sin.length
      ? `Sin acceso sin escalones: ${enumerar(sin.map((s) => s.nombre))}.`
      : `Todos los andenes siguen teniendo camino sin escalones.`;
  return { stop_id: e.stop_id, andenes_sin_acceso: sin, funcionan, supuesto, mensaje: supuesto ? `${mensaje} Supuesto: sin plano oficial.` : mensaje };
}

const RIESGO = /\b(humo|fuego|incendio|chispa\w*|olor a quemado|riesgo|peligro\w*|herid\w*|caid\w*|cayo|golpe\w*|inund\w*|agua|cristal roto)\b/;

export const REGLA_PRIORIDAD =
  "Regla simulada (Renfe autorizó simularla): 2 - Alto si hay personas atrapadas, riesgo o un andén sin acceso sin escalones; " +
  "si además corta el acceso sin escalones y empieza en hora punta de día laborable (6:00–9:59 o 17:00–19:59) o el mismo " +
  "equipo (estación + código) tuvo otra avería en los 7 días anteriores, 1 - Crítico (con aviso a mantenimiento si se repite); " +
  "si no, 3 - Moderado.";

/** Día de la semana (0 = domingo … 6 = sábado) y minutos desde las 0:00, hora de Madrid. */
export interface Momento { diaSemana: number; minutos: number }

/** Hora punta de día laborable: de lunes a viernes, 6:00–9:59 o 17:00–19:59. */
export function esHoraPunta(m: Momento): boolean {
  const laborable = m.diaSemana >= 1 && m.diaSemana <= 5;
  return laborable && ((m.minutos >= 6 * 60 && m.minutos < 10 * 60) || (m.minutos >= 17 * 60 && m.minutos < 20 * 60));
}

export const DIAS_REPETICION = 7;

/** ¿El mismo equipo (estación + código) tuvo otra avería abierta en los 7 días anteriores a `instante`? */
export function repetidaEnSieteDias(
  equipo: { stop_id: string; elemento: string },
  instante: Date,
  historial: { stop_id: string; elemento: string; abierta_en: string }[],
): boolean {
  const fin = instante.getTime();
  const inicio = fin - DIAS_REPETICION * 24 * 3_600_000;
  return historial.some((h) => {
    const t = new Date(h.abierta_en).getTime();
    return h.stop_id === equipo.stop_id && h.elemento === equipo.elemento && t < fin && t >= inicio;
  });
}

/**
 * La regla de prioridad. «Corta el acceso sin escalones» = algún andén se queda sin camino sin escalones (efecto).
 * `corto` es la regla en una línea para la pantalla: «Andén sin acceso → Alto · hora punta → Crítico».
 */
export function prioridad(
  campos: Pick<CamposLlamada, "personas_dentro" | "estado">,
  ef: Pick<Efecto, "andenes_sin_acceso">,
  contexto: { momento?: Momento; repetida?: boolean } = {},
): PrioridadCalculada {
  const motivos: string[] = [];
  const cortos: string[] = [];
  if (campos.personas_dentro === "si") { motivos.push("Hay personas atrapadas."); cortos.push("personas dentro"); }
  if (RIESGO.test(normalizar(campos.estado))) { motivos.push(`Riesgo: «${campos.estado}».`); cortos.push("riesgo"); }
  for (const a of ef.andenes_sin_acceso) motivos.push(`${a.nombre} se queda sin acceso sin escalones.`);
  const sinAcceso = ef.andenes_sin_acceso.length > 0;
  if (sinAcceso) cortos.push("andén sin acceso");
  if (!motivos.length) {
    return { valor: "3 - Moderado", motivos: ["Ni personas atrapadas, ni riesgo, ni andén sin acceso."], regla: REGLA_PRIORIDAD, corto: "Sin personas, riesgo ni andén sin acceso → Moderado", mantenimiento: false };
  }
  const may = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  let corto = `${may(cortos.join(" y "))} → Alto`;
  let valor: PrioridadCalculada["valor"] = "2 - Alto";
  let mantenimiento = false;
  if (sinAcceso && contexto.momento && esHoraPunta(contexto.momento)) {
    valor = "1 - Crítico";
    motivos.push("Empieza en hora punta de día laborable.");
    corto += " · hora punta → Crítico";
  }
  if (sinAcceso && contexto.repetida) {
    valor = "1 - Crítico";
    mantenimiento = true;
    motivos.push(`El mismo equipo tuvo otra avería en los ${DIAS_REPETICION} días anteriores: aviso a mantenimiento.`);
    corto += ` · repetida en ${DIAS_REPETICION} días → Crítico y aviso a mantenimiento`;
  }
  return { valor, motivos, regla: REGLA_PRIORIDAD, corto, mantenimiento };
}

/** Horas sin cambios a partir de las cuales una avería abierta requiere revisión. */
export const HORAS_REVISION = 24;

export function estadoAveria(averia: Pick<Averia, "cerrada_en" | "actualizada_en">, ahora: Date): EstadoAveria {
  if (averia.cerrada_en) return "cerrada";
  const horas = (ahora.getTime() - new Date(averia.actualizada_en).getTime()) / 3_600_000;
  return horas > HORAS_REVISION ? "requiere_revision" : "abierta";
}

const CIERRE = /\b(ya funciona|funciona ya|vuelve a funcionar|ha vuelto a funcionar|funciona de nuevo|ya va|en servicio|reparad[oa]|arreglad[oa]|solucionad[oa]|ya rearma|rearmad[oa]|resuelt[oa])\b/;
const APERTURA = /\b(no funciona|no va|averiad[oa]|parad[oa]|no rearma|fuera de servicio|atrapad[oa]s?|bloquead[oa])\b/;

/** ¿El texto anuncia que algo vuelve a funcionar? «el 3 ya funciona» → sí. */
export function esLlamadaDeCierre(texto: string): boolean {
  const n = normalizar(texto);
  return CIERRE.test(n) && !APERTURA.test(n.replace(CIERRE, ""));
}

/**
 * Para una llamada de cierre: la avería abierta a la que se refiere. Busca el elemento en la estación y, si la
 * llamada solo dice el número («el 3»), entre las averías abiertas de esa estación.
 */
export function averiaACerrar(
  campos: CamposLlamada,
  horario: Pick<Horario, "paradas">,
  inventario: ElementoInventario[],
  abiertas: AveriaAbierta[],
): { estado: "ok" | "duda" | "error"; averia_id: string | null; mensaje: string; opciones?: string[] } {
  const est = buscarEstacion(dicho(campos.estacion) ? campos.estacion : "", horario.paradas);
  const vivas = abiertas.filter((a) => !a.cerrada_en && (!est.valor || a.stop_id === est.valor.stop_id));
  if (vivas.length === 0) return { estado: "error", averia_id: null, mensaje: "No hay ninguna avería abierta que cerrar en esa estación." };
  const elementos = inventario.filter((e) => vivas.some((a) => a.elemento === e.codigo));
  const el = buscarElemento(elementos, dicho(campos.elemento) ? campos.elemento : "");
  if (el.estado === "ok") {
    const a = vivas.find((x) => x.elemento === el.valor!.codigo)!;
    return { estado: "ok", averia_id: a.id, mensaje: `Cerrar la avería ${a.elemento} (${a.id}).` };
  }
  if (vivas.length === 1 && !dicho(campos.elemento)) return { estado: "duda", averia_id: vivas[0]!.id, mensaje: `¿Se refiere a ${vivas[0]!.elemento}? Es la única abierta.`, opciones: [vivas[0]!.elemento] };
  return { estado: "duda", averia_id: null, mensaje: "¿Qué avería se ha resuelto?", opciones: vivas.map((a) => a.elemento) };
}
