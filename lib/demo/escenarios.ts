/** Los tres escenarios del modo demo (`datos/demo/escenarios.json`), validados al cargarlos. */
import { z } from "zod";
import datos from "@/datos/demo/escenarios.json";
import { Hora } from "./vista";

export const PrevistaEscenario = z.object({
  stop_id: z.string(),
  elemento: z.string(),
  hora: Hora,
  personas_dentro: z.enum(["si", "no", "no_dicho"]),
  estado: z.string(),
  anden: z.string().nullable(),
  nota: z.string(),
});

export const EscenarioDemo = z.object({
  id: z.enum(["A", "B", "C"]),
  nombre: z.string(),
  descripcion: z.string(),
  llamada: z.object({ hora: Hora, quien: z.string(), estacion: z.string(), texto: z.string().max(2000) }),
  previas: z.array(PrevistaEscenario),
  reloj: z.array(z.object({ hora: Hora, paso: z.number().int().min(1).max(4), evento: z.string() })).length(4),
  cierre: z.object({ hora: Hora, quien: z.string(), texto: z.string().max(2000) }),
  perfil: z.enum(["sin escalones", "evito escaleras"]),
});
export type EscenarioDemo = z.infer<typeof EscenarioDemo>;
export type IdEscenario = EscenarioDemo["id"];

export const escenariosDemo: EscenarioDemo[] = z.object({ escenarios: z.array(EscenarioDemo).length(3) }).parse(datos).escenarios;

export function escenarioDemo(id: IdEscenario): EscenarioDemo {
  return escenariosDemo.find((e) => e.id === id)!;
}
