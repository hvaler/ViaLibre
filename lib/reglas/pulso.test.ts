import { describe, expect, it } from "vitest";
import { agruparPulso, fusionarFuentes, sePuedeAvisar, UMBRAL_PULSO } from "./pulso";

const r = (viajero: string, hora: string, elemento = "ASCEN-03-C") => ({ viajero, stop_id: "18000", elemento, hora });

describe("Pulso · simulado", () => {
  it("con 3 viajeros distintos la incidencia queda validada; el mismo viajero dos veces cuenta una", () => {
    expect(UMBRAL_PULSO).toBe(3);
    expect(agruparPulso([r("a", "7:33"), r("a", "7:34"), r("b", "7:35")])[0]!.validada).toBe(false);
    const [p] = agruparPulso([r("a", "7:36"), r("b", "7:33"), r("c", "7:37"), r("d", "7:34")]);
    expect(p).toMatchObject({ viajeros: 4, primera: "7:33", validada: true });
  });

  it("validada solo en Pulso: alternativa preparada, sin confirmar y sin aviso", () => {
    const [f] = fusionarFuentes(agruparPulso([r("a", "7:33"), r("b", "7:34"), r("c", "7:36")]), []);
    expect(f).toMatchObject({ origen: "Pulso", confirmada: false, alternativa: "preparada" });
    expect(sePuedeAvisar(f!)).toBe(false);
  });

  it("en Pulso y en IRIS: gana IRIS, sin duplicados, y ya se puede avisar", () => {
    const pulso = agruparPulso([r("a", "7:33"), r("b", "7:34"), r("c", "7:36"), r("d", "7:37"), r("e", "7:38", "ESCM-37")]);
    const f = fusionarFuentes(pulso, [{ stop_id: "18000", elemento: "ascen-03-c " }, { stop_id: "18000", elemento: "ASCEN-03-C" }]);
    expect(f.filter((x) => x.elemento.toUpperCase().trim() === "ASCEN-03-C")).toHaveLength(1);
    expect(f[0]).toMatchObject({ origen: "IRIS", viajeros: 4, confirmada: true, alternativa: "enviable" });
    expect(sePuedeAvisar(f[0]!)).toBe(true);
    expect(f.find((x) => x.elemento === "ESCM-37")).toMatchObject({ origen: "Pulso", alternativa: "ninguna" });
  });
});
