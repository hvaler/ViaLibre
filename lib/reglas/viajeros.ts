/**
 * `viajerosAfectados`: a quién se avisa de una avería y cuándo.
 *
 * Regla: solo los trayectos que llegan, salen o transbordan en un andén afectado. Un ascensor averiado afecta a los
 * dos perfiles («sin escalones» y «evito escaleras»: quien evita escaleras usa el ascensor); una escalera, solo a
 * «evito escaleras». El aviso sale a la hora de salir de casa − 8 min o, si ya es más tarde, en el momento. Un aviso
 * por avería y trayecto.
 */
import type { Aviso, Efecto, Plan, Trayecto } from "../dominio";
import { andenDeViaje, andenPorVia, estacionDelModelo, type ModeloEstaciones } from "./estaciones";
import type { Horario } from "./horario";
import { trenHabitual } from "./plan";
import { aHora, aMinutos } from "./texto";

export const MINUTOS_ANTES_DE_SALIR = 8;

/** Paso del trayecto por un andén de una estación del modelo. */
export interface PasoPorAnden { stop_id: string; anden: string; via: number | null; momento: "sale" | "llega" | "transbordo" }

export type TrayectoConAndenes = Trayecto & { andenes: PasoPorAnden[] };

/** Andenes del trayecto en las estaciones del modelo: de salida (origen) y de llegada (destino). */
export function andenesDelTrayecto(trayecto: Trayecto, horario: Horario, modelo: ModeloEstaciones): PasoPorAnden[] {
  const pasos: PasoPorAnden[] = [];
  const nombre = (s: string) => horario.paradas[s]?.nombre ?? s;
  const tren = trenHabitual(trayecto, horario);
  const origen = estacionDelModelo(modelo, trayecto.origen);
  if (origen && tren) {
    const a = andenDeViaje(origen, tren.viaje, tren.i, nombre);
    if (a) pasos.push({ stop_id: trayecto.origen, anden: a.anden.id, via: a.via, momento: "sale" });
  }
  const destino = estacionDelModelo(modelo, trayecto.destino);
  if (destino) {
    if (trayecto.via_llegada !== undefined) {
      const a = andenPorVia(destino, trayecto.via_llegada);
      if (a) pasos.push({ stop_id: trayecto.destino, anden: a.id, via: trayecto.via_llegada, momento: "llega" });
    } else if (tren) {
      const a = andenDeViaje(destino, tren.viaje, tren.j, nombre);
      if (a) pasos.push({ stop_id: trayecto.destino, anden: a.anden.id, via: a.via, momento: "llega" });
    }
  }
  return pasos;
}

export interface AveriaParaAviso {
  id: string;
  stop_id: string;
  elemento: string;
  tipo: string;
  efecto: Pick<Efecto, "andenes_sin_acceso">;
  /** Andenes que toca el elemento (para escaleras: a quién afecta a quien evita escaleras). */
  conecta?: string[];
}

/**
 * Avisos de una avería para los trayectos guardados. `ahora` en minutos desde medianoche (hora de Madrid).
 * `yaAvisados` lleva las claves `averia:trayecto` que ya tienen aviso.
 */
export function viajerosAfectados(averia: AveriaParaAviso, trayectos: TrayectoConAndenes[], ahora: number, yaAvisados: Set<string> = new Set()): Aviso[] {
  const avisos: Aviso[] = [];
  const esEscalera = averia.tipo === "Escaleras mecánicas" || averia.elemento.startsWith("ESCM");
  const sinAcceso = new Set(averia.efecto.andenes_sin_acceso.map((a) => a.id));
  for (const t of trayectos) {
    const clave = `${averia.id}:${t.id}`;
    if (yaAvisados.has(clave)) continue;
    const aqui = t.andenes.filter((p) => p.stop_id === averia.stop_id);
    const tocado = esEscalera
      ? t.perfil === "evito escaleras" && aqui.some((p) => !averia.conecta || averia.conecta.includes(p.anden))
      : aqui.find((p) => sinAcceso.has(p.anden));
    if (!tocado) continue;
    const paso = esEscalera ? aqui[0]! : (tocado as PasoPorAnden);
    const salida = t.sale_de_casa ? aMinutos(t.sale_de_casa) : t.sale ? aMinutos(t.sale) : ahora;
    const hora = Math.max(salida - MINUTOS_ANTES_DE_SALIR, ahora);
    const donde = paso.via !== null ? `la vía ${paso.via}` : paso.anden;
    avisos.push({
      averia_id: averia.id,
      trayecto_id: t.id,
      perfil: t.perfil,
      hora: aHora(hora),
      motivo: esEscalera ? `La escalera ${averia.elemento} de tu andén (${donde}) no funciona.` : `${paso.momento === "sale" ? "Sales" : "Llegas"} por ${donde}, que se queda sin acceso sin escalones (${averia.elemento}).`,
      tipo: "averia",
    });
    yaAvisados.add(clave);
  }
  return avisos;
}

/** Lo que hace falta de un plan para saber si ha cambiado. */
export type PlanResumen = Pick<Plan, "tipo" | "llegada" | "tramos">;

/**
 * Aviso por cambio de plan: si el plan alternativo de un trayecto pasaba por la estación de la nueva avería (para
 * cambiar de tren) y con la avería el plan cambia, se avisa también, aunque su andén de siempre no se vea afectado.
 * La hora sigue la misma regla que los demás avisos. `nombreEstacion` es el nombre de la parada en el horario.
 */
export function avisosPorCambioDePlan(
  averia: { id: string; stop_id: string; elemento: string },
  nombreEstacion: string,
  cambios: { trayecto: Trayecto; antes: PlanResumen; despues: PlanResumen }[],
  ahora: number,
  yaAvisados: Set<string> = new Set(),
): Aviso[] {
  const firma = (p: PlanResumen) => JSON.stringify([p.tipo, p.llegada, p.tramos.map((t) => t.viaje)]);
  const avisos: Aviso[] = [];
  for (const { trayecto: t, antes, despues } of cambios) {
    const clave = `${averia.id}:${t.id}`;
    if (yaAvisados.has(clave)) continue;
    const pasaba = antes.tramos.some((x, i) => i > 0 && x.desde === nombreEstacion) || antes.tramos.slice(0, -1).some((x) => x.hasta === nombreEstacion);
    if (!pasaba || firma(antes) === firma(despues)) continue;
    const salida = t.sale_de_casa ? aMinutos(t.sale_de_casa) : t.sale ? aMinutos(t.sale) : ahora;
    avisos.push({
      averia_id: averia.id, trayecto_id: t.id, perfil: t.perfil, hora: aHora(Math.max(salida - MINUTOS_ANTES_DE_SALIR, ahora)), tipo: "averia",
      motivo: `Tu plan cambiaba de tren en ${nombreEstacion}, que ahora tiene una avería (${averia.elemento}): hay un plan nuevo.`,
    });
    yaAvisados.add(clave);
  }
  return avisos;
}
