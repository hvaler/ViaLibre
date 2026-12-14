/**
 * `planAlternativo` y `llegare`.
 *
 * Regla, en este orden:
 *   1. Camino sin escalones dentro de la estación de destino con los ascensores que funcionan.
 *   2. Otro tren que llegue al mismo destino por otro andén con ascensor, con un transbordo en una estación del
 *      modelo cuyo camino sin escalones funcione (ni avería abierta ni aviso oficial), al menos 5 min para cambiar y
 *      tren accesible según el GTFS (`wheelchair_accessible = 1`).
 *   3. La estación accesible más cercana de la misma línea (GTFS `wheelchair_boarding = 1`, sin averías ni avisos).
 *   Siempre: «Pedir asistencia» (una solicitud, sin prometerla).
 */
import type { AvisoOficial, Llegare, Plan, TramoPlan, Trayecto } from "../dominio";
import { buscarElemento } from "./buscar";
import { andenesAccesibles } from "./averias";
import { andenDeViaje, andenPorVia, type AndenYVia, estacionDelModelo, type EstacionModelo, inventarioDe, type ModeloEstaciones } from "./estaciones";
import { esDeLaLinea, type Horario, indiceParada, type Viaje } from "./horario";
import { aHora, aMinutos, lineaBase, normalizar } from "./texto";

export const CAMBIO_MINIMO = 5;

export interface AveriaParaPlan { stop_id: string; elemento: string; cerrada_en?: string | null }

export const TREN_NO_ACCESIBLE = "Según el horario oficial, este tren no consta como accesible.";

/** El tren habitual del trayecto: el de su línea que sale del origen a su hora y pasa después por el destino. */
export function trenHabitual(trayecto: Pick<Trayecto, "origen" | "destino" | "linea" | "sale">, horario: Horario): { viaje: Viaje; i: number; j: number; sale: number; llega: number } | null {
  if (!trayecto.sale) return null;
  const sale = aMinutos(trayecto.sale);
  let mejor: { viaje: Viaje; i: number; j: number; sale: number; llega: number } | null = null;
  for (const viaje of horario.viajes) {
    if (!esDeLaLinea(viaje, trayecto.linea)) continue;
    const i = indiceParada(viaje, trayecto.origen);
    if (i < 0) continue;
    const j = viaje.paradas.findIndex(([s], k) => k > i && s === trayecto.destino);
    if (j < 0) continue;
    const s = viaje.paradas[i]![2];
    if (s < sale) continue;
    if (!mejor || s < mejor.sale) mejor = { viaje, i, j, sale: s, llega: viaje.paradas[j]![1] };
  }
  return mejor;
}

/** El elemento de un aviso oficial («ASCENSOR 3 … FUERA DE SERVICIO») si el modelo lo conoce. */
export function elementoDeAviso(aviso: Pick<AvisoOficial, "stop_id" | "texto">, modelo: ModeloEstaciones): string | null {
  if (!aviso.stop_id) return null;
  const el = buscarElemento(inventarioDe(modelo).filter((e) => e.stop_id === aviso.stop_id), aviso.texto);
  return el.estado === "ok" ? el.valor!.codigo : null;
}

function nombreDe(horario: Horario, stopId: string): string {
  return horario.paradas[stopId]?.nombre ?? stopId;
}

/** Nombre corto para el texto: «Madrid-Atocha Cercanías» → «Atocha». */
export function nombreCorto(nombre: string): string {
  return nombre.replace(/^Madrid-/, "").replace(/ Cercanías$/, "").replace(/-Clara Campoamor$/, "");
}

/** «la vía 7» o, sin número de vía, el nombre del andén. */
function dondeLlega(a: AndenYVia): string {
  return a.via !== null ? `la vía ${a.via}` : a.anden.nombre;
}

function linea(v: Viaje): string {
  return `C-${lineaBase(v.linea).slice(1)}`;
}

/** Ascensores del camino sin escalones de la entrada a un andén (para los pasos en texto). */
function caminoHasta(e: EstacionModelo, anden: string, averiados: Set<string>): string[] {
  const aristas = [...e.ascensores.filter((a) => !averiados.has(a.id)).map((a) => ({ id: a.id, c: a.conecta })), ...(e.sin_escalones ?? []).map((a) => ({ id: "", c: a.conecta }))];
  const inicio = e.niveles.filter((n) => n.tipo === "calle").map((n) => n.id);
  const desde = inicio.length ? inicio : e.niveles.filter((n) => n.tipo === "vestibulo").map((n) => n.id);
  const previo = new Map<string, { de: string; por: string }>();
  const visto = new Set(desde);
  const cola = [...desde];
  while (cola.length) {
    const n = cola.shift()!;
    if (n === anden) break;
    for (const { id, c } of aristas) {
      const otro = c[0] === n ? c[1] : c[1] === n ? c[0] : null;
      if (otro && !visto.has(otro)) { visto.add(otro); previo.set(otro, { de: n, por: id }); cola.push(otro); }
    }
  }
  const usados: string[] = [];
  for (let n = anden; previo.has(n); n = previo.get(n)!.de) if (previo.get(n)!.por) usados.unshift(previo.get(n)!.por);
  return usados;
}

/**
 * Plan alternativo del trayecto con las averías abiertas y los avisos oficiales del momento. Devuelve los pasos en
 * texto, la hora de llegada, los trenes y lo que se descartó (y por qué).
 */
export function planAlternativo(
  trayecto: Pick<Trayecto, "origen" | "destino" | "linea" | "sale" | "via_llegada">,
  averias: AveriaParaPlan[],
  horario: Horario,
  modelo: ModeloEstaciones,
  avisosOficiales: Pick<AvisoOficial, "stop_id" | "texto">[] = [],
  opciones: { cambioMinimo?: number; irisConsultado?: string } = {},
): Plan {
  const plan = calcularPlan(trayecto, averias, horario, modelo, avisosOficiales, opciones);
  return { ...plan, datos: datosDelPlan(plan, trayecto, averias, modelo, opciones.irisConsultado) };
}

/** Un dato por tren (accesible según el GTFS o sin confirmar) y por ascensor del camino final (estado en IRIS y hora). */
export function datosDelPlan(
  plan: Plan,
  trayecto: Pick<Trayecto, "destino">,
  averias: AveriaParaPlan[],
  modelo: ModeloEstaciones,
  irisConsultado?: string,
): { texto: string; confirmado: boolean }[] {
  const datos = plan.tramos.map((t) => ({
    texto: `Tren ${t.linea} de las ${t.sale} · ${t.accesible === true ? "accesible según el horario oficial de Renfe" : "accesibilidad sin confirmar"}`,
    confirmado: t.accesible === true,
  }));
  const ultimo = plan.tramos.at(-1);
  const destino = estacionDelModelo(modelo, trayecto.destino);
  if (destino && ultimo?.anden_llegada && plan.tipo !== "estacion_cercana") {
    const rotos = new Set(averias.filter((a) => !a.cerrada_en && a.stop_id === destino.stop_id).map((a) => a.elemento));
    const donde = ultimo.via_llegada !== null ? `de la vía ${ultimo.via_llegada}` : `del andén`;
    const camino = caminoHasta(destino, ultimo.anden_llegada, rotos);
    camino.forEach((id, i) => {
      const cual = i === camino.length - 1 ? `Ascensor ${donde}` : "Ascensor del vestíbulo";
      datos.push(irisConsultado
        ? { texto: `${cual} (${id}) · en servicio · confirmado en IRIS · ${irisConsultado}`, confirmado: true }
        : { texto: `${cual} (${id}) · sin confirmar`, confirmado: false });
    });
  }
  return datos;
}

function calcularPlan(
  trayecto: Pick<Trayecto, "origen" | "destino" | "linea" | "sale" | "via_llegada">,
  averias: AveriaParaPlan[],
  horario: Horario,
  modelo: ModeloEstaciones,
  avisosOficiales: Pick<AvisoOficial, "stop_id" | "texto">[],
  opciones: { cambioMinimo?: number },
): Plan {
  const cambio = opciones.cambioMinimo ?? CAMBIO_MINIMO;
  const abiertas = averias.filter((a) => !a.cerrada_en);
  const avisos: string[] = [];
  const descartes: string[] = [];
  const pedirAsistencia = "Si lo necesitas, pide asistencia: es una solicitud y Renfe la confirma.";

  // Averiados por estación (averías abiertas y avisos oficiales con elemento conocido); estaciones con aviso oficial.
  const averiados = new Map<string, Set<string>>();
  const conAviso = new Set<string>();
  for (const a of abiertas) averiados.set(a.stop_id, new Set([...(averiados.get(a.stop_id) ?? []), a.elemento]));
  for (const av of avisosOficiales) {
    if (!av.stop_id) continue;
    conAviso.add(av.stop_id);
    const el = elementoDeAviso(av, modelo);
    if (el) averiados.set(av.stop_id, new Set([...(averiados.get(av.stop_id) ?? []), el]));
  }
  const tieneIncidencia = (s: string) => (averiados.get(s)?.size ?? 0) > 0 || conAviso.has(s);

  const habitual = trenHabitual(trayecto, horario);
  const destino = estacionDelModelo(modelo, trayecto.destino);
  const nomDestino = nombreCorto(nombreDe(horario, trayecto.destino));
  const base = { tramos: [] as TramoPlan[], descartes, asistencia: "Pedir asistencia" as const, avisos };

  if (!habitual) {
    // Sin hora de tren: si se sabe la vía de llegada, al menos se comprueba el camino sin escalones de ese andén.
    const anden = destino && trayecto.via_llegada !== undefined ? andenPorVia(destino, trayecto.via_llegada) : null;
    if (destino && anden) {
      const ok = andenesAccesibles(destino, averiados.get(destino.stop_id) ?? new Set()).has(anden.id);
      return {
        ...base, tipo: ok ? "sin_cambios" : "solo_asistencia",
        pasos: [ok ? `Llegas a ${nomDestino} por la vía ${trayecto.via_llegada}: su camino sin escalones funciona.` : `La vía ${trayecto.via_llegada} de ${nomDestino} no tiene ahora camino sin escalones.`, pedirAsistencia],
        llegada: null, llegada_a: nombreDe(horario, trayecto.destino), supuesto: "Asignación de ascensores a andenes supuesta: sin plano oficial.",
      };
    }
    const cual = trayecto.sale ? `de la ${trayecto.linea} de las ${trayecto.sale}` : `de la ${trayecto.linea}: el trayecto no tiene hora de salida`;
    return { ...base, tipo: "solo_asistencia", pasos: [`No encuentro el tren ${cual}.`, pedirAsistencia], llegada: null, llegada_a: null };
  }
  if (habitual.viaje.accesible !== true) avisos.push(TREN_NO_ACCESIBLE);

  const tramoHabitual = (hasta: number, anden: AndenYVia | null): TramoPlan => ({
    linea: linea(habitual.viaje), viaje: habitual.viaje.id,
    desde: nombreDe(horario, trayecto.origen), sale: aHora(habitual.sale),
    hasta: nombreDe(horario, habitual.viaje.paradas[hasta]![0]), llega: aHora(habitual.viaje.paradas[hasta]![1]),
    accesible: habitual.viaje.accesible, anden_llegada: anden?.anden.id ?? null, via_llegada: anden?.via ?? null,
  });

  if (!destino) {
    avisos.push(`${nomDestino} no está en el modelo de estaciones: no se puede comprobar el camino dentro de la estación.`);
    return { ...base, tipo: "sin_cambios", tramos: [tramoHabitual(habitual.j, null)], pasos: [`Tu tren llega a ${nomDestino} a las ${aHora(habitual.llega)}.`, pedirAsistencia], llegada: aHora(habitual.llega), llegada_a: nombreDe(horario, trayecto.destino) };
  }

  const nombreParada = (s: string) => nombreDe(horario, s);
  const rotosDestino = averiados.get(destino.stop_id) ?? new Set<string>();
  const accesiblesDestino = andenesAccesibles(destino, rotosDestino);
  const porVia = trayecto.via_llegada !== undefined ? andenPorVia(destino, trayecto.via_llegada) : null;
  const andenHabitual: AndenYVia | null = porVia
    ? { anden: porVia, via: trayecto.via_llegada! }
    : andenDeViaje(destino, habitual.viaje, habitual.j, nombreParada);
  if (conAviso.has(destino.stop_id) && rotosDestino.size === 0) avisos.push(`Hay un aviso oficial de Renfe en ${nomDestino}.`);

  // 1. Camino dentro de la estación
  if (andenHabitual && accesiblesDestino.has(andenHabitual.anden.id)) {
    const tramo = tramoHabitual(habitual.j, andenHabitual);
    if (rotosDestino.size === 0) {
      return { ...base, tipo: "sin_cambios", tramos: [tramo], pasos: [`Tu tren llega a ${nomDestino} a las ${aHora(habitual.llega)} por ${dondeLlega(andenHabitual)}. El camino sin escalones funciona.`, pedirAsistencia], llegada: aHora(habitual.llega), llegada_a: nombreDe(horario, trayecto.destino) };
    }
    const ascensores = caminoHasta(destino, andenHabitual.anden.id, rotosDestino);
    return {
      ...base, tipo: "dentro_de_la_estacion", tramos: [tramo],
      pasos: [`Baja en ${nomDestino} como siempre (${aHora(habitual.llega)}, ${dondeLlega(andenHabitual)}).`, ascensores.length ? `Sal por ${[...ascensores].reverse().join(" y ")}, que funciona${ascensores.length > 1 ? "n" : ""}.` : "El camino sin escalones de tu andén funciona.", pedirAsistencia],
      llegada: aHora(habitual.llega), llegada_a: nombreDe(horario, trayecto.destino), supuesto: "Asignación de ascensores a andenes supuesta: sin plano oficial.",
    };
  }
  if (!andenHabitual) avisos.push(`No sé por qué andén llega tu tren a ${nomDestino}.`);

  // 2. Otro tren que llegue al destino por otro andén con ascensor
  let mejor: { tramos: TramoPlan[]; llega: number; pasos: string[] } | null = null;
  const vistas = new Set<string>();
  for (let k = habitual.i + 1; k < habitual.viaje.paradas.length; k++) {
    const t = habitual.viaje.paradas[k]![0];
    if (t === trayecto.destino || vistas.has(t)) continue;
    vistas.add(t);
    const estT = estacionDelModelo(modelo, t);
    const nomT = nombreCorto(nombreDe(horario, t));
    if (tieneIncidencia(t)) { descartes.push(`${nomT}: tiene ${averiados.get(t)?.size ? "un ascensor averiado" : "un aviso oficial de Renfe"} ahora; no se propone cambiar allí.`); continue; }
    if (!estT) continue;
    if (horario.paradas[t]?.accesible !== 1) { descartes.push(`${nomT}: no consta como accesible en el GTFS.`); continue; }
    const llegaT = habitual.viaje.paradas[k]![1];
    const andenT = andenDeViaje(estT, habitual.viaje, k, nombreParada);
    const accesiblesT = andenesAccesibles(estT, new Set());
    const idT = andenT?.anden.id ?? null;
    for (const v of horario.viajes) {
      if (v.id === habitual.viaje.id) continue;
      const a = indiceParada(v, t);
      if (a < 0) continue;
      const b = v.paradas.findIndex(([s], x) => x > a && s === trayecto.destino);
      if (b < 0) continue;
      const saleT = v.paradas[a]![2];
      if (saleT < llegaT) continue;
      const llega = v.paradas[b]![1];
      if (mejor && llega >= mejor.llega) continue;
      const etiqueta = `${linea(v)} de las ${aHora(saleT)} desde ${nomT}`;
      if (saleT - llegaT < cambio) { descartes.push(`${etiqueta}: solo ${saleT - llegaT} min para cambiar (mínimo ${cambio}).`); continue; }
      if (v.accesible !== true) { descartes.push(`${etiqueta}: el tren no consta como accesible en el GTFS.`); continue; }
      const andenSalidaT = andenDeViaje(estT, v, a, nombreParada);
      const idSalida = andenSalidaT?.anden.id ?? null;
      if (idT && idSalida && idT !== idSalida && !(accesiblesT.has(idT) && accesiblesT.has(idSalida))) { descartes.push(`${etiqueta}: no hay camino sin escalones entre andenes en ${nomT}.`); continue; }
      const andenLlega = andenDeViaje(destino, v, b, nombreParada);
      if (!andenLlega || !accesiblesDestino.has(andenLlega.anden.id)) { descartes.push(`${etiqueta}: llega a ${nomDestino} por un andén sin acceso sin escalones.`); continue; }
      const mismoAnden = idT !== null && idT === idSalida;
      mejor = {
        llega,
        tramos: [tramoHabitual(k, andenT), { linea: linea(v), viaje: v.id, desde: nombreDe(horario, t), sale: aHora(saleT), hasta: nombreDe(horario, trayecto.destino), llega: aHora(llega), accesible: true, anden_llegada: andenLlega.anden.id, via_llegada: andenLlega.via }],
        pasos: [
          `No bajes en ${nomDestino}: sigue en la ${linea(habitual.viaje)} hasta ${nomT} (${aHora(llegaT)}).`,
          mismoAnden ? `En ${nomT}, cambia de vía en el mismo andén${andenSalidaT?.via ? ` (a la vía ${andenSalidaT.via})` : ""}: tienes ${saleT - llegaT} min.` : `En ${nomT}, cambia de andén por el camino sin escalones: tienes ${saleT - llegaT} min.`,
          `Vuelve en la ${linea(v)} de las ${aHora(saleT)}: es un tren accesible según el horario oficial.`,
          `Llegas a ${nomDestino} a las ${aHora(llega)} por ${dondeLlega(andenLlega)}, con su ascensor en servicio.`,
          pedirAsistencia,
        ],
      };
    }
  }
  if (mejor) {
    const usados = new Set(mejor.tramos.map((t) => t.viaje));
    const relevantes = descartes.filter((d) => !/^\S+ de las/.test(d) || !usados.has(d));
    return { ...base, descartes: relevantes, tipo: "otro_tren", tramos: mejor.tramos, pasos: mejor.pasos, llegada: aHora(mejor.llega), llegada_a: nombreDe(horario, trayecto.destino), supuesto: "Asignación de ascensores a andenes supuesta: sin plano oficial." };
  }

  // 3. Estación accesible más cercana de la misma línea
  let cercana: { k: number; dist: number } | null = null;
  for (let k = habitual.i + 1; k < habitual.viaje.paradas.length; k++) {
    const s = habitual.viaje.paradas[k]![0];
    if (s === trayecto.destino || horario.paradas[s]?.accesible !== 1 || tieneIncidencia(s)) continue;
    const dist = Math.abs(k - habitual.j) + (k > habitual.j ? 0.5 : 0);
    if (!cercana || dist < cercana.dist) cercana = { k, dist };
  }
  if (cercana) {
    const [s, llega] = habitual.viaje.paradas[cercana.k]!;
    const nom = nombreCorto(nombreDe(horario, s));
    return {
      ...base, tipo: "estacion_cercana", tramos: [tramoHabitual(cercana.k, null)],
      pasos: [`${nomDestino} no tiene ahora camino sin escalones a tu andén y no hay un cambio de tren seguro.`, `Baja en ${nom} (${aHora(llega)}): según el horario oficial es accesible y no tiene avisos.`, pedirAsistencia],
      llegada: aHora(llega), llegada_a: nombreDe(horario, s),
    };
  }
  return { ...base, tipo: "solo_asistencia", pasos: [`No hay ahora un camino sin escalones seguro hasta ${nomDestino}.`, `Pide asistencia en ${nomDestino}: es una solicitud y Renfe la confirma.`], llegada: null, llegada_a: null };
}

/** Retrasos de `trip_updates`: segundos por `trip_id`. */
export type Retrasos = Record<string, number>;

/**
 * ¿Llegaré? Hora de llegada del plan frente a la del tren habitual, con el retraso de `trip_updates` del último
 * tren del plan si lo hay.
 */
export function llegare(planNuevo: Pick<Plan, "llegada" | "tramos" | "tipo">, trenHabitualLlega: { viaje: string; llega: string } | null, retrasos: Retrasos = {}): Llegare {
  const ultimo = planNuevo.tramos[planNuevo.tramos.length - 1];
  const retraso = ultimo ? Math.round((retrasos[ultimo.viaje] ?? 0) / 60) : 0;
  if (!planNuevo.llegada) return { llegada: null, habitual: trenHabitualLlega?.llega ?? null, minutos_de_mas: null, retraso_min: 0, texto: "No sé a qué hora llegarás: pide asistencia." };
  const llega = aMinutos(planNuevo.llegada) + retraso;
  const habitual = trenHabitualLlega ? aMinutos(trenHabitualLlega.llega) : null;
  const mas = habitual === null ? null : llega - habitual;
  const conRetraso = retraso > 0 ? ` (con ${retraso} min de retraso del tren)` : "";
  const texto = mas === null ? `A las ${aHora(llega)}${conRetraso}.` : mas <= 0 ? `Sí. A las ${aHora(llega)}, a tu hora${conRetraso}.` : `Sí. A las ${aHora(llega)}, ${mas} minutos más tarde${conRetraso}.`;
  return { llegada: aHora(llega), habitual: trenHabitualLlega?.llega ?? null, minutos_de_mas: mas, retraso_min: retraso, texto };
}

/** Para mostrar: el texto normalizado de un descarte contiene la hora («8:29»). */
export function descarteDe(plan: Plan, hora: string): string | undefined {
  return plan.descartes.find((d) => normalizar(d).includes(normalizar(hora)));
}
