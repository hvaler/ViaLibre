/**
 * Datos del modelo 3D de Atocha (`public/atocha-3d/estaciones.json`), sacados de `datos/estaciones.json` v1 y del
 * escenario A de la demo. Se genera en `pnpm datos` (antes de `next build`); la página estática lo lee con `fetch`.
 */
import path from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { z } from "zod";
import { type ModeloEstaciones } from "../reglas/estaciones";
import { DIR_DATOS, escribirJson, leerJson } from "./comun";
import { modeloEstaciones } from "./estaciones";

export const STOP_ATOCHA = "18000";

/**
 * Sentido de cada vía según los nombres de andén del CRTM (los de `datos/estaciones.json`). La vía 5 es la de larga
 * distancia y media distancia. Las vías sin sentido conocido no llevan texto: no se inventa.
 */
const SENTIDOS: Record<number, { texto: string; linea: string | null }> = {
  5: { texto: "Larga distancia y Media Distancia", linea: null },
  6: { texto: "C-4 · sentido Chamartín", linea: "C4" },
  7: { texto: "C-3 y C-4 · sentido Villaverde-Parla / Aranjuez", linea: "C3" },
  8: { texto: "C-5 · sentido Móstoles-El Soto", linea: "C5" },
  9: { texto: "Sentido Fuenlabrada / Humanes", linea: null },
};

export interface Datos3d {
  version: "v1";
  fuente: string;
  estacion: { stop_id: string; nombre: string };
  niveles: { id: string; tipo: string; nombre: string; nivel: number | null }[];
  andenes: { id: string; nombre: string; vias: { numero: number; sentido: string | null; linea: string | null }[]; lineas: string[] }[];
  ascensores: { id: string; conecta: [string, string]; supuesto: boolean }[];
  escaleras: { id: string; conecta: [string, string]; supuesto: boolean }[];
  ruta_marta: { via: number; pasos: string[]; texto: string };
  escenario_a: { origen: string; averias: { elemento: string; stop_id: string }[] };
}

/** Pura: del modelo de estaciones y del CI averiado del escenario A a los datos que pinta la vista 3D. */
export function datosAtocha3d(modelo: ModeloEstaciones, ciEscenarioA: string): Datos3d {
  const e = modelo.estaciones.find((x) => x.stop_id === STOP_ATOCHA);
  if (!e) throw new Error(`datos/estaciones.json no tiene Atocha (${STOP_ATOCHA})`);
  const niveles = e.niveles.map((n) => ({ id: n.id, tipo: n.tipo, nombre: n.nombre, nivel: n.nivel ?? null }));
  const andenes = e.niveles
    .filter((n) => n.tipo === "anden")
    .map((n) => ({
      id: n.id,
      nombre: n.nombre,
      vias: (n.vias ?? []).map((v) => ({ numero: v, sentido: SENTIDOS[v]?.texto ?? null, linea: SENTIDOS[v]?.linea ?? null })),
      lineas: n.lineas ?? [],
    }))
    .sort((a, b) => (a.vias[0]?.numero ?? 0) - (b.vias[0]?.numero ?? 0));
  const conexion = (c: { id: string; conecta: [string, string]; supuesto?: boolean }) => ({ id: c.id, conecta: c.conecta, supuesto: c.supuesto ?? false });
  const ascensores = (e.ascensores ?? []).map(conexion);
  const subida = ascensores.find((a) => a.conecta.includes("anden-7-8"));
  const calle = ascensores.find((a) => a.conecta.includes("calle"));
  if (!subida || !calle) throw new Error("Atocha necesita un ascensor del andén de las vías 7 y 8 y otro de la calle");
  return {
    version: "v1",
    fuente: modelo.fuente ?? "datos/estaciones.json",
    estacion: { stop_id: e.stop_id, nombre: e.nombre },
    niveles,
    andenes,
    ascensores,
    escaleras: (e.escaleras ?? []).map(conexion),
    ruta_marta: {
      via: 7,
      pasos: ["anden-7-8", subida.id, "vestibulo", calle.id, "calle"],
      texto: `Marta llega por la vía 7 (vuelta desde Sol) → ${subida.id} → vestíbulo → ${calle.id} → calle`,
    },
    escenario_a: { origen: "Escenario A de la demo (IRIS · simulado)", averias: [{ elemento: ciEscenarioA, stop_id: STOP_ATOCHA }] },
  };
}

const EscenarioA = z.looseObject({ averia: z.looseObject({ ci: z.string() }) });

/** Escribe `public/atocha-3d/estaciones.json`. Sin red: solo lee `datos/`. */
export function escribirDatosAtocha3d(raiz = process.cwd()): string {
  const ci = EscenarioA.parse(leerJson(path.join(DIR_DATOS, "demo", "escenario-a.json"))).averia.ci;
  const dir = path.join(raiz, "public", "atocha-3d");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, "estaciones.json");
  escribirJson(destino, datosAtocha3d(modeloEstaciones(), ci));
  return destino;
}
