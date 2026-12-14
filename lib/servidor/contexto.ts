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

interface Registro { averias: Map<string, Averia>; avisos: Aviso[]; avisados: Set<string>; siguiente: number }

/** Registro en memoria de IRIS simulado (en `globalThis` para que no se pierda al recargar módulos en desarrollo). */
const g = globalThis as typeof globalThis & { __irisSimulado?: Registro };
const registro: Registro = (g.__irisSimulado ??= { averias: new Map(), avisos: [], avisados: new Set(), siguiente: 1 });

export const iris = {
  nuevoId(): string {
    return `VL-${String(registro.siguiente++).padStart(4, "0")}`;
  },
  guardar(a: Averia): void {
    registro.averias.set(a.id, a);
  },
  obtener(id: string): Averia | undefined {
    return registro.averias.get(id);
  },
  todas(): Averia[] {
    return [...registro.averias.values()];
  },
  abiertas(): Averia[] {
    return this.todas().filter((a) => !a.cerrada_en);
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
