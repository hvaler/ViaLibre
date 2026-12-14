/**
 * Piezas comunes de los adaptadores de `lib/fuentes/`: petición con tiempo máximo, caché en memoria y copia local
 * fechada en `datos/`. Solo para código de servidor.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const DIR_DATOS = path.join(process.cwd(), "datos");

/** Lo que devuelve un adaptador: el dato, de dónde sale y de cuándo es (lo dice la pantalla). */
export interface ConOrigen<T> {
  dato: T;
  origen: "en directo" | "copia local";
  /** ISO 8601: hora del dato (cabecera del feed o fecha de la copia). */
  fecha: string;
  /** Si se usa la copia, por qué. */
  motivo?: string;
}

/** `fetch` con tiempo máximo. Lanza un error con la URL y el motivo si no responde 2xx a tiempo. */
export async function pedir(url: string, ms: number, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(ms), cache: "no-store" });
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`);
  return r;
}

/** Caché en memoria con caducidad, por clave. Comparte la promesa en curso para no repetir peticiones. */
export function cacheConCaducidad<T>(ms: number, cargar: () => Promise<T>): () => Promise<T> {
  let valor: { hasta: number; promesa: Promise<T> } | null = null;
  return () => {
    const ahora = Date.now();
    if (valor && valor.hasta > ahora) return valor.promesa;
    const promesa = cargar();
    valor = { hasta: ahora + ms, promesa };
    promesa.catch(() => { valor = null; });
    return promesa;
  };
}

/** Fecha y hora de Madrid de un instante: `{ fecha: "2026-12-14", minutos: 457, iso }`. */
export function enMadrid(instante: Date = new Date()): { fecha: string; minutos: number; hora: string } {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(instante)
      .map((p) => [p.type, p.value]),
  );
  const minutos = Number(partes.hour) * 60 + Number(partes.minute);
  return { fecha: `${partes.year}-${partes.month}-${partes.day}`, minutos, hora: `${Number(partes.hour)}:${partes.minute}` };
}

/** La copia más reciente de `datos/` cuyo nombre empieza por `prefijo` (los nombres llevan la fecha, así que ordenan). */
export function ultimaCopia(prefijo: string, extension = ".json"): string | null {
  if (!existsSync(DIR_DATOS)) return null;
  const nombres = readdirSync(DIR_DATOS).filter((n) => n.startsWith(prefijo) && n.endsWith(extension)).sort();
  const ultimo = nombres[nombres.length - 1];
  return ultimo ? path.join(DIR_DATOS, ultimo) : null;
}

export function leerJson(ruta: string): unknown {
  return JSON.parse(readFileSync(ruta, "utf8"));
}

export function escribirJson(ruta: string, dato: unknown, compacto = false): void {
  writeFileSync(ruta, compacto ? JSON.stringify(dato) : `${JSON.stringify(dato, null, 2)}\n`, "utf8");
}

/** Fecha que va en el nombre de la copia: `2026-12-14` o `2026-12-14-1046` con la hora. */
export function sello(instante: Date = new Date(), conHora = false): string {
  const m = enMadrid(instante);
  if (!conHora) return m.fecha;
  return `${m.fecha}-${String(Math.floor(m.minutos / 60)).padStart(2, "0")}${String(m.minutos % 60).padStart(2, "0")}`;
}
