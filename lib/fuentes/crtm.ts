/**
 * Adaptador del CRTM `M5_Red` (ArcGIS FeatureServer, capas 0–3: estaciones, accesos, vestíbulos y andenes), al
 * compilar. Licencia: uso libre citando «Powered by CRTM», con enlace a crtm.es y la fecha de actualización.
 *
 * `descargarCrtm` guarda `datos/crtm-m5red-AAAA-MM-DD.json` (estaciones de Cercanías y el detalle de las de la
 * demo); `crtm()` lee la copia más reciente, validada con zod.
 */
import { z } from "zod";
import { type ConOrigen, DIR_DATOS, escribirJson, leerJson, pedir, ultimaCopia } from "./comun";
import path from "node:path";

export const URL_CRTM = "https://services5.arcgis.com/UxADft6QPcvFyDU1/arcgis/rest/services/M5_Red/FeatureServer";
export const ATRIBUCION_CRTM = { texto: "Powered by CRTM", enlace: "https://www.crtm.es" } as const;
const MODO_CERCANIAS = 5;

const Elemento = z.object({ denominacion: z.string(), nivel: z.string().nullable(), acceso_pmr: z.string().nullable(), numero: z.number().nullable().optional() });

export const CopiaCrtm = z.object({
  fuente: z.string(),
  descargado: z.string(),
  estaciones: z.array(z.object({
    stop_id: z.string(),
    codigo: z.string(),
    nombre: z.string(),
    /** `T` total, `P` parcial, `N` no accesible (según el CRTM). */
    grado: z.string().nullable(),
    lineas: z.string().nullable(),
    fecha_crtm: z.string().nullable(),
  })),
  detalle: z.record(z.string(), z.object({ accesos: z.array(Elemento), vestibulos: z.array(Elemento), andenes: z.array(Elemento) })),
});
export type CopiaCrtm = z.infer<typeof CopiaCrtm>;

const Respuesta = z.object({ features: z.array(z.object({ attributes: z.record(z.string(), z.unknown()) })) });

async function consulta(capa: number, where: string, campos: string): Promise<Record<string, unknown>[]> {
  const url = `${URL_CRTM}/${capa}/query?where=${encodeURIComponent(where)}&outFields=${campos}&returnGeometry=false&f=json`;
  const j = await (await pedir(url, 30_000)).json();
  if (j && typeof j === "object" && "error" in j) throw new Error(`CRTM capa ${capa}: ${JSON.stringify((j as { error: unknown }).error)}`);
  return Respuesta.parse(j).features.map((f) => f.attributes);
}

const str = (v: unknown) => (v === null || v === undefined ? null : String(v).trim());

/** Descarga las estaciones de Cercanías (capa 0) y accesos, vestíbulos y andenes (capas 1–3) de las pedidas. */
export async function descargarCrtm(stopIds: string[], fecha: string): Promise<CopiaCrtm> {
  const est = await consulta(0, `MODO=${MODO_CERCANIAS}`, "CODIGOESTACION,CODIGOEMPRESA,DENOMINACION,GRADOACCESIBILIDAD,LINEAS,FECHAACTUAL");
  const estaciones = est.map((a) => ({ stop_id: str(a.CODIGOEMPRESA) ?? "", codigo: str(a.CODIGOESTACION) ?? "", nombre: str(a.DENOMINACION) ?? "", grado: str(a.GRADOACCESIBILIDAD), lineas: str(a.LINEAS), fecha_crtm: str(a.FECHAACTUAL) }));
  const detalle: CopiaCrtm["detalle"] = {};
  for (const stop of stopIds) {
    const e = estaciones.find((x) => x.stop_id === stop);
    if (!e) continue;
    const where = `MODO=${MODO_CERCANIAS} AND CODIGOESTACION='${e.codigo.replace(/'/g, "")}'`;
    const [acc, ves, and] = await Promise.all([
      consulta(1, where, "DENOMINACION,NIVEL,ACCESOMINUSVALIDOS"),
      consulta(2, where, "DENOMINACION,NIVEL,ACCESOMINUSVALIDOS"),
      consulta(3, where, "DENOMINACION,NIVEL,NUMANDEN,ACCESOMINUSVALIDOS"),
    ]);
    const el = (a: Record<string, unknown>) => ({ denominacion: str(a.DENOMINACION) ?? "", nivel: str(a.NIVEL), acceso_pmr: str(a.ACCESOMINUSVALIDOS), numero: a.NUMANDEN === undefined ? undefined : Number(a.NUMANDEN) });
    detalle[stop] = { accesos: acc.map(el), vestibulos: ves.map(el), andenes: and.map(el).sort((x, y) => (x.numero ?? 0) - (y.numero ?? 0)) };
  }
  const copia = CopiaCrtm.parse({ fuente: `CRTM M5_Red, capas 0–3 (${URL_CRTM}) · Powered by CRTM`, descargado: fecha, estaciones, detalle });
  escribirJson(path.join(DIR_DATOS, `crtm-m5red-${fecha}.json`), copia);
  return copia;
}

let enMemoria: ConOrigen<CopiaCrtm> | null = null;

/** La copia más reciente del CRTM, validada. La fecha es la de actualización del CRTM (`FECHAACTUAL`). */
export function crtm(): ConOrigen<CopiaCrtm> {
  if (enMemoria) return enMemoria;
  const ruta = ultimaCopia("crtm-m5red-2");
  if (!ruta) throw new Error("Falta datos/crtm-m5red-AAAA-MM-DD.json: ejecuta `pnpm datos`.");
  const dato = CopiaCrtm.parse(leerJson(ruta));
  const f = dato.estaciones.find((e) => e.fecha_crtm)?.fecha_crtm ?? null;
  enMemoria = { dato, origen: "copia local", fecha: f ? `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}` : dato.descargado };
  return enMemoria;
}
