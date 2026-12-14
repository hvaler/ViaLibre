/**
 * Pulso · simulado: los viajeros marcan en la app que un ascensor no funciona. Con 3 viajeros distintos o más, la
 * incidencia queda validada y Vía Libre prepara la alternativa, pero no la envía: el aviso solo sale cuando el
 * personal la confirma en IRIS. Si la misma avería (estación + código) está en Pulso y en IRIS, gana IRIS y no se
 * duplica.
 */

export const UMBRAL_PULSO = 3;

export interface ReportePulso { viajero: string; stop_id: string; elemento: string; hora: string }

export interface IncidenciaPulso {
  stop_id: string;
  elemento: string;
  /** Viajeros distintos que la han marcado. */
  viajeros: number;
  primera: string;
  validada: boolean;
}

export interface IncidenciaFusionada {
  stop_id: string;
  elemento: string;
  origen: "IRIS" | "Pulso";
  viajeros: number;
  confirmada: boolean;
  alternativa: "enviable" | "preparada" | "ninguna";
}

const clave = (x: { stop_id: string; elemento: string }) => `${x.stop_id.trim()}|${x.elemento.trim().toUpperCase()}`;
const minutos = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return (a ?? 0) * 60 + (b ?? 0);
};

/** Agrupa los reportes por equipo y cuenta viajeros distintos (el mismo viajero dos veces cuenta una). */
export function agruparPulso(reportes: ReportePulso[]): IncidenciaPulso[] {
  const grupos = new Map<string, { r: ReportePulso; viajeros: Set<string>; primera: string }>();
  for (const r of reportes) {
    const k = clave(r);
    const g = grupos.get(k);
    if (!g) grupos.set(k, { r, viajeros: new Set([r.viajero]), primera: r.hora });
    else {
      g.viajeros.add(r.viajero);
      if (minutos(r.hora) < minutos(g.primera)) g.primera = r.hora;
    }
  }
  return [...grupos.values()].map(({ r, viajeros, primera }) => ({
    stop_id: r.stop_id.trim(), elemento: r.elemento.trim().toUpperCase(), viajeros: viajeros.size, primera, validada: viajeros.size >= UMBRAL_PULSO,
  }));
}

/** Une Pulso e IRIS sin duplicados: si está en los dos, gana IRIS (confirmada); lo que solo está en Pulso no se avisa. */
export function fusionarFuentes(pulso: IncidenciaPulso[], iris: { stop_id: string; elemento: string }[]): IncidenciaFusionada[] {
  const porClave = new Map(pulso.map((p) => [clave(p), p]));
  const vistos = new Set<string>();
  const out: IncidenciaFusionada[] = [];
  for (const a of iris) {
    const k = clave(a);
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push({ stop_id: a.stop_id, elemento: a.elemento, origen: "IRIS", viajeros: porClave.get(k)?.viajeros ?? 0, confirmada: true, alternativa: "enviable" });
  }
  for (const p of pulso) {
    if (vistos.has(clave(p))) continue;
    vistos.add(clave(p));
    out.push({ stop_id: p.stop_id, elemento: p.elemento, origen: "Pulso", viajeros: p.viajeros, confirmada: false, alternativa: p.validada ? "preparada" : "ninguna" });
  }
  return out;
}

/** El aviso a los viajeros solo sale con la confirmación de IRIS. */
export function sePuedeAvisar(i: Pick<IncidenciaFusionada, "confirmada">): boolean {
  return i.confirmada;
}
