/**
 * Vistas de la demo enganchada (M3b). Convierten lo que proponen el modelo y las reglas en los datos que pintan las
 * pantallas, sin cambiar su diseño. Todo es de servidor y sin estado: la pestaña guarda su sesión de demo
 * (averías, avisos, alta) y la manda en cada acción; IRIS · simulado recibe el registro y el cierre por la API.
 */
import type { Averia, Aviso, AvisoOficial, CamposLlamada, Plan, Trayecto } from "../dominio";
import { NO_DICHO } from "../dominio";
import { altaPorDefecto } from "../demo/vista";
import type { AveriaDemo, Alta, Fila, Instantanea, OpcionesAlta, Pregunta, PrioridadVista, VistaCierre, VistaClasificacion, VistaRegistro, VistaViajera } from "../demo/vista";
import { escenarioDemo, escenariosDemo, type IdEscenario } from "../demo/escenarios";
import type { Escenario, Plan as PlanUI, Texto, Trozo } from "../tipos";
import { avisosOficiales, retrasos } from "../fuentes/gtfsrt";
import { trayectosDemo } from "../fuentes/estaciones";
import { efecto, prioridad } from "../reglas/averias";
import { andenDeViaje, andenPorVia, estacionDelModelo, type EstacionModelo } from "../reglas/estaciones";
import { esquemaDeEstacion, nombreCortoNivel, type EsquemaEstacion, type Recorrido } from "../reglas/esquema";
import { indiceParada, viajesEntre } from "../reglas/horario";
import { elementoDeAviso, llegare, nombreCorto, planAlternativo, trenHabitual } from "../reglas/plan";
import { aHora, aMinutos, normalizar } from "../reglas/texto";
import { andenesDelTrayecto, avisosPorCambioDePlan, viajerosAfectados, type TrayectoConAndenes } from "../reglas/viajeros";
import { datos, IRIS } from "./contexto";
import { clasificar, contextoPrioridad } from "./servicios";

// ---------- Utilidades de texto ----------

/** «… la C-3 de las 8:32 …» → trozos con el distintivo de línea. */
export function conLineas(texto: string): Texto {
  const trozos: Trozo[] = [];
  let resto = texto;
  const re = /\bC-\d{1,2}[a-z]?\b/;
  for (let m = re.exec(resto); m; m = re.exec(resto)) {
    if (m.index > 0) trozos.push({ t: resto.slice(0, m.index) });
    trozos.push({ linea: m[0] });
    resto = resto.slice(m.index + m[0].length);
  }
  if (resto) trozos.push({ t: resto });
  return trozos;
}

const corto = (stopId: string) => nombreCorto(datos().horario.paradas[stopId]?.nombre ?? stopId);
const nombre = (stopId: string) => datos().horario.paradas[stopId]?.nombre ?? stopId;
const porNombre = (n: string) => Object.entries(datos().horario.paradas).find(([, p]) => p.nombre === n)?.[0] ?? null;
const esEscalera = (a: Pick<Averia, "tipo" | "elemento">) => a.tipo === "Escaleras mecánicas" || a.elemento.startsWith("ESCM");
const queEs = (a: Pick<Averia, "tipo" | "elemento">) => (esEscalera(a) ? "la escalera mecánica" : "el ascensor");
const pct = (x: number) => `${Math.round(x * 100)} %`;
const nivelConfianza = (x: number) => (x >= 0.8 ? `Alta (${pct(x)})` : x >= 0.6 ? `Media (${pct(x)})` : `Baja (${pct(x)})`);

/** Marca en la transcripción lo que ha entendido el modelo (sin acentos ni mayúsculas, conservando el texto). */
export function transcripcionConEtiquetas(texto: string, campos: CamposLlamada): Texto {
  const plano = [...texto].map((c) => normalizar(c) || " ").join("");
  const etiquetas: { valor: string; etiqueta: string }[] = [
    { valor: campos.estacion, etiqueta: "Estación" },
    { valor: campos.elemento, etiqueta: campos.subcategoria === "Escaleras mecánicas" ? "Escalera" : campos.subcategoria === NO_DICHO ? "Elemento" : campos.subcategoria },
    { valor: campos.anden, etiqueta: "Andén" },
    { valor: campos.estado, etiqueta: "Estado" },
  ];
  const marcas: { i: number; f: number; etiqueta: string }[] = [];
  for (const { valor, etiqueta } of etiquetas) {
    if (!valor || valor === NO_DICHO || valor.length < 2) continue;
    const v = [...valor].map((c) => normalizar(c) || " ").join("");
    const i = plano.indexOf(v);
    if (i >= 0 && !marcas.some((m) => i < m.f && i + v.length > m.i)) marcas.push({ i, f: i + v.length, etiqueta });
  }
  marcas.sort((a, b) => a.i - b.i);
  const trozos: Texto = [];
  let p = 0;
  const letras = [...texto];
  for (const m of marcas) {
    if (m.i > p) trozos.push({ t: letras.slice(p, m.i).join("") });
    trozos.push({ t: letras.slice(m.i, m.f).join(""), etiqueta: m.etiqueta });
    p = m.f;
  }
  if (p < letras.length) trozos.push({ t: letras.slice(p).join("") });
  return trozos;
}

/** Regla de prioridad en corto: «andén sin acceso → Alto». */
function prioridadVista(campos: Pick<CamposLlamada, "personas_dentro" | "estado">, ef: Parameters<typeof prioridad>[1], ctx: Parameters<typeof prioridad>[2]): PrioridadVista {
  const p = prioridad(campos, ef, ctx);
  return { valor: p.valor, regla: p.corto };
}

// ---------- Clasificación (pasos 2 y 4 del CAU) ----------

const ETIQUETA_CAMPO: Record<string, string> = {
  estacion: "Ubicación", elemento: "CI afectado", subcategoria: "Subcategoría", anden: "Andén", duplicado: "Duplicado", personas_dentro: "Personas dentro", averia: "Avería",
};

export async function vistaClasificacion(transcripcion: string, abiertas: Averia[], opciones: { entorno?: Record<string, string | undefined>; hora?: string; historial?: Averia[] } = {}): Promise<VistaClasificacion> {
  const { modelo } = datos();
  const r = await clasificar(transcripcion, { abiertas, ...opciones });
  const campos = r.campos;
  const base = {
    origen: r.origen, aviso: r.aviso_modelo, modelo: r.modelo,
    transcripcion: transcripcionConEtiquetas(transcripcion, campos),
  };
  const sinPrio: PrioridadVista = { valor: "—", regla: "sin avería que priorizar" };

  if (r.propuesta.tipo === "cierre") {
    const c = r.propuesta as { estado: "ok" | "duda" | "error"; averia_id?: string | null; mensaje: string };
    const a = abiertas.find((x) => x.id === c.averia_id);
    return {
      ...base, tipo: "cierre", titulo: a ? `Cierre propuesto: ${queEs(a).replace(/^el |^la /, "")} ${a.elemento}` : "Aviso de cierre", estacion: a?.estacion ?? campos.estacion,
      filas: [], preguntas: [], prioridad: { si: sinPrio, no: sinPrio, dicho: null }, errores: c.estado === "error" ? [c.mensaje] : [], registrable: null,
      cierre: { averia_id: a?.id ?? null, estado: c.estado, mensaje: c.mensaje, propuesta: a ? `Cerrar la avería ${a.elemento}` : c.mensaje, detalle: "El personal de estación confirma la resolución. Tú cierras." },
    };
  }

  const comprobaciones = (r as { comprobaciones: { campo: string; estado: "ok" | "duda" | "error"; mensaje: string; valor?: string; opciones?: string[]; supuesto?: boolean }[] }).comprobaciones;
  const propuesta = r.propuesta as { stop_id: string | null; elemento: string | null; duplicada_de: string | null };
  const ef = (r as { efecto: ReturnType<typeof efecto> | null }).efecto;
  const elemento = propuesta.elemento;
  const tipoElemento = elemento && datos().inventario.find((e) => e.codigo === elemento)?.tipo;
  const valorDe: Record<string, string> = {
    estacion: campos.estacion, elemento: elemento ?? campos.elemento, subcategoria: campos.subcategoria === NO_DICHO ? "No lo dice" : campos.subcategoria,
    anden: campos.anden === NO_DICHO ? "No lo dice" : campos.anden, duplicado: propuesta.duplicada_de ? `Ya abierta: ${propuesta.duplicada_de}` : `No hay otra avería abierta de ${elemento ?? "este elemento"}`,
    personas_dentro: campos.personas_dentro === "si" ? "Sí" : campos.personas_dentro === "no" ? "No" : "No lo dice",
  };
  const filas: Fila[] = comprobaciones.map((c) => ({
    clave: c.campo,
    campo: ETIQUETA_CAMPO[c.campo] ?? c.campo,
    propuesta: valorDe[c.campo] ?? c.valor ?? "",
    comprobacion: c.mensaje,
    tipo: c.estado === "ok" ? (c.supuesto ? "supuesto" : "ok") : c.estado,
    confianza: c.campo in campos.confianza ? nivelConfianza(campos.confianza[c.campo as keyof CamposLlamada["confianza"]]) : "Comprobado por regla",
  }));
  if (ef) {
    filas.push({ campo: "Efecto", propuesta: ef.mensaje.replace(/ Supuesto: sin plano oficial\.$/, ""), comprobacion: "Supuesto: sin plano oficial", tipo: ef.supuesto ? "supuesto" : "ok", confianza: "Calculado con el modelo de estaciones" });
    filas.push({ campo: "Prioridad", propuesta: "", comprobacion: "", tipo: "regla", confianza: "Fija por regla" });
  }

  const preguntas: Pregunta[] = comprobaciones.filter((c) => c.estado === "duda").map((c) => {
    if (c.campo === "personas_dentro") {
      const dentro = tipoElemento === "Escaleras mecánicas" ? "en la escalera" : "dentro del ascensor";
      return {
        campo: c.campo, texto: `¿Hay alguien ${dentro}?`, motivo: "No lo ha dicho en el aviso.",
        opciones: [
          { etiqueta: "No", valor: "no", texto: `No hay nadie ${dentro}.` },
          { etiqueta: "Sí, hay personas dentro", valor: "si", texto: "Sí, hay personas dentro. La prioridad sube y se sigue el protocolo de atrapamiento (simulado)." },
        ],
      };
    }
    if (c.campo === "elemento" && c.opciones?.length) {
      return { campo: c.campo, texto: "¿Qué elemento es?", motivo: c.mensaje, opciones: c.opciones.map((o) => ({ etiqueta: o, valor: o, texto: `Es ${o}.` })) };
    }
    return {
      campo: c.campo, texto: `${ETIQUETA_CAMPO[c.campo] ?? c.campo}: ¿es correcto?`, motivo: c.mensaje,
      opciones: [
        { etiqueta: "Sí, es correcto", valor: "ok", texto: `${ETIQUETA_CAMPO[c.campo] ?? c.campo}: confirmado por el operador.` },
        { etiqueta: "No, hay que corregirlo", valor: "corregir", texto: "Corrige la transcripción y vuelve a clasificar.", bloquea: true },
      ],
    };
  });
  const errores = comprobaciones.filter((c) => c.estado === "error").map((c) => c.mensaje);
  const dicho = campos.personas_dentro === NO_DICHO ? null : campos.personas_dentro;
  const efP = ef ?? { andenes_sin_acceso: [] };
  const ctxP = contextoPrioridad(propuesta.stop_id && elemento ? { stop_id: propuesta.stop_id, elemento } : null, opciones.hora, opciones.historial ?? abiertas);
  const anden = campos.anden === NO_DICHO ? null : campos.anden;
  const est = propuesta.stop_id ? corto(propuesta.stop_id) : campos.estacion;
  return {
    ...base, tipo: propuesta.duplicada_de ? "ya_existe" : "apertura",
    titulo: elemento ? `Avería propuesta: ${tipoElemento === "Escaleras mecánicas" ? "escalera mecánica" : "ascensor"} ${elemento}` : "Avería propuesta: elemento sin identificar",
    estacion: est, filas, preguntas, errores,
    prioridad: { si: prioridadVista({ personas_dentro: "si", estado: campos.estado }, efP, ctxP), no: prioridadVista({ personas_dentro: "no", estado: campos.estado }, efP, ctxP), dicho },
    registrable: propuesta.stop_id && elemento && !errores.length && !propuesta.duplicada_de ? { stop_id: propuesta.stop_id, elemento, estado: campos.estado === NO_DICHO ? NO_DICHO : campos.estado.slice(0, 200), anden: anden?.slice(0, 60) ?? null } : null,
    cierre: null,
  };
}

// ---------- Trayectos (con el alta de la viajera en lugar de Marta) ----------

export function trayectoDeAlta(alta: Alta): Trayecto {
  const MAPA = { "sin escalones": "sin escalones", "evito escaleras": "evita escaleras", "avisos por voz": "avisos por voz", "avisos visuales": "avisos visuales" } as const;
  const necesita = (alta.necesidades ?? []).flatMap((n) => (n in MAPA ? [MAPA[n as keyof typeof MAPA]] : []));
  return { id: "marta", nombre: "Tú (ficticia)", origen: alta.origen, destino: alta.destino, linea: alta.linea, sale: alta.sale, sale_de_casa: alta.sale_de_casa, perfil: alta.perfil, ...(necesita.length ? { necesita } : {}), ficticio: true };
}

export function trayectosConAlta(alta: Alta | null): TrayectoConAndenes[] {
  const { horario, modelo } = datos();
  return trayectosDemo().map((t) => (t.id === "marta" && alta ? trayectoDeAlta(alta) : t)).map((t) => ({ ...t, andenes: andenesDelTrayecto(t, horario, modelo) }));
}

const conecta = (a: Pick<Averia, "stop_id" | "elemento">) => datos().inventario.find((e) => e.stop_id === a.stop_id && e.codigo === a.elemento)?.conecta;

/** Avisos de una avería: por el andén (regla de `viajerosAfectados`) y por cambio de plan (`avisosPorCambioDePlan`). */
export function avisosDe(averia: Averia, otras: Averia[], trayectos: TrayectoConAndenes[], hora: string): Aviso[] {
  const { horario, modelo } = datos();
  const ahora = aMinutos(hora);
  const ya = new Set<string>();
  const porAnden = viajerosAfectados({ ...averia, conecta: conecta(averia) }, trayectos, ahora, ya);
  const antes = otras.filter((o) => o.id !== averia.id && !o.cerrada_en);
  const cambios = trayectos.map((t) => ({ trayecto: t, antes: planAlternativo(t, antes, horario, modelo), despues: planAlternativo(t, [...antes, averia], horario, modelo) }));
  return [...porAnden, ...avisosPorCambioDePlan(averia, nombre(averia.stop_id), cambios, ahora, ya)];
}

/** Resumen del plan en una línea, para la lista del CAU. */
function planEnCorto(p: Plan): string {
  switch (p.tipo) {
    case "otro_tren": {
      const [ida, vuelta] = p.tramos;
      return ida && vuelta ? `sigue hasta ${nombreCorto(ida.hasta)} y vuelve en la ${vuelta.linea} (llega a las ${p.llegada})` : `otro tren (llega a las ${p.llegada})`;
    }
    case "dentro_de_la_estacion": return `baja como siempre y sale por ${p.pasos[1]?.replace(/^Sal por /, "").replace(/, que funcionan?\.$/, "") ?? "el ascensor que funciona"}`;
    case "estacion_cercana": return `baja en ${nombreCorto(p.llegada_a ?? "")} (${p.llegada}) y pide asistencia`;
    case "solo_asistencia": return "pedir asistencia";
    default: return "su camino de siempre funciona";
  }
}

const necesidad = (t: Trayecto) => (t.sale_de_casa ? `Sale de casa a las ${t.sale_de_casa}` : "");

/** Por qué no se avisa a un trayecto (pantalla 3). */
function motivoSinAviso(t: TrayectoConAndenes, a: Averia): string {
  const aqui = t.andenes.filter((p) => p.stop_id === a.stop_id);
  if (!aqui.length) return `No se avisa: no pasa por ${corto(a.stop_id)}`;
  if (esEscalera(a) && t.perfil === "sin escalones") return "No se avisa: usa el ascensor, que funciona";
  const p = aqui[0]!;
  return `No se avisa: ${p.momento === "sale" ? "sale" : "llega"} por la vía ${p.via ?? "?"}, con su ascensor en servicio`;
}

/** Pantalla 3 del CAU: viajeros afectados, con la hora de cada aviso y el plan de cada uno. */
export function vistaViajeros(demo: AveriaDemo, todas: AveriaDemo[], alta: Alta | null, horaVista: string): Escenario["viajeros"] {
  const { horario, modelo } = datos();
  const trayectos = trayectosConAlta(alta);
  const a = demo.averia;
  const abiertas = [...todas.filter((x) => x.averia.id !== a.id && !x.cerrada).map((x) => x.averia), a];
  const ahora = aMinutos(horaVista);
  const filas = trayectos.map((t) => {
    const aviso = demo.avisos.find((x) => x.trayecto_id === t.id && x.tipo === "averia");
    const plan = aviso ? planAlternativo(t, abiertas, horario, modelo) : null;
    const enviado = aviso && aMinutos(aviso.hora) <= ahora;
    return {
      origen: corto(t.origen), destino: corto(t.destino), linea: t.linea, ...(t.sale ? { sale: t.sale } : {}),
      necesidad: necesidad(t), necesita: t.necesita ?? [t.perfil === "sin escalones" ? "sin escalones" : "evita escaleras"], ...(plan ? { plan: planEnCorto(plan) } : {}),
      aviso: aviso
        ? { estado: enviado ? ("avisada" as const) : ("programado" as const), hora: aviso.hora, texto: enviado ? `Aviso enviado a las ${aviso.hora}` : `Se avisará a las ${aviso.hora}` }
        : { estado: "no" as const, texto: motivoSinAviso(t, a) },
    };
  });
  const n = filas.filter((f) => f.aviso.estado !== "no").length;
  const yo = trayectos.find((t) => t.id === "marta");
  const avisoYo = demo.avisos.find((x) => x.trayecto_id === "marta");
  const quien = yo ? `La viajera de ${corto(yo.origen)}` : "La viajera";
  const destacado: Escenario["viajeros"]["destacado"] = avisoYo && yo?.sale_de_casa
    ? aMinutos(avisoYo.hora) <= aMinutos(yo.sale_de_casa)
      ? { titulo: "Aviso antes de salir de casa", texto: [{ t: `${quien} recibe el aviso a las ` }, { t: avisoYo.hora, fuerte: true }, { t: " y sale de casa a las " }, { t: yo.sale_de_casa, fuerte: true }, { t: "." }] }
      : { titulo: "Aviso en camino", texto: [{ t: `${quien} ya ha salido de casa (${yo.sale_de_casa}): recibe el aviso a las ` }, { t: avisoYo.hora, fuerte: true }, { t: `. ${avisoYo.motivo}` }] }
    : { titulo: "La viajera no recibe aviso", texto: [{ t: `${quien} no se ve afectada: ${filas.find((f) => f.necesita[0] === (yo?.perfil === "sin escalones" ? "sin escalones" : "evita escaleras") && f.origen === corto(yo?.origen ?? ""))?.aviso.texto.replace(/^No se avisa: /, "") ?? "su trayecto no usa este elemento"}.` }] };
  return {
    afectados: `${n} de ${filas.length}`,
    titulo: n === 1 ? `trayecto guardado recibe aviso por ${a.elemento} (${corto(a.stop_id)})` : `trayectos guardados reciben aviso por ${a.elemento} (${corto(a.stop_id)})`,
    lista: "Trayectos guardados esta mañana (usuarios ficticios)",
    destacado,
    trayectos: filas,
    privacidad: "Solo guardamos lo que eliges, tu trayecto y la hora.",
  };
}

/** Registro: la avería que devuelve IRIS · simulado (por la API) más los avisos calculados con el alta. */
export function vistaRegistro(averia: Averia, hora: string, horaVista: string, todas: AveriaDemo[], alta: Alta | null, origen: VistaRegistro["origen"], aviso: string | null): VistaRegistro {
  const trayectos = trayectosConAlta(alta);
  const otras = todas.filter((x) => !x.cerrada).map((x) => x.averia);
  const demo: AveriaDemo = { averia, avisos: avisosDe(averia, otras, trayectos, hora), hora, cerrada: null, previa: null };
  return { demo, viajeros: vistaViajeros(demo, todas, alta, horaVista), origen, aviso };
}

/** Avería construida aquí mismo (previas del escenario y modo sin red). Misma regla que `registrar` de la API. */
export function averiaLocal(id: string, p: { stop_id: string; elemento: string; personas_dentro: "si" | "no" | "no_dicho"; estado: string; anden: string | null }, otras: Averia[], hora?: string): Averia {
  const { modelo, inventario } = datos();
  const el = inventario.find((e) => e.stop_id === p.stop_id && e.codigo === p.elemento)!;
  const ef = efecto({ stop_id: p.stop_id, elemento: p.elemento }, modelo, otras);
  const ahora = new Date().toISOString();
  return {
    id, stop_id: p.stop_id, estacion: el.estacion, elemento: p.elemento, tipo: el.tipo as Averia["tipo"], anden: p.anden, estado_texto: p.estado,
    personas_dentro: p.personas_dentro, prioridad: prioridad({ personas_dentro: p.personas_dentro, estado: p.estado }, ef, contextoPrioridad({ stop_id: p.stop_id, elemento: p.elemento }, hora, otras)), efecto: ef,
    abierta_en: ahora, actualizada_en: ahora, cerrada_en: null, llamadas: 1, registro: IRIS,
  };
}

// ---------- Viajera (pantallas 5–7) ----------

function avisoOficialSimulado(a: Averia): string {
  const anden = a.efecto.andenes_sin_acceso[0]?.nombre ?? a.anden ?? "";
  const via = /v[ií]a (\d+)\s+sentido\s+([^·]+)/i.exec(anden);
  return `${esEscalera(a) ? "Escalera mecánica" : "Ascensor"} de la estación de ${a.estacion}${via ? `, con acceso a vía ${via[1]}, sentido ${via[2]!.trim()}` : ""}, se encuentra fuera de servicio`;
}

/** Pasos de la pantalla 6 a partir del plan (con hora, icono y distintivos de línea). */
function pasosUI(p: Plan, t: Trayecto, habitualLlega: string | null): PlanUI["pasos"] {
  const nomDestino = corto(t.destino);
  if (p.tipo === "otro_tren" && p.tramos.length === 2) {
    const [ida, vuelta] = p.tramos as [Plan["tramos"][number], Plan["tramos"][number]];
    const cambio = p.pasos.find((x) => /^En .+, cambia/.test(x)) ?? `En ${nombreCorto(ida.hasta)}, cambia de tren.`;
    return [
      { hora: `Paso 1 · ${ida.sale}`, icono: "tren", texto: conLineas(`Sube a la ${ida.linea} de las ${ida.sale}, como siempre.`) },
      { hora: `Paso 2 · ${habitualLlega ? `${habitualLlega} → ` : ""}${ida.llega}`, icono: "flecha", texto: conLineas(`No bajes en ${nomDestino}${habitualLlega ? ` (${habitualLlega})` : ""}: sigue hasta ${nombreCorto(ida.hasta)} (${ida.llega}).`) },
      { hora: `Paso 3 · ${vuelta.sale}`, icono: "anden", texto: conLineas(`${cambio.replace(/: tienes \d+ min\.$/, "")} y sube a la ${vuelta.linea} de las ${vuelta.sale}: es un tren accesible.`) },
      { hora: `Paso 4 · ${vuelta.llega}`, icono: "ascensor", texto: conLineas(`En ${nomDestino} (${vuelta.llega}), llegas por la vía ${vuelta.via_llegada ?? "?"}: sube por su ascensor, que funciona.`) },
    ];
  }
  const iconos = ["tren", "ascensor", "persona", "flecha"];
  return p.pasos.map((x, i) => ({ hora: `Paso ${i + 1}${/\d{1,2}:\d{2}/.exec(x) ? ` · ${/\d{1,2}:\d{2}/.exec(x)![0]}` : ""}`, icono: /asistencia/i.test(x) ? "persona" : iconos[i] ?? "flecha", texto: conLineas(x) }));
}

/** Trazado de un tramo: las paradas del viaje entre el origen y el destino del tramo. */
function trazado(viajeId: string, desde: string, hasta: string): [number, number][] {
  const { horario } = datos();
  const v = horario.viajes.find((x) => x.id === viajeId);
  if (!v) return [];
  const a = v.paradas.findIndex(([s]) => nombre(s) === desde);
  const b = v.paradas.findIndex(([s], k) => k > a && nombre(s) === hasta);
  if (a < 0 || b < 0) return [];
  return v.paradas.slice(a, b + 1).map(([s]) => horario.paradas[s]).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((x) => [x.lat, x.lon]);
}

function mapaUI(p: Plan, t: Trayecto): PlanUI["mapa"] {
  const { horario } = datos();
  const tramos = p.tramos.map((x, i) => ({ linea: x.linea, estilo: i === 0 ? ("continua" as const) : ("puntos" as const), puntos: trazado(x.viaje, x.desde, x.hasta) })).filter((x) => x.puntos.length > 1);
  const est = (stop: string | null, extra: { nota?: string; ok?: boolean; sufijo?: string } = {}) => {
    const q = stop ? horario.paradas[stop] : undefined;
    return q ? { nombre: `${nombreCorto(q.nombre)}${extra.sufijo ?? ""}`, lat: q.lat, lon: q.lon, ...(extra.nota ? { nota: extra.nota } : {}), ...(extra.ok ? { ok: true } : {}) } : null;
  };
  const llegaStop = p.llegada_a ? porNombre(p.llegada_a) : null;
  const ultimo = p.tramos.at(-1);
  const estaciones = [
    est(t.origen),
    ...p.tramos.slice(0, -1).map((x) => est(porNombre(x.hasta))),
    est(llegaStop ?? t.destino, { ok: p.llegada !== null, sufijo: ultimo?.via_llegada ? ` · vía ${ultimo.via_llegada}` : "", nota: p.llegada ? "Camino sin escalones en servicio" : undefined }),
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));
  const descripcion = p.tramos.length === 2
    ? `Mapa: la ${p.tramos[0]!.linea} sale de ${corto(t.origen)}, pasa por ${corto(t.destino)} sin que bajes y sigue hasta ${nombreCorto(p.tramos[0]!.hasta)}; la ${p.tramos[1]!.linea} vuelve a ${corto(t.destino)}, donde llegas por la vía ${p.tramos[1]!.via_llegada ?? "?"} con el ascensor en servicio.`
    : p.tramos.length === 1
      ? `Mapa: la ${p.tramos[0]!.linea} de ${corto(t.origen)} a ${nombreCorto(p.tramos[0]!.hasta)}.`
      : `Mapa: el trayecto de ${corto(t.origen)} a ${corto(t.destino)}.`;
  if (!tramos.length) {
    const o = est(t.origen), d = est(t.destino);
    if (o && d) tramos.push({ linea: t.linea, estilo: "continua", puntos: [[o.lat, o.lon], [d.lat, d.lon]] });
  }
  return { descripcion, estaciones, tramos };
}

/** Esquemas de niveles de las estaciones del plan que están en el modelo (transbordo y llegada). */
function esquemasDelPlan(p: Plan, t: Trayecto, averiados: Map<string, Set<string>>): EsquemaEstacion[] {
  const { horario, modelo } = datos();
  const res: EsquemaEstacion[] = [];
  const rotos = (s: string) => averiados.get(s) ?? new Set<string>();
  const habitual = trenHabitual(t, horario);
  const destino = estacionDelModelo(modelo, t.destino);
  const andenHabitual = destino
    ? t.via_llegada !== undefined
      ? (() => { const a = andenPorVia(destino, t.via_llegada); return a ? { anden: a.id, via: t.via_llegada } : null; })()
      : habitual ? (() => { const a = andenDeViaje(destino, habitual.viaje, habitual.j, nombre); return a ? { anden: a.anden.id, via: a.via } : null; })() : null
    : null;
  const andenEn = (e: EstacionModelo, viajeId: string, stop: string) => {
    const v = horario.viajes.find((x) => x.id === viajeId);
    if (!v) return null;
    const k = indiceParada(v, stop);
    const a = k >= 0 ? andenDeViaje(e, v, k, nombre) : null;
    return a ? { anden: a.anden.id, via: a.via } : null;
  };

  if (p.tipo === "otro_tren" && p.tramos.length === 2) {
    const [ida, vuelta] = p.tramos as [Plan["tramos"][number], Plan["tramos"][number]];
    const stopT = porNombre(ida.hasta);
    const eT = stopT ? estacionDelModelo(modelo, stopT) : undefined;
    if (eT && stopT) {
      const llega = ida.anden_llegada ? { anden: ida.anden_llegada, via: ida.via_llegada } : andenEn(eT, ida.viaje, stopT);
      const sale = andenEn(eT, vuelta.viaje, stopT);
      if (llega && sale) res.push(esquemaDeEstacion(eT, rotos(stopT), { tipo: "transbordo", llega: { ...llega, hora: ida.llega }, sale: { ...sale, hora: vuelta.sale, linea: vuelta.linea } }));
    }
    if (destino && vuelta.anden_llegada) res.push(esquemaDeEstacion(destino, rotos(destino.stop_id), { tipo: "llegada", llega: { anden: vuelta.anden_llegada, via: vuelta.via_llegada, hora: vuelta.llega }, habitual: andenHabitual }));
    return res;
  }
  if ((p.tipo === "dentro_de_la_estacion" || p.tipo === "sin_cambios") && destino) {
    const tr = p.tramos[0];
    const llega = tr?.anden_llegada ? { anden: tr.anden_llegada, via: tr.via_llegada } : andenHabitual;
    if (llega) res.push(esquemaDeEstacion(destino, rotos(destino.stop_id), { tipo: "llegada", llega: { ...llega, hora: p.llegada ?? tr?.llega ?? "?" }, habitual: andenHabitual }));
    return res;
  }
  // Estación cercana o solo asistencia: dónde llegarías y por qué no hay camino; y la estación donde bajas, si está en el modelo.
  if (destino && andenHabitual) res.push(esquemaDeEstacion(destino, rotos(destino.stop_id), { tipo: "habitual", habitual: andenHabitual }));
  const stopBaja = p.llegada_a ? porNombre(p.llegada_a) : null;
  const eBaja = stopBaja && stopBaja !== t.destino ? estacionDelModelo(modelo, stopBaja) : undefined;
  if (eBaja && stopBaja && p.tramos[0]) {
    const a = andenEn(eBaja, p.tramos[0].viaje, stopBaja);
    if (a) res.push(esquemaDeEstacion(eBaja, rotos(stopBaja), { tipo: "llegada", llega: { ...a, hora: p.llegada ?? "?" } } as Recorrido));
  }
  return res;
}

/** Pestaña «Si Sol también falla»: el plan con una avería supuesta en la estación de cambio (o de bajada). */
function siFallaUI(p: Plan, t: Trayecto, abiertas: Averia[], oficiales: AvisoOficial[], destinoCorto: string): { tab: string | null; ui: PlanUI["siFalla"] } {
  const { horario, modelo } = datos();
  const estacionClave = p.tipo === "otro_tren" ? p.tramos[0]?.hasta : p.tipo === "estacion_cercana" ? p.llegada_a : null;
  const stop = estacionClave ? porNombre(estacionClave) : null;
  const generico = { etiqueta: "Simulación", titulo: "Si algo más falla, te lo decimos.", texto: "Vía Libre solo recomienda un camino si la estación, el ascensor y el tren funcionan. Si no hay ninguno, te lo decimos y pedimos ayuda.", boton: `Pedir asistencia en ${destinoCorto}` };
  if (!stop) return { tab: null, ui: generico };
  const e = estacionDelModelo(modelo, stop);
  const el = e?.ascensores[0]?.id ?? "ascensor";
  const otro = planAlternativo(t, [...abiertas, { stop_id: stop, elemento: el, cerrada_en: null }] as Averia[], horario, modelo, oficiales);
  const nom = nombreCorto(estacionClave!);
  const entonces = otro.tipo === "solo_asistencia" ? "no hay otro camino sin escalones seguro: te lo decimos y pedimos ayuda." : `te propondríamos: ${planEnCorto(otro)}.`;
  return {
    tab: `Si ${nom} también falla`,
    ui: {
      etiqueta: `Simulación: ${nom} con un ascensor averiado`,
      titulo: `No te mandamos por allí: ${nom} tendría un ascensor averiado.`,
      texto: `Vía Libre solo recomienda un camino si la estación, el ascensor y el tren funcionan. En ese caso, ${entonces}`,
      boton: `Pedir asistencia en ${destinoCorto}`,
    },
  };
}

export async function vistaViajera(alta: Alta, todas: AveriaDemo[], reloj: string, opciones: { enDirecto?: boolean } = {}): Promise<VistaViajera> {
  const { horario, modelo } = datos();
  const enDirecto = opciones.enDirecto ?? true;
  const t = trayectoDeAlta(alta);
  const [yo] = trayectosConAlta(alta).filter((x) => x.id === "marta");
  const ahora = aMinutos(reloj);
  const cerradaYa = (x: AveriaDemo) => x.cerrada !== null && aMinutos(x.cerrada) <= ahora;
  const vigentes = todas.filter((x) => aMinutos(x.hora) <= ahora || x.previa);
  const abiertas = vigentes.filter((x) => !cerradaYa(x)).map((x) => x.averia);

  // Avisos de la viajera, recalculados con su alta (por si cambió después del registro).
  const misAvisos = vigentes.flatMap((x) => avisosDe(x.averia, vigentes.filter((o) => o !== x && !cerradaYa(o) && aMinutos(o.hora) <= aMinutos(x.hora)).map((o) => o.averia), [yo!], x.hora).map((a) => ({ a, x })));
  const llegados = misAvisos.filter(({ a }) => aMinutos(a.hora) <= ahora);
  const activos = llegados.filter(({ x }) => !cerradaYa(x)).sort((m, n) => aMinutos(n.a.hora) - aMinutos(m.a.hora));
  const resueltos = llegados.filter(({ x }) => cerradaYa(x));
  const proximo = misAvisos.find(({ a, x }) => aMinutos(a.hora) > ahora && !cerradaYa(x))?.a.hora ?? null;
  const estado: VistaViajera["estado"] = activos.length ? "avisada" : resueltos.length ? "via_libre" : "sin_avisos";

  const [oficiales, rt] = enDirecto ? await Promise.all([avisosOficiales().catch(() => null), retrasos().catch(() => null)]) : [null, null];
  // Última vez que IRIS (simulado) cambió para esta demo: registro o cierre más reciente hasta ahora.
  const eventosIris = [...vigentes.filter((x) => !x.previa).map((x) => aMinutos(x.hora)), ...vigentes.filter(cerradaYa).map((x) => aMinutos(x.cerrada!))];
  const irisConsultado = eventosIris.length ? aHora(Math.max(...eventosIris)) : reloj;
  const plan = planAlternativo(t, abiertas, horario, modelo, oficiales?.dato ?? [], { irisConsultado });
  const habitual = trenHabitual(t, horario);
  const ll = llegare(plan, habitual ? { viaje: habitual.viaje.id, llega: aHora(habitual.llega) } : null, rt?.dato ?? {});
  const nomDestino = corto(t.destino);
  const habitualLlega = habitual ? aHora(habitual.llega) : null;

  const principal = activos[0]?.x.averia ?? resueltos[0]?.x.averia ?? abiertas[0] ?? null;
  const avisoP = activos[0]?.a ?? resueltos[0]?.a ?? null;
  const viaP = yo?.andenes.find((p) => principal && p.stop_id === principal.stop_id)?.via;
  const dondeP = principal ? `${principal.stop_id === t.destino ? "de tu andén " : ""}en ${corto(principal.stop_id)}${viaP && principal.stop_id === t.destino ? ` (vía ${viaP})` : ""}` : "";
  const quePasaTxt = activos.length
    ? [...activos].reverse().map(({ x, a }) => (/cambiaba de tren/.test(a.motivo) ? `En ${corto(x.averia.stop_id)}, donde ibas a cambiar de tren, hay ${queEs(x.averia).replace(/^el /, "un ").replace(/^la /, "una ")} averiado.` : `${queEs(x.averia).replace(/^./, (c) => c.toUpperCase())} ${x.averia.stop_id === t.destino || x.averia.stop_id === t.origen ? "de tu andén " : ""}en ${corto(x.averia.stop_id)}${viaP && x.averia.stop_id === t.destino ? ` (vía ${viaP})` : ""} no funciona.`)).join(" ")
    : "Tu trayecto no tiene avisos.";

  const queHacerTxt = (() => {
    switch (plan.tipo) {
      case "otro_tren": {
        const [ida, vuelta] = plan.tramos;
        return `No bajes en ${nomDestino}. Sigue hasta ${nombreCorto(ida!.hasta)} y vuelve en la ${vuelta!.linea} de las ${vuelta!.sale}: entras en ${nomDestino} por la vía ${vuelta!.via_llegada ?? "?"}, que tiene su ascensor en servicio.`;
      }
      case "dentro_de_la_estacion": return `Baja en ${nomDestino} como siempre y sal en ascensor: el de tu andén y el del vestíbulo funcionan.`;
      case "estacion_cercana": return `${plan.pasos[1] ?? ""} Pide asistencia para seguir hasta ${nomDestino}.`.trim();
      case "solo_asistencia": return `Pide asistencia en ${nomDestino}: es una solicitud y Renfe la confirma.`;
      default: return "Tu camino de siempre funciona.";
    }
  })();

  const llegaDestino = plan.llegada && plan.llegada_a && porNombre(plan.llegada_a) === t.destino;
  const llegareTxt = llegaDestino ? `Sí. A las ${ll.llegada}.` : plan.llegada ? `A ${nombreCorto(plan.llegada_a ?? "")}, a las ${plan.llegada}.` : "Con asistencia.";
  const retrasoTxt = llegaDestino
    ? ll.minutos_de_mas && ll.minutos_de_mas > 0 ? `${ll.minutos_de_mas} minutos más tarde.${ll.retraso_min ? ` Incluye ${ll.retraso_min} min de retraso en directo.` : ""}` : "A tu hora de siempre."
    : plan.llegada ? `No llegas a ${nomDestino} sin ayuda: pide asistencia.` : `Pide asistencia para llegar a ${nomDestino}.`;
  const estacionCambio = plan.tipo === "otro_tren" ? nombreCorto(plan.tramos[0]?.hasta ?? "") : null;
  const barras = llegaDestino && habitualLlega && plan.tramos[0]
    ? { habitual: habitualLlega, hoySale: plan.tramos[0].sale, hoyLlega: ll.llegada ?? plan.llegada!, etiquetaHabitual: "De siempre", etiquetaHoy: estacionCambio ? `Hoy, por ${estacionCambio}` : "Hoy" }
    : null;

  const cierre = resueltos[0]?.x ?? null;
  const noti = estado === "via_libre" && cierre
    ? `Vía libre: ${queEs(cierre.averia)} ${cierre.averia.stop_id === t.destino ? "de tu andén " : ""}en ${corto(cierre.averia.stop_id)} ya funciona.`
    : activos.length
      ? `${/cambiaba de tren/.test(avisoP!.motivo) ? `Tu plan cambia: en ${corto(principal!.stop_id)} hay ${queEs(principal!).replace(/^el /, "un ").replace(/^la /, "una ")} averiado.` : `${queEs(principal!).replace(/^./, (c) => c.toUpperCase())} ${dondeP} no funciona.`} ${plan.tipo === "solo_asistencia" || plan.tipo === "estacion_cercana" ? "Te ayudamos a llegar." : plan.tipo === "dentro_de_la_estacion" ? "Usa el ascensor, que funciona." : "Tienes otro camino."}`
      : "Sin avisos para tu trayecto.";
  const oficialesAqui = (oficiales?.dato ?? []).filter((o) => principal && o.stop_id === principal.stop_id);
  const voz = `Qué pasa: ${quePasaTxt} Qué hacer: ${queHacerTxt} ¿Llegaré? ${llegareTxt} ${retrasoTxt}`.replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => (m === "00" ? `${h} en punto` : `${h} y ${Number(m)}`));
  const resumen: Texto = plan.tramos.length
    ? [{ t: corto(t.origen) }, ...plan.tramos.flatMap((x, i) => [{ linea: x.linea }, { t: `→ ${nombreCorto(x.hasta)}${i === plan.tramos.length - 1 && plan.llegada ? ` · ${plan.llegada}` : ""}` }])]
    : [{ t: `${corto(t.origen)} → ${nomDestino} · ${plan.tipo === "solo_asistencia" ? "con asistencia" : "sin tren"}` }];
  const ultimo = plan.tramos.at(-1);
  const siFalla = siFallaUI(plan, t, abiertas, oficiales?.dato ?? [], nomDestino);
  const averiados = new Map<string, Set<string>>();
  for (const a of abiertas) averiados.set(a.stop_id, new Set([...(averiados.get(a.stop_id) ?? []), a.elemento]));
  for (const o of oficiales?.dato ?? []) { const el = o.stop_id ? elementoDeAviso(o, modelo) : null; if (el && o.stop_id) averiados.set(o.stop_id, new Set([...(averiados.get(o.stop_id) ?? []), el])); }

  return {
    estado, proximo, origen: enDirecto ? "directo" : "respuesta guardada",
    fuentes: `Horario: ${horario.fuente}, ${horario.fecha} · Retrasos: ${rt ? `GTFS-RT (${rt.origen})` : "no disponibles"} · Avisos oficiales: ${oficiales ? `GTFS-RT (${oficiales.origen})` : "no disponibles"}`,
    viajera: {
      notificacion: { hora: avisoP?.hora ?? reloj, texto: noti },
      trayecto: { origen: corto(t.origen), destino: nomDestino, linea: t.linea, sale: t.sale ?? "", saleDeCasa: t.sale_de_casa ?? "" },
      respuestas: { quePasa: conLineas(quePasaTxt), queHacer: conLineas(queHacerTxt), llegare: llegareTxt, retraso: retrasoTxt, barras },
      confirmacion: activos[0] ? `Confirmado por el centro de control · ${activos[0].x.hora}` : "Sin avisos del centro de control",
      voz,
      asistencia: "Solicitud enviada. Te confirmaremos si hay personal disponible.",
      avisoOficial: oficialesAqui.length
        ? { titulo: "Aviso oficial ya publicado", texto: oficialesAqui[0]!.texto, nota: `GTFS-RT de Renfe (${oficiales!.origen}). Texto libre, sin camino alternativo.` }
        : { titulo: "Aviso oficial · así se publicaría", texto: principal ? avisoOficialSimulado(principal) : "Sin avisos.", nota: "Simulado con el formato del feed de Renfe: ahora no hay un aviso oficial publicado de esta avería. Texto libre, sin camino alternativo." },
      viaLibre: cierre
        ? {
            hora: cierre.cerrada!, notificacion: noti, etiqueta: `Vía libre · ${corto(cierre.averia.stop_id)}${viaP && cierre.averia.stop_id === t.destino ? `, vía ${viaP}` : ""}`,
            titulo: `${queEs(cierre.averia).replace(/^./, (c) => c.toUpperCase())} ${cierre.averia.stop_id === t.destino ? "de tu andén " : ""}en ${corto(cierre.averia.stop_id)} ya funciona.`,
            texto: abiertas.length && plan.tipo !== "sin_cambios" ? `Hoy, tu camino: ${planEnCorto(plan)}.` : "Mañana, tu trayecto de siempre.",
            confirmacion: `Confirmado por el personal de estación · ${cierre.cerrada}`,
          }
        : { hora: reloj, notificacion: "", etiqueta: "", titulo: "", texto: "", confirmacion: "" },
    },
    plan: {
      tipo: plan.tipo,
      tabFalla: siFalla.tab,
      resumen,
      llegada: plan.llegada ?? "",
      pasos: pasosUI(plan, t, habitualLlega),
      supuesto: plan.supuesto ? "Recorrido supuesto (sin plano oficial)" : "Recorrido según el horario oficial",
      comprobado: !plan.llegada
        ? "No hay ahora un camino sin escalones comprobado: pide asistencia."
        : (plan.datos ?? []).every((d) => d.confirmado)
          ? "Hemos comprobado estación, ascensor y tren: todo el viaje es accesible."
          : "Hay datos sin confirmar: no damos el viaje por accesible hasta confirmarlos. Si lo necesitas, pide asistencia.",
      datos: plan.datos ?? [],
      llegadaAnden: ultimo?.via_llegada ? `${nombreCorto(ultimo.hasta)}: llegas por la vía ${ultimo.via_llegada} · ascensor en servicio` : plan.llegada_a ? `${nombreCorto(plan.llegada_a)}: ${plan.llegada ? `llegas a las ${plan.llegada}` : "con asistencia"}` : `${nomDestino}: con asistencia`,
      mapa: mapaUI(plan, t),
      siFalla: siFalla.ui,
    },
    esquemas: esquemasDelPlan(plan, t, averiados),
  };
}

// ---------- Opciones del alta ----------

const ESTACIONES_ALTA = ["37012", "37002", "37001", "60200", "18101", "18000"];

export function opcionesAlta(): OpcionesAlta {
  const { horario } = datos();
  const est = ESTACIONES_ALTA.filter((s) => horario.paradas[s]).map((s) => ({ stop_id: s, nombre: corto(s) }));
  const trenes: OpcionesAlta["trenes"] = {};
  for (const o of est) for (const d of est) {
    if (o.stop_id === d.stop_id) continue;
    const lista = viajesEntre(horario, o.stop_id, d.stop_id)
      .map(({ viaje, i, j }) => ({ sale: viaje.paradas[i]![2], llega: viaje.paradas[j]![1], linea: `C-${viaje.linea.replace(/^C/, "").replace(/[a-z]$/, "")}`, accesible: viaje.accesible }))
      .filter((x) => x.sale >= 6 * 60 + 30 && x.sale <= 9 * 60 + 30)
      .sort((a, b) => a.sale - b.sale)
      .map((x) => ({ sale: aHora(x.sale), llega: aHora(x.llega), linea: x.linea, accesible: x.accesible }));
    if (lista.length) trenes[`${o.stop_id}-${d.stop_id}`] = lista;
  }
  return { estaciones: est.filter((e) => e.stop_id !== "18000"), destinos: est.filter((e) => ["18000", "18101"].includes(e.stop_id)), trenes };
}

export { altaPorDefecto } from "../demo/vista";

// ---------- Previas e instantáneas (modo sin red) ----------

/** Averías de partida del escenario (B parte de la de A, ya registrada). */
export function previasDe(id: IdEscenario): AveriaDemo[] {
  const e = escenarioDemo(id);
  const trayectos = trayectosConAlta(null);
  const res: AveriaDemo[] = [];
  e.previas.forEach((p, i) => {
    const a = averiaLocal(`VL-${id}${String(i + 1).padStart(3, "0")}`, p, res.map((x) => x.averia), p.hora);
    res.push({ averia: a, avisos: avisosDe(a, res.map((x) => x.averia), trayectos, p.hora), hora: p.hora, cerrada: null, previa: p.nota });
  });
  return res;
}

const cacheInstantaneas = new Map<IdEscenario, Promise<Instantanea>>();

/** El escenario entero calculado con la respuesta guardada del modelo y sin red: lo que se ve si fallan la red o la API. */
export function instantanea(id: IdEscenario): Promise<Instantanea> {
  let p = cacheInstantaneas.get(id);
  if (!p) {
    p = (async () => {
      const e = escenarioDemo(id);
      const previas = previasDe(id);
      const clasificacion = await vistaClasificacion(e.llamada.texto, previas.map((x) => x.averia), { entorno: {}, hora: e.llamada.hora });
      const reg = clasificacion.registrable!;
      const personas = clasificacion.prioridad.dicho ?? "no";
      const hora = e.reloj[1]!.hora;
      const averia = averiaLocal(`VL-${id}-DEMO`, { ...reg, personas_dentro: personas }, previas.map((x) => x.averia), e.llamada.hora);
      const registro = vistaRegistro(averia, hora, e.reloj[2]!.hora, previas, altaPorDefecto(e.perfil), "respuesta guardada", "Sin conexión con la API: registro calculado con la respuesta guardada.");
      const abiertas = [...previas.map((x) => x.averia), averia];
      const cierreClasificacion = await vistaClasificacion(e.cierre.texto, abiertas, { entorno: {} });
      const avisados = registro.demo.avisos.length;
      const cierre: VistaCierre = { id: averia.id, hora: e.cierre.hora, avisados, mensaje: `Avería cerrada. Hemos avisado a ${avisados} ${avisados === 1 ? "persona" : "personas"}: vía libre.`, origen: "respuesta guardada", aviso: "Sin conexión con la API: cierre calculado con la respuesta guardada." };
      const alta = altaPorDefecto(e.perfil);
      const todas = [...previas, registro.demo];
      const viajera = {
        antes: await vistaViajera(alta, previas, e.llamada.hora, { enDirecto: false }),
        avisada: await vistaViajera(alta, todas, e.reloj[2]!.hora, { enDirecto: false }),
        cerrada: await vistaViajera(alta, todas.map((x) => (x.averia.id === averia.id ? { ...x, cerrada: e.cierre.hora } : x)), e.cierre.hora, { enDirecto: false }),
      };
      return { clasificacion, registro, cierreClasificacion, cierre, previas, viajera };
    })();
    cacheInstantaneas.set(id, p);
  }
  return p;
}

export async function instantaneas(): Promise<Record<IdEscenario, Instantanea>> {
  const [A, B, C] = await Promise.all(escenariosDemo.map((e) => instantanea(e.id)));
  return { A: A!, B: B!, C: C! };
}

export { nombreCortoNivel };

// ---------- Rutas sin escalones a cualquier estación del piloto (Fase 2) ----------

export interface TrenProximo { hora: string; linea: string; destino: string; accesible: boolean | null }
export interface VistaRuta { hay: boolean; tren: string | null; llegada: string | null; pasos: string[]; texto: string; proximos: TrenProximo[] }
export const FUENTE_PROXIMOS = "Horario GTFS de Renfe (CC BY 4.0)";

/** Los n siguientes trenes de origen hacia destino (línea y sentido) desde la hora del reloj, del GTFS real de Renfe. */
export function proximosTrenes(origen: string, destino: string, reloj: string, n = 4): TrenProximo[] {
  const { horario } = datos();
  const ahora = aMinutos(reloj);
  return viajesEntre(horario, origen, destino)
    .map(({ viaje, i }) => ({ viaje, sale: viaje.paradas[i]![2] }))
    .filter((x) => x.sale >= ahora)
    .sort((a, b) => a.sale - b.sale)
    .slice(0, n)
    .map(({ viaje, sale }) => ({ hora: aHora(sale), linea: `C-${viaje.linea.replace(/^C-?/, "").replace(/[a-z]$/, "")}`, destino: corto(viaje.paradas[viaje.paradas.length - 1]![0]), accesible: viaje.accesible }));
}
export const SIN_RUTA = "No hay ruta sin escalones: pide asistencia.";

/** Estaciones del piloto: las del modelo (`estaciones.json`) y las paradas de la C-3 y la C-4 del horario. */
export function opcionesRuta(): { stop_id: string; nombre: string }[] {
  const { horario, modelo } = datos();
  const ids = new Set(modelo.estaciones.map((e) => e.stop_id).filter((s) => horario.paradas[s]));
  for (const r of Object.values(horario.rutas)) if (/^C-?[34]/i.test(r.linea)) for (const s of r.paradas) ids.add(s);
  return [...ids].map((s) => ({ stop_id: s, nombre: corto(s) })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Primer tren directo desde la hora del reloj y su plan sin escalones con las averías abiertas de la demo. */
export function rutaSinEscalones(origen: string, destino: string, reloj: string, todas: AveriaDemo[]): VistaRuta {
  const { horario, modelo } = datos();
  const ahora = aMinutos(reloj);
  const abiertas = todas.filter((x) => (aMinutos(x.hora) <= ahora || x.previa) && !(x.cerrada !== null && aMinutos(x.cerrada) <= ahora)).map((x) => x.averia);
  const viajes = viajesEntre(horario, origen, destino)
    .map(({ viaje, i }) => ({ viaje, sale: viaje.paradas[i]![2] }))
    .filter((x) => x.sale >= ahora)
    .sort((a, b) => a.sale - b.sale);
  const primero = viajes[0];
  const proximos = origen === destino ? [] : proximosTrenes(origen, destino, reloj);
  if (!primero || origen === destino) return { hay: false, tren: null, llegada: null, pasos: [], texto: SIN_RUTA, proximos };
  const linea = `C-${primero.viaje.linea.replace(/^C-?/, "").replace(/[a-z]$/, "")}`;
  const t = { origen, destino, linea, sale: aHora(primero.sale) };
  const plan = planAlternativo(t, abiertas, horario, modelo, [], { irisConsultado: reloj });
  if (plan.tipo === "solo_asistencia" || plan.pasos.length === 0) return { hay: false, tren: `${linea} de las ${t.sale}`, llegada: null, pasos: plan.pasos, texto: SIN_RUTA, proximos };
  const sinConfirmar = (plan.datos ?? []).some((d) => !d.confirmado);
  return {
    hay: true, tren: `${linea} de las ${t.sale}`, llegada: plan.llegada, pasos: plan.pasos, proximos,
    texto: sinConfirmar ? "Hay datos sin confirmar: no damos el viaje por accesible hasta confirmarlos. Si lo necesitas, pide asistencia." : "Hemos comprobado estación, ascensor y tren.",
  };
}

/** Elementos de cada estación del modelo (`estaciones.json`) para «Reportar incidencia»: ascensores, escaleras y tramos sin escalones. */
export function elementosReporte(): Record<string, string[]> {
  const { modelo } = datos();
  return Object.fromEntries(modelo.estaciones.map((e) => [e.stop_id, [...e.ascensores, ...(e.escaleras ?? []), ...(e.sin_escalones ?? [])].map((c) => c.id)]));
}
