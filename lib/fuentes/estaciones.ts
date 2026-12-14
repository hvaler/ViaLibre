/**
 * Carga de los datos propios: el modelo de estaciones (`datos/estaciones.json`, validado con zod; si no cumple, el
 * error dice qué falla) y los trayectos ficticios de la demo. Solo servidor.
 */
import path from "node:path";
import { z } from "zod";
import { Trayecto } from "../dominio";
import { type ModeloEstaciones, validarModeloEstaciones } from "../reglas/estaciones";
import { DIR_DATOS, leerJson } from "./comun";

let modelo: ModeloEstaciones | null = null;

export function modeloEstaciones(): ModeloEstaciones {
  if (!modelo) modelo = validarModeloEstaciones(leerJson(path.join(DIR_DATOS, "estaciones.json")));
  return modelo;
}

const Trayectos = z.object({ nota: z.string(), trayectos: z.array(Trayecto) });
let trayectos: Trayecto[] | null = null;

/** Los 5 trayectos guardados de la demo (usuarios ficticios). */
export function trayectosDemo(): Trayecto[] {
  if (!trayectos) trayectos = Trayectos.parse(leerJson(path.join(DIR_DATOS, "demo", "trayectos.json"))).trayectos;
  return trayectos;
}
