/**
 * Datos que comparten los endpoints (cargados una vez por instancia) e IRIS simulado: un registro local en memoria.
 * «IRIS · simulado»: no se conecta con el IRIS real de Renfe; se vacía al reiniciar la instancia.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Averia, Aviso } from "../dominio";
import { RespuestaGuardada } from "../modelo/clasificar";
import { andenesDelTrayecto, type TrayectoConAndenes } from "../reglas/viajeros";
import { inventarioDe } from "../reglas/estaciones";
import { DIR_DATOS } from "../fuentes/comun";
import { modeloEstaciones, trayectosDemo } from "../fuentes/estaciones";
import { horario } from "../fuentes/gtfs";

export const IRIS = "IRIS · simulado" as const;

export function datos() {
  const h = horario();
  const modelo = modeloEstaciones();
  return { horario: h, modelo, inventario: inventarioDe(modelo) };
}

let conAndenes: TrayectoConAndenes[] | null = null;
export function trayectos(): TrayectoConAndenes[] {
  if (!conAndenes) {
    const { horario: h, modelo } = datos();
    conAndenes = trayectosDemo().map((t) => ({ ...t, andenes: andenesDelTrayecto(t, h, modelo) }));
  }
  return conAndenes;
}

let guardadas: RespuestaGuardada[] | null = null;
export function respuestasGuardadas(): RespuestaGuardada[] {
  if (!guardadas) guardadas = (JSON.parse(readFileSync(path.join(DIR_DATOS, "demo", "respuestas-modelo.json"), "utf8")) as unknown[]).map((g) => RespuestaGuardada.parse(g));
  return guardadas;
}

interface Registro { averias: Map<string, Averia>; sesiones: Map<string, string>; avisos: Aviso[]; avisados: Set<string>; siguiente: number }

/** Sesión por defecto de la API. Cada sesión de la demo (una pestaña) tiene la suya, para que no se mezclen. */
export const SESION_API = "api";

/** Registro en memoria de IRIS simulado (en `globalThis` para que no se pierda al recargar módulos en desarrollo). */
const g = globalThis as typeof globalThis & { __irisSimulado?: Registro };
const registro: Registro = (g.__irisSimulado ??= { averias: new Map(), sesiones: new Map(), avisos: [], avisados: new Set(), siguiente: 1 });
registro.sesiones ??= new Map();

export const iris = {
  nuevoId(): string {
    return `VL-${String(registro.siguiente++).padStart(4, "0")}`;
  },
  guardar(a: Averia, sesion: string = SESION_API): void {
    registro.averias.set(a.id, a);
    if (!registro.sesiones.has(a.id)) registro.sesiones.set(a.id, sesion);
  },
  sesionDe(id: string): string {
    return registro.sesiones.get(id) ?? SESION_API;
  },
  obtener(id: string): Averia | undefined {
    return registro.averias.get(id);
  },
  todas(): Averia[] {
    return [...registro.averias.values()];
  },
  /** Abiertas de una sesión (por defecto, la de la API). */
  abiertas(sesion: string = SESION_API): Averia[] {
    return this.todas().filter((a) => !a.cerrada_en && this.sesionDe(a.id) === sesion);
  },
  avisar(avisos: Aviso[]): void {
    registro.avisos.push(...avisos);
  },
  avisos(): Aviso[] {
    return [...registro.avisos];
  },
  yaAvisados(): Set<string> {
    return registro.avisados;
  },
};
