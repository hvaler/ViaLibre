import { describe, expect, it } from "vitest";
import { opcionesRuta, proximosTrenes, rutaSinEscalones, SIN_RUTA } from "./vistas";

describe("Rutas sin escalones a cualquier estación del piloto", () => {
  it("ofrece las estaciones del modelo y las paradas de la C-3 y la C-4", () => {
    const ids = opcionesRuta().map((x) => x.stop_id);
    expect(ids).toContain("18000");
    expect(ids).toContain("37012");
    expect(ids.length).toBeGreaterThan(10);
  });
  it("Parla → Atocha a las 7:50 sin averías: primer tren y plan con pasos", () => {
    const r = rutaSinEscalones("37012", "18000", "7:50", []);
    expect(r.tren).toMatch(/^C-4 de las \d{1,2}:\d{2}$/);
    expect(r.hay).toBe(true);
    expect(r.pasos.length).toBeGreaterThan(0);
  });
  it("próximos trenes desde Parla a las 7:50: el primero accesible es la C-4 de las 7:55", () => {
    const p = proximosTrenes("37012", "18000", "7:50");
    expect(p.length).toBe(4);
    expect(p.find((x) => x.accesible === true)).toMatchObject({ hora: "7:55", linea: "C-4" });
    expect(rutaSinEscalones("37012", "18000", "7:50", []).proximos).toEqual(p);
  });
  it("misma estación o sin trenes: pide asistencia", () => {
    expect(rutaSinEscalones("18000", "18000", "7:50", []).texto).toBe(SIN_RUTA);
    expect(rutaSinEscalones("37012", "18000", "23:59", []).hay).toBe(false);
  });
});
