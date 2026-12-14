/**
 * `/tres-personas`: la misma avería (ASCEN-03-C de Atocha, escenario A) para tres personas ficticias con necesidades
 * distintas. Cada tarjeta lleva un `planAlternativo` real, calculado con el horario y el modelo de estaciones.
 */
import type { Trayecto } from "../dominio";
import { nombreCorto, planAlternativo } from "../reglas/plan";
import { aHora, aMinutos } from "../reglas/texto";
import { datos } from "./contexto";

export interface TarjetaPersona {
  id: "marta" | "luis" | "ana";
  nombre: string;
  necesidad: string;
  trayecto: string;
  linea: string;
  queRecibe: string;
  pasos: string[];
  /** Tres pasos para escuchar uno a uno (Luis). */
  pasosVoz: string[];
  llegada: string | null;
  datos: { texto: string; confirmado: boolean }[];
  comprobado: string;
}

export const AVERIA_TRES = { stop_id: "18000", elemento: "ASCEN-03-C", hora: "7:41" } as const;
export const MEGAFONIA = "El ascensor del andén de la vía 6 está fuera de servicio";

/** Primer tren directo de la línea desde `origen` hasta `destino` que sale a partir de `desde` («8:00»). */
function primerTren(origen: string, destino: string, linea: string, desde: string): string | undefined {
  const { horario } = datos();
  const min = aMinutos(desde);
  let mejor: number | undefined;
  for (const v of horario.viajes) {
    if (!v.linea.replace(/\D/g, "").endsWith(linea.replace(/\D/g, ""))) continue;
    const a = v.paradas.findIndex(([s]) => s === origen);
    if (a < 0 || !v.paradas.some(([s], i) => i > a && s === destino)) continue;
    const sale = v.paradas[a]![2];
    if (sale >= min && (mejor === undefined || sale < mejor)) mejor = sale;
  }
  return mejor === undefined ? undefined : aHora(mejor);
}

/** Agrupa los pasos (sin el de asistencia) en tres, para escucharlos de uno en uno. */
function enTres(pasos: string[]): string[] {
  const p = pasos.filter((x) => !/pide asistencia/i.test(x));
  if (p.length <= 3) return p;
  return [p[0]!, p.slice(1, -1).join(" "), p.at(-1)!];
}

export function vistaTresPersonas(): TarjetaPersona[] {
  const { horario, modelo } = datos();
  const averia = [{ stop_id: AVERIA_TRES.stop_id, elemento: AVERIA_TRES.elemento, cerrada_en: null }];
  const personas: { id: TarjetaPersona["id"]; nombre: string; necesidad: string; queRecibe: string; t: Trayecto }[] = [
    {
      id: "marta", nombre: "Marta (ficticia)", necesidad: "Discapacidad motriz · va en silla de ruedas · necesita acceso sin escalones",
      queRecibe: "Aviso en el móvil antes de salir de casa, con otro camino sin escalones.",
      t: { id: "marta", nombre: "Marta", origen: "37012", destino: "18000", linea: "C-4", sale: "7:55", perfil: "sin escalones", ficticio: true },
    },
    {
      id: "luis", nombre: "Luis (ficticio)", necesidad: "Discapacidad visual · necesita avisos por voz",
      queRecibe: "El mismo plan, en tres pasos que escucha uno a uno.",
      t: { id: "luis", nombre: "Luis", origen: "37011", destino: "18000", linea: "C-4", sale: primerTren("37011", "18000", "C-4", "8:00"), perfil: "sin escalones", ficticio: true },
    },
    {
      id: "ana", nombre: "Ana (ficticia)", necesidad: "Discapacidad auditiva · necesita avisos visuales",
      queRecibe: "Aviso visual con vibración y el texto de lo que dice la megafonía.",
      t: { id: "ana", nombre: "Ana", origen: "37001", destino: "18000", linea: "C-4", sale: "8:25", perfil: "evito escaleras", ficticio: true },
    },
  ];
  return personas.map(({ id, nombre, necesidad, queRecibe, t }) => {
    const plan = planAlternativo(t, averia, horario, modelo, [], { irisConsultado: AVERIA_TRES.hora });
    const confirmados = (plan.datos ?? []).every((d) => d.confirmado);
    return {
      id, nombre, necesidad, queRecibe, linea: t.linea,
      trayecto: `${nombreCorto(horario.paradas[t.origen]?.nombre ?? t.origen)} → ${nombreCorto(horario.paradas[t.destino]?.nombre ?? t.destino)}${t.sale ? ` · ${t.sale}` : ""}`,
      pasos: plan.pasos,
      pasosVoz: enTres(plan.pasos),
      llegada: plan.llegada,
      datos: plan.datos ?? [],
      comprobado: !plan.llegada
        ? "No hay ahora un camino sin escalones comprobado: pide asistencia."
        : confirmados
          ? `Estación, ascensor y tren comprobados: llega a las ${plan.llegada}.`
          : "Hay datos sin confirmar: no damos el viaje por accesible hasta confirmarlos.",
    };
  });
}
