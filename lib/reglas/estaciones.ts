/**
 * Modelo de estaciones (`datos/estaciones.json`): niveles (calle, vestíbulo, andenes) y los ascensores que los unen.
 *
 * Llega por versiones durante la jornada (v0 provisional, v1 de Hugo M…). Se valida con zod al cargarlo y, si no
 * cumple, el error dice qué falla y dónde. Campos desconocidos se aceptan (las versiones pueden añadir más).
 * La asignación de ascensores a andenes es un supuesto: no hay plano oficial.
 */
import { z } from "zod";
import type { Viaje } from "./horario";
import { lineaBase, normalizar } from "./texto";

export const Nivel = z.looseObject({
  id: z.string().min(1),
  tipo: z.enum(["calle", "vestibulo", "anden", "pasillo", "otro"]),
  nombre: z.string(),
  nivel: z.number().optional(),
  /** Líneas que paran en el andén (`C4`, `C-4`…). */
  lineas: z.array(z.string()).optional(),
  /** Vías del andén (los andenes de Atocha son de dos vías: `anden-5-6` → `[5, 6]`). */
  vias: z.array(z.number().int()).optional(),
  /** Opcional: `stop_id` de las paradas siguientes de los trenes que paran en este andén (manda sobre el nombre). */
  sentido_paradas: z.array(z.string()).optional(),
  supuesto: z.boolean().optional(),
});
export type Nivel = z.infer<typeof Nivel>;

export const Conexion = z.looseObject({
  id: z.string().min(1),
  conecta: z.tuple([z.string(), z.string()]),
  supuesto: z.boolean().optional(),
  nota: z.string().optional(),
});
export type Conexion = z.infer<typeof Conexion>;

export const EstacionModelo = z
  .looseObject({
    stop_id: z.string().min(1),
    nombre: z.string(),
    grado_accesibilidad: z.string().optional(),
    supuesto: z.boolean().optional(),
    niveles: z.array(Nivel).min(1),
    ascensores: z.array(Conexion).default([]),
    escaleras: z.array(Conexion).optional(),
    /** Tramos sin escalones que no son ascensores (rampa, mismo nivel). */
    sin_escalones: z.array(Conexion).optional(),
  })
  .superRefine((e, ctx) => {
    const ids = new Set(e.niveles.map((n) => n.id));
    for (const [clave, lista] of [["ascensores", e.ascensores], ["escaleras", e.escaleras ?? []], ["sin_escalones", e.sin_escalones ?? []]] as const) {
      lista.forEach((c, i) => c.conecta.forEach((n, k) => {
        if (!ids.has(n)) ctx.addIssue({ code: "custom", path: [clave, i, "conecta", k], message: `el nivel «${n}» no existe en ${e.nombre}` });
      }));
    }
  });
export type EstacionModelo = z.infer<typeof EstacionModelo>;

export const ModeloEstaciones = z.looseObject({
  version: z.string().min(1),
  fuente: z.string().optional(),
  fecha: z.string().optional(),
  supuesto: z.boolean().optional(),
  estaciones: z.array(EstacionModelo).min(1),
});
export type ModeloEstaciones = z.infer<typeof ModeloEstaciones>;

/** Valida el modelo y, si falla, lanza un error que dice qué campo y por qué. */
export function validarModeloEstaciones(json: unknown, nombre = "datos/estaciones.json"): ModeloEstaciones {
  const r = ModeloEstaciones.safeParse(json);
  if (r.success) return r.data;
  const version = typeof json === "object" && json && "version" in json ? ` (${String((json as { version: unknown }).version)})` : "";
  const detalle = r.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`).join("; ");
  throw new Error(`${nombre}${version} no cumple el esquema del modelo de estaciones: ${detalle}`);
}

/** Elemento del inventario: ascensor o escalera, con su estación y los niveles que une. */
export interface ElementoInventario {
  codigo: string;
  stop_id: string;
  estacion: string;
  tipo: "Ascensor" | "Escaleras mecánicas";
  conecta: [string, string];
  /** Vías de los andenes que toca (por `vias` del modelo). */
  vias: number[];
  supuesto: boolean;
}

/** El inventario de elementos que conoce el modelo (los ascensores y escaleras de cada estación). */
export function inventarioDe(modelo: ModeloEstaciones): ElementoInventario[] {
  return modelo.estaciones.flatMap((e) => {
    const vias = (c: [string, string]) => e.niveles.filter((n) => c.includes(n.id)).flatMap((n) => n.vias ?? []);
    const de = (tipo: ElementoInventario["tipo"]) => (a: Conexion): ElementoInventario => ({ codigo: a.id, stop_id: e.stop_id, estacion: e.nombre, tipo, conecta: a.conecta, vias: vias(a.conecta), supuesto: a.supuesto ?? modelo.supuesto ?? false });
    return [...e.ascensores.map(de("Ascensor")), ...(e.escaleras ?? []).map(de("Escaleras mecánicas"))];
  });
}

export function estacionDelModelo(modelo: ModeloEstaciones, stopId: string): EstacionModelo | undefined {
  return modelo.estaciones.find((e) => e.stop_id === stopId);
}

/** Andén que contiene una vía («vía 7» → `anden-7-8`). Con modelos sin `vias`, busca «vía N» en el nombre. */
export function andenPorVia(estacion: EstacionModelo, via: number): Nivel | null {
  return (
    estacion.niveles.find((n) => n.tipo === "anden" && n.vias?.includes(via)) ??
    estacion.niveles.find((n) => n.tipo === "anden" && !n.vias && new RegExp(`\\bvia ${via}\\b`).test(normalizar(n.nombre))) ??
    null
  );
}

/** Sentidos escritos en el nombre de un andén: «vía 7 sentido Villaverde-Parla · vía 8 sentido Móstoles» → [(7, …), (8, …)]. */
export function sentidosDelAnden(anden: Nivel): { via: number | null; palabras: string[] }[] {
  const res: { via: number | null; palabras: string[] }[] = [];
  const trozos = anden.nombre.split("·").map(normalizar);
  const viaUnica = anden.vias?.length === 1 ? anden.vias[0]! : null;
  const viaEnNombre = trozos.map((t) => /^(?:anden de la )?via (\d+)$/.exec(t)?.[1]).find(Boolean);
  for (const t of trozos) {
    const m = /(?:via (\d+) )?sentido (.+)$/.exec(t);
    if (!m) continue;
    const via = m[1] ? Number(m[1]) : viaUnica ?? (viaEnNombre ? Number(viaEnNombre) : null);
    res.push({ via, palabras: m[2]!.split(" ").filter((p) => p.length >= 4 && !/^\d+$/.test(p)) });
  }
  return res;
}

/** Andén y vía de un viaje en una estación del modelo. */
export interface AndenYVia { anden: Nivel; via: number | null }

/**
 * Andén (y vía) por el que el viaje para en la estación del modelo (índice `k` del viaje).
 * Primero `sentido_paradas` si el modelo lo trae; si no, el sentido escrito en el nombre del andén («vía 6 sentido
 * Chamartín-Colmenar/Alcobendas») comparado con las paradas que vienen después. Si algún andén dice sus líneas, solo
 * cuentan los de la línea del viaje. Devuelve `null` si no se puede saber.
 */
export function andenDeViaje(estacion: EstacionModelo, viaje: Viaje, k: number, nombreParada: (stopId: string) => string): AndenYVia | null {
  const siguientes = viaje.paradas.slice(k + 1).map(([s]) => s);
  const todos = estacion.niveles.filter((n) => n.tipo === "anden");
  const deLaLinea = todos.filter((n) => n.lineas?.some((l) => lineaBase(l) === lineaBase(viaje.linea)));
  const andenes = deLaLinea.length ? deLaLinea : todos;
  const nombres = siguientes.map((s) => normalizar(nombreParada(s)));
  let mejor: AndenYVia | null = null;
  let puntos = 0;
  for (const a of andenes) {
    if (a.sentido_paradas) {
      if (a.sentido_paradas.some((s) => siguientes.includes(s)) && puntos < 100) { puntos = 100; mejor = { anden: a, via: a.vias?.[0] ?? null }; }
      continue;
    }
    for (const sen of sentidosDelAnden(a)) {
      const p = sen.palabras.filter((w) => nombres.some((n) => n.includes(w))).length;
      if (p > puntos) { puntos = p; mejor = { anden: a, via: sen.via }; }
    }
  }
  if (mejor) return mejor;
  return andenes.length === 1 ? { anden: andenes[0]!, via: andenes[0]!.vias?.length === 1 ? andenes[0]!.vias[0]! : null } : null;
}
