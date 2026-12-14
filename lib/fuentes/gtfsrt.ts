/**
 * Adaptador del GTFS-RT de Renfe (público, sin clave): `alerts.json` y `trip_updates.json`, en vivo.
 *
 * Caché de 60 s, tiempo máximo de 5 s y validación con zod. Si falla, la última copia fechada de `datos/` y se dice
 * de cuándo es. Las copias las escribe `pnpm datos` al compilar.
 */
import { z } from "zod";
import type { AvisoOficial } from "../dominio";
import type { Retrasos } from "../reglas/plan";
import { cacheConCaducidad, type ConOrigen, leerJson, pedir, ultimaCopia } from "./comun";

export const URL_ALERTS = "https://gtfsrt.renfe.com/alerts.json";
export const URL_TRIP_UPDATES = "https://gtfsrt.renfe.com/trip_updates.json";
/** Página pública de Cercanías Madrid: a donde lleva «Ver aviso oficial» (el feed no trae enlace por aviso). */
export const URL_AVISO_OFICIAL = "https://www.renfe.com/es/es/cercanias/cercanias-madrid";
const TIEMPO_MS = 5_000;
const CACHE_MS = 60_000;

/** Estaciones de la demo cuyos avisos oficiales de ascensores se muestran: Parla, Atocha y Sol. */
export const ESTACIONES_DEMO = ["37012", "18000", "18101"];

const Traduccion = z.object({ translation: z.array(z.object({ text: z.string(), language: z.string().optional() })).min(1) });

export const FeedAlerts = z.object({
  header: z.object({ timestamp: z.union([z.string(), z.number()]) }),
  entity: z.array(z.object({
    id: z.string(),
    alert: z.object({
      activePeriod: z.array(z.object({ start: z.union([z.string(), z.number()]).optional(), end: z.union([z.string(), z.number()]).optional() })).optional(),
      informedEntity: z.array(z.object({ stopId: z.string().optional(), routeId: z.string().optional() })).optional(),
      headerText: Traduccion.optional(),
      descriptionText: Traduccion.optional(),
    }),
  })),
});
export type FeedAlerts = z.infer<typeof FeedAlerts>;

export const FeedTripUpdates = z.object({
  header: z.object({ timestamp: z.union([z.string(), z.number()]) }),
  entity: z.array(z.object({
    id: z.string(),
    tripUpdate: z.object({ trip: z.object({ tripId: z.string() }), delay: z.number().optional() }).optional(),
  })),
});

const aIso = (t: string | number) => new Date(Number(t) * 1000).toISOString();

/** Avisos de ascensores o escaleras del feed (todas las estaciones). */
export function avisosDeAscensores(feed: FeedAlerts): AvisoOficial[] {
  return feed.entity.flatMap((e) => {
    const texto = (e.alert.descriptionText ?? e.alert.headerText)?.translation[0]?.text.trim() ?? "";
    if (!/ascensor|escalera|elevador|montacargas/i.test(texto)) return [];
    const paradas = (e.alert.informedEntity ?? []).map((i) => i.stopId?.trim()).filter((s): s is string => Boolean(s));
    const inicio = e.alert.activePeriod?.[0]?.start;
    return (paradas.length ? paradas : [null]).map((stop_id) => ({ id: e.id, stop_id, texto, inicio: inicio ? aIso(inicio) : null, url: URL_AVISO_OFICIAL }));
  });
}

async function conCopia<T>(url: string, prefijo: string, esquema: z.ZodType<T>): Promise<ConOrigen<T>> {
  try {
    const dato = esquema.parse(await (await pedir(url, TIEMPO_MS)).json());
    const ts = (dato as { header: { timestamp: string | number } }).header.timestamp;
    return { dato, origen: "en directo", fecha: aIso(ts) };
  } catch (e) {
    const copia = ultimaCopia(prefijo);
    if (!copia) throw new Error(`${url}: ${(e as Error).message} y no hay copia local`);
    const dato = esquema.parse(leerJson(copia));
    const ts = (dato as { header: { timestamp: string | number } }).header.timestamp;
    return { dato, origen: "copia local", fecha: aIso(ts), motivo: (e as Error).message };
  }
}

const alerts = cacheConCaducidad(CACHE_MS, () => conCopia(URL_ALERTS, "gtfsrt-alerts-", FeedAlerts));
const tripUpdates = cacheConCaducidad(CACHE_MS, () => conCopia(URL_TRIP_UPDATES, "gtfsrt-trip-updates-", FeedTripUpdates));

/** Avisos oficiales de ascensores y escaleras de Parla, Atocha y Sol (o de las estaciones pedidas). */
export async function avisosOficiales(estaciones: string[] = ESTACIONES_DEMO): Promise<ConOrigen<AvisoOficial[]>> {
  const r = await alerts();
  return { ...r, dato: avisosDeAscensores(r.dato).filter((a) => a.stop_id !== null && estaciones.includes(a.stop_id)) };
}

/** Retrasos por viaje (segundos) de `trip_updates.json`. */
export async function retrasos(): Promise<ConOrigen<Retrasos>> {
  const r = await tripUpdates();
  const dato: Retrasos = {};
  for (const e of r.dato.entity) if (e.tripUpdate?.delay !== undefined) dato[e.tripUpdate.trip.tripId] = e.tripUpdate.delay;
  return { ...r, dato };
}

/** Feeds en bruto (para guardar copias al compilar). */
export async function descargarFeeds(): Promise<{ alerts: unknown; tripUpdates: unknown }> {
  const [a, t] = await Promise.all([pedir(URL_ALERTS, 15_000).then((r) => r.json()), pedir(URL_TRIP_UPDATES, 15_000).then((r) => r.json())]);
  return { alerts: FeedAlerts.parse(a), tripUpdates: FeedTripUpdates.parse(t) };
}
