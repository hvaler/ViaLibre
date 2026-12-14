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
