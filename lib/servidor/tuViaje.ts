/**
 * «Tu viaje» (Fase 2): trayecto por tramos con el horario GTFS real, próximos trenes de cada tramo, paso por
 * estaciones y, en cada estación del modelo (`datos/estaciones.json`), la ruta sin escalones de A a B para el plano 3D.
 * El plan es el de `planAlternativo`; el veredicto del recorrido, el de `veredictoRecorrido`.
 */
import { andenDeViaje, estacionDelModelo, type EstacionModelo } from "../reglas/estaciones";
import { indiceParada, viajesEntre, type Viaje } from "../reglas/horario";
import { nombreCorto, planAlternativo, type AveriaParaPlan } from "../reglas/plan";
import { aHora, aMinutos, lineaBase } from "../reglas/texto";
import { estadoEstacion, rutaInterior, veredictoRecorrido, type EstadoAscensor, type EstadoRecorrido, type Punto, type RolEstacion, type RutaInterior } from "../reglas/viaje";
import { datos } from "./contexto";
import { FUENTE_PROXIMOS, proximosTrenes, type TrenProximo } from "./vistas";

/** Colores de línea de Cercanías Madrid (texto blanco). */
export const COLOR_LINEA: Record<string, string> = { "C-3": "#952585", "C-4": "#2C2A86" };
const colorDe = (linea: string) => COLOR_LINEA[linea] ?? "#40474E";
const lineaTxt = (l: string) => `C-${lineaBase(l).slice(1)}`;

/** Avería del escenario A de la demo: ASCEN-03-C de Atocha (andén de las vías 5 y 6), aviso a las 7:41. */
export const AVERIA_DEMO = { stop_id: "18000", elemento: "ASCEN-03-C", desde: "7:38", hasta: "11:20", aviso: "7:41" } as const;
export const POR_DEFECTO = { origen: "37012", destino: "18000", hora: "7:55" } as const;
export const SUPUESTO_INTERIOR = "Recorrido supuesto: sin plano oficial";

export interface TramoViaje { linea: string; color: string; desde: string; hasta: string; sale: string; llega: string; accesible: boolean | null; viaLlegada: number | null }
export interface TrenPlano { via: number; hora: string; linea: string; color: string; llega: boolean }
export interface PlanoEstacion {
  stop_id: string;
  nombre: string;
  niveles: { id: string; tipo: string; nombre: string; nivel: number; vias: number[] }[];
  ascensores: { id: string; conecta: [string, string]; estado: "servicio" | "averiado" }[];
  escaleras: { id: string; conecta: [string, string] }[];
  a: Punto;
  b: Punto;
  ruta: RutaInterior | null;
  trenes: TrenPlano[];
  hora: string;
}
export interface EstacionViaje { rol: RolEstacion; stop_id: string; nombre: string; estado: string; tono: "ok" | "aviso" | "mal"; detalle: string; plano: PlanoEstacion | null }
export interface VistaTuViaje {
  origen: string;
  destino: string;
  hora: string;
  titulo: string;
  aviso: string | null;
  tramos: TramoViaje[];
  proximos: { tramo: string; trenes: TrenProximo[] }[];
  estaciones: EstacionViaje[];
  veredicto: { estado: EstadoRecorrido; titulo: string; motivos: string[] };
  pasos: string[];
  llegada: string | null;
  fuente: string;
}

const corto = (s: string) => nombreCorto(datos().horario.paradas[s]?.nombre ?? s);

/** Parada del viaje cuyo nombre corto coincide («Parla», «Madrid-Atocha Cercanías» → «Atocha»). */
function paradaPorNombre(viaje: Viaje, nombre: string, desde = 0): number {
  const n = nombreCorto(nombre);
  return viaje.paradas.findIndex(([s], k) => k >= desde && corto(s) === n);
}

/** Averías abiertas a una hora (la del escenario A de la demo, mientras está abierta). */
export function averiasA(hora: string): AveriaParaPlan[] {
  const m = aMinutos(hora);
  return m >= aMinutos(AVERIA_DEMO.desde) && m < aMinutos(AVERIA_DEMO.hasta) ? [{ stop_id: AVERIA_DEMO.stop_id, elemento: AVERIA_DEMO.elemento, cerrada_en: null }] : [];
}

function accesibleEstacion(stop: string): boolean | null {
  const a = datos().horario.paradas[stop]?.accesible;
  return a === 1 ? true : a === 2 ? false : null;
}

function inicioDe(e: EstacionModelo): Punto {
  return { nivel: (e.niveles.find((n) => n.tipo === "calle") ?? e.niveles.find((n) => n.tipo === "vestibulo") ?? e.niveles[0]!).id };
}

/** Los 4 trenes siguientes de un tramo vistos desde una estación (salida en el origen, llegada en el destino). */
function trenesTramo(desde: string, hasta: string, sale: string, en: "desde" | "hasta", via: number | null | undefined): TrenPlano[] {
  if (!via) return [];
  const { horario } = datos();
  return viajesEntre(horario, desde, hasta)
    .map(({ viaje, i, j }) => ({ viaje, sale: viaje.paradas[i]![2], t: en === "desde" ? viaje.paradas[i]![2] : viaje.paradas[j]![1] }))
    .filter((x) => x.sale >= aMinutos(sale))
    .sort((a, b) => a.sale - b.sale)
    .slice(0, 4)
    .map(({ viaje, t }) => ({ via, hora: aHora(t), linea: lineaTxt(viaje.linea), color: colorDe(lineaTxt(viaje.linea)), llega: en === "hasta" }));
}

export function vistaTuViaje(origen: string, destino: string, hora: string): VistaTuViaje {
  const { horario, modelo } = datos();
  const averias = averiasA(hora);
  const iris = averias.length ? AVERIA_DEMO.aviso : hora;
  const titulo = `${corto(origen)} → ${corto(destino)}`;
  const aviso = averias.length
    ? `Aviso a las ${AVERIA_DEMO.aviso}: el ascensor ${AVERIA_DEMO.elemento} de Atocha (andén de las vías 5 y 6) está averiado · IRIS · simulado.`
    : null;
  const vacio = (motivo: string): VistaTuViaje => ({
    origen, destino, hora, titulo, aviso, tramos: [], proximos: [], estaciones: [], pasos: [], llegada: null, fuente: FUENTE_PROXIMOS,
    veredicto: { estado: "sin-confirmar", titulo: "Sin confirmar", motivos: [motivo] },
  });
  if (origen === destino) return vacio("El origen y el destino son la misma estación.");

  const primero = viajesEntre(horario, origen, destino)
    .map(({ viaje, i }) => ({ viaje, sale: viaje.paradas[i]![2] }))
    .filter((x) => x.sale >= aMinutos(hora))
    .sort((a, b) => a.sale - b.sale)[0];
  if (!primero) return vacio("No hay tren directo desde esa hora en el horario de hoy.");

  const plan = planAlternativo({ origen, destino, linea: lineaTxt(primero.viaje.linea), sale: aHora(primero.sale) }, averias, horario, modelo, [], { irisConsultado: iris });
  if (plan.tramos.length === 0) {
    return { ...vacio("No hay ruta sin escalones: pide asistencia."), pasos: plan.pasos, veredicto: { estado: "no-accesible", titulo: "Recorrido no accesible", motivos: ["No hay ruta sin escalones: pide asistencia."] } };
  }

  // Paradas (stop_id) de cada tramo, a partir del viaje del GTFS.
  const tramosGtfs = plan.tramos.map((t) => {
    const viaje = horario.viajes.find((v) => v.id === t.viaje)!;
    const i = paradaPorNombre(viaje, t.desde);
    const j = paradaPorNombre(viaje, t.hasta, i + 1);
    return { t, viaje, i, j, desde: viaje.paradas[i]![0], hasta: viaje.paradas[j]![0] };
  });

  const tramos: TramoViaje[] = plan.tramos.map((t) => ({ linea: t.linea, color: colorDe(t.linea), desde: nombreCorto(t.desde), hasta: nombreCorto(t.hasta), sale: t.sale, llega: t.llega, accesible: t.accesible, viaLlegada: t.via_llegada }));
  const proximos = tramosGtfs.map(({ t, desde, hasta }) => ({ tramo: `${t.linea} · ${nombreCorto(t.desde)} → ${nombreCorto(t.hasta)}`, trenes: proximosTrenes(desde, hasta, t.sale, 4) }));

  // Estaciones: inicio, transbordos y final.
  const paradas: { rol: RolEstacion; stop: string; llegada?: (typeof tramosGtfs)[number]; salida?: (typeof tramosGtfs)[number] }[] = [];
  tramosGtfs.forEach((g, k) => {
    if (k === 0) paradas.push({ rol: "Inicio", stop: g.desde, salida: g });
    else paradas[paradas.length - 1]!.salida = g;
    paradas.push({ rol: k === tramosGtfs.length - 1 ? "Final" : "Transbordo", stop: g.hasta, llegada: g });
  });

  const ascensoresRuta: { id: string; estado: EstadoAscensor }[] = [];
  const estacionesCheck: { nombre: string; accesible: boolean | null }[] = [];
  const estaciones: EstacionViaje[] = paradas.map(({ rol, stop, llegada, salida }) => {
    const nombre = corto(stop);
    const accesible = accesibleEstacion(stop);
    const e = estacionDelModelo(modelo, stop);
    const averiadas = averias.filter((x) => x.stop_id === stop).map((x) => x.elemento);
    if (!e) {
      estacionesCheck.push({ nombre, accesible });
      const st = estadoEstacion({ accesible, averiadas, ruta: null, conPlano: false, irisConsultado: true });
      return { rol, stop_id: stop, nombre, ...st, plano: null, detalle: `${accesible ? "Estación accesible según el horario oficial de Renfe" : "Sin dato de accesibilidad en el horario oficial"}. No tenemos sus niveles en el piloto: sin plano interior.` };
    }
    const salidaAnden = salida ? andenDeViaje(e, salida.viaje, salida.i, (s) => horario.paradas[s]?.nombre ?? s) : null;
    const a: Punto | null = llegada ? (llegada.t.anden_llegada ? { nivel: llegada.t.anden_llegada, via: llegada.t.via_llegada } : null) : inicioDe(e);
    const b: Punto | null = salida ? (salidaAnden ? { nivel: salidaAnden.anden.id, via: salidaAnden.via } : null) : inicioDe(e);
    const ruta = a && b ? rutaInterior(e, a, b, new Set(averiadas)) : null;
    estacionesCheck.push({ nombre: ruta ? nombre : `${nombre} (sin camino sin escalones)`, accesible: ruta ? accesible : a && b ? false : null });
    for (const id of ruta?.ascensores ?? []) ascensoresRuta.push({ id, estado: iris ? "servicio" : "sin-confirmar" });
    const st = estadoEstacion({ accesible, averiadas, ruta, conPlano: true, irisConsultado: Boolean(iris) });
    const trenes = [
      ...(llegada ? trenesTramo(llegada.desde, llegada.hasta, llegada.t.sale, "hasta", a?.via) : []),
      ...(salida ? trenesTramo(salida.desde, salida.hasta, salida.t.sale, "desde", b?.via) : []),
    ];
    const detalle = ruta
      ? `${ruta.ascensores.length ? `Ascensores del camino: ${ruta.ascensores.join(", ")}, en servicio según IRIS · simulado (${iris})` : "Sin ascensores: el camino es en el mismo nivel"}${averiadas.length ? ` · ${averiadas.join(", ")} averiado, se evita` : ""}.`
      : "No hay camino sin escalones con los ascensores que funcionan.";
    return {
      rol, stop_id: stop, nombre, ...st, detalle,
      plano: {
        stop_id: stop, nombre,
        niveles: e.niveles.map((n) => ({ id: n.id, tipo: n.tipo, nombre: n.nombre, nivel: n.nivel ?? 0, vias: n.vias ?? [] })),
        ascensores: e.ascensores.map((x) => ({ id: x.id, conecta: x.conecta, estado: averiadas.includes(x.id) ? "averiado" : "servicio" })),
        escaleras: (e.escaleras ?? []).map((x) => ({ id: x.id, conecta: x.conecta })),
        a: a ?? inicioDe(e), b: b ?? inicioDe(e), ruta, trenes, hora: llegada?.t.llega ?? salida?.t.sale ?? hora,
      },
    };
  });

  const veredicto = veredictoRecorrido({
    estaciones: estacionesCheck,
    ascensores: ascensoresRuta,
    trenes: plan.tramos.map((t) => ({ nombre: `${t.linea} de las ${t.sale}`, accesible: t.accesible })),
  });
  return { origen, destino, hora, titulo, aviso, tramos, proximos, estaciones, veredicto, pasos: plan.pasos, llegada: plan.llegada, fuente: FUENTE_PROXIMOS };
}

export { indiceParada };
