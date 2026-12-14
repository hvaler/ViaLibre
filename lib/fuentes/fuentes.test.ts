/** Pruebas de los adaptadores: copias fechadas de `datos/` validadas con zod y vuelta a la copia si la red falla. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ultimaCopia, leerJson } from "./comun";
import { crtm } from "./crtm";
import { modeloEstaciones, trayectosDemo } from "./estaciones";
import { horario } from "./gtfs";
import { avisosDeAscensores, avisosOficiales, FeedAlerts, retrasos } from "./gtfsrt";

afterEach(() => vi.unstubAllGlobals());

describe("copias locales", () => {
  it("horario, modelo de estaciones y trayectos de la demo cumplen sus esquemas", () => {
    expect(horario().viajes.length).toBeGreaterThan(1000);
    expect(modeloEstaciones().estaciones.length).toBeGreaterThan(0);
    expect(trayectosDemo()).toHaveLength(5);
    expect(trayectosDemo().every((t) => t.ficticio)).toBe(true);
  });

  it("el CRTM da el grado de Atocha y sus andenes, con la fecha de actualización del CRTM", () => {
    const c = crtm();
    expect(c.dato.estaciones.find((e) => e.stop_id === "18000")?.grado).toBe("T");
    const andenes = c.dato.detalle["18000"]?.andenes.map((a) => a.numero);
    expect(andenes).toEqual(expect.arrayContaining([6, 7, 8]));
    expect(c.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("los avisos del GTFS-RT de ascensores salen con su estación y el enlace al aviso oficial", () => {
    const feed = FeedAlerts.parse(leerJson(ultimaCopia("gtfsrt-alerts-")!));
    const avisos = avisosDeAscensores(feed);
    expect(avisos.length).toBeGreaterThan(0);
    expect(avisos.every((a) => /ascensor|escalera|elevador|montacargas/i.test(a.texto))).toBe(true);
    expect(avisos[0]?.url).toMatch(/^https:\/\/www\.renfe\.com\//);
  });
});

describe("GTFS-RT sin red", () => {
  it("si el feed no responde, usa la copia local y dice de cuándo es", async () => {
    vi.stubGlobal("fetch", async () => { throw new Error("sin red"); });
    const a = await avisosOficiales(["18000", "18101", "37012"]);
    expect(a.origen).toBe("copia local");
    expect(a.motivo).toMatch(/sin red/);
    expect(a.fecha).toMatch(/^2026-/);
    const r = await retrasos();
    expect(r.origen).toBe("copia local");
    expect(Object.keys(r.dato).length).toBeGreaterThan(0);
  });
});

describe("Atocha en 3D", () => {
  it("sale de datos/estaciones.json: cinco andenes de dos vías, los seis ascensores del inventario y la ruta de Marta", async () => {
    const { datosAtocha3d } = await import("./atocha3d");
    const d = datosAtocha3d(modeloEstaciones(), "ASCEN-03-C");
    expect(d.niveles.map((n) => [n.tipo, n.nivel])).toContainEqual(["calle", 0]);
    expect(d.niveles.map((n) => [n.tipo, n.nivel])).toContainEqual(["vestibulo", -1]);
    expect(d.andenes.map((a) => a.vias.map((v) => v.numero))).toEqual([[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]]);
    expect(d.ascensores.map((a) => a.id).sort()).toEqual(["ASCEN-01-C", "ASCEN-02-C", "ASCEN-03-C", "ASCEN-04-C", "ASCEN-05-C", "ASCEN-15-C"]);
    expect(d.ascensores.find((a) => a.id === "ASCEN-03-C")?.conecta).toEqual(["vestibulo", "anden-5-6"]);
    expect(d.ruta_marta.pasos).toEqual(["anden-7-8", "ASCEN-04-C", "vestibulo", "ASCEN-15-C", "calle"]);
    expect(d.escenario_a.averias).toEqual([{ elemento: "ASCEN-03-C", stop_id: "18000" }]);
  });
});
