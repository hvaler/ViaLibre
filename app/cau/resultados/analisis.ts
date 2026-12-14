/**
 * Lectura de los resultados del notebook M2 (`datos-publicos/`), solo en el servidor.
 * Las páginas estáticas lo leen al compilar; `/cau` (dinámica) lo lleva incluido en el despliegue
 * (`outputFileTracingIncludes` en `next.config.ts`). Si un fichero falta o no cumple su esquema, esa parte queda en
 * `null` y la pantalla muestra «Pendiente del análisis»: nunca rompe la página.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import type { Escenario } from "@/lib/tipos";
import { AvisosHoy, FilaEstacion, Prioridad, Resumen, TrayectoMarta, type Analisis, type TrenMarta } from "./esquemas";

const CARPETA = path.join(process.cwd(), "datos-publicos");

function leer(nombre: string): string | null {
  try {
    return readFileSync(path.join(CARPETA, nombre), "utf8");
  } catch {
    return null;
  }
}

function json<T extends z.ZodType>(nombre: string, esquema: T): z.infer<T> | null {
  const texto = leer(nombre);
  if (texto === null) return null;
  try {
    const r = esquema.safeParse(JSON.parse(texto));
    if (!r.success) console.warn(`[analisis] ${nombre} no cumple el esquema:`, r.error.issues.slice(0, 3));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

/** CSV sencillo con comillas opcionales; recorta espacios en cabeceras y valores. */
function csv(nombre: string): Record<string, string>[] | null {
  const texto = leer(nombre);
  if (texto === null) return null;
  const partir = (linea: string) => {
    const celdas: string[] = [];
    let actual = "";
    let entre = false;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (c === '"') {
        if (entre && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else entre = !entre;
      } else if (c === "," && !entre) {
        celdas.push(actual.trim());
        actual = "";
      } else actual += c;
    }
    celdas.push(actual.trim());
    return celdas;
  };
  const lineas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  const [cabecera, ...filas] = lineas;
  if (!cabecera) return null;
  const columnas = partir(cabecera);
  return filas.map((f) => Object.fromEntries(partir(f).map((v, i) => [columnas[i] ?? `col${i}`, v])));
}

export function cargarAnalisis(): Analisis {
  const filas = csv("ascensores-por-estacion.csv");
  let estaciones: FilaEstacion[] | null = null;
  if (filas) {
    const r = FilaEstacion.array().safeParse(filas);
    estaciones = r.success ? r.data : null;
  }
  return {
    resumen: json("resumen.json", Resumen),
    prioridad: json("prioridad.json", Prioridad),
    estaciones,
    avisos: json("avisos-hoy.json", AvisosHoy),
    trayecto: json("trayecto-marta.json", TrayectoMarta),
  };
}

/** «07:55» → «7:55». */
export const hora = (h: string) => h.replace(/^0(\d):/, "$1:");
/** Fecha ISO → «5/11». */
export const diaMes = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)}/${Number(m)}`;
};

/** El tren habitual de la viajera en el análisis del GTFS (por su hora de salida). */
export function trenDeLaViajera(t: TrayectoMarta | null, sale: string): TrenMarta | null {
  if (!t) return null;
  return t.trenes.find((x) => hora(x["tren habitual"].split(" ").pop() ?? "") === sale) ?? t.tren_755 ?? null;
}

/**
 * Pantallas 4 y 5: el «8 días» del ASCEN-03-C y la llegada «8:37, +14 min» salen del análisis si existe.
 * Si no, se queda el valor del escenario de demo.
 */
export function escenarioConAnalisis(e: Escenario, a: Pick<Analisis, "resumen" | "trayecto">): Escenario {
  let historial = e.historial;
  const caso = a.resumen?.caso_marta;
  if (caso && caso.ci === e.averia.ci) {
    const dias = Math.round(caso.duracion_real_dias);
    historial = {
      ...historial,
      valor: `${dias} días`,
      texto: `En noviembre, este mismo ascensor estuvo ${dias} días parado (${diaMes(caso.creado)} → ${diaMes(caso.resuelto)}).`,
      fuente: `Fuente: incidencias de Renfe, noviembre de 2026 (${caso.numero}).`,
    };
  }

  let respuestas = e.viajera.respuestas;
  const tren = trenDeLaViajera(a.trayecto, e.viajera.trayecto.sale);
  if (tren) {
    const llega = hora(tren["llega Atocha con alternativa"]);
    const min = tren["minutos de más"];
    respuestas = {
      ...respuestas,
      llegare: `Sí. A las ${llega}.`,
      retraso: `${min} minutos más tarde.`,
      barras: respuestas.barras ? { ...respuestas.barras, habitual: hora(tren["llega Atocha"]), hoyLlega: llega } : null,
    };
  }
  return { ...e, historial, viajera: { ...e.viajera, respuestas } };
}

/** Historial de un elemento (pantalla 4): del análisis de noviembre si es el caso estudiado; si no, se dice. */
export function historialDe(elemento: string, a: Pick<Analisis, "resumen">, base: Escenario["historial"]): Escenario["historial"] {
  const caso = a.resumen?.caso_marta;
  if (caso && caso.ci === elemento) {
    const dias = Math.round(caso.duracion_real_dias);
    return {
      etiqueta: `Historial del ${elemento}`,
      valor: `${dias} días`,
      texto: `En noviembre, este mismo ascensor estuvo ${dias} días parado (${diaMes(caso.creado)} → ${diaMes(caso.resuelto)}).`,
      fuente: `Fuente: incidencias de Renfe, noviembre de 2026 (${caso.numero}).`,
    };
  }
  if (elemento === "ASCEN-03-C") return base;
  return { etiqueta: `Historial del ${elemento}`, valor: "—", texto: "El análisis de noviembre (M2) solo detalla el caso del ASCEN-03-C de Atocha.", fuente: "Fuente: notebook M2, incidencias de noviembre de 2026." };
}
