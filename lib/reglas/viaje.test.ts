import { describe, expect, it } from "vitest";
import { estadoEstacion, rutaInterior, veredictoRecorrido } from "./viaje";
import { EstacionModelo } from "./estaciones";
import modelo from "../../datos/estaciones.json";

const atocha = EstacionModelo.parse(modelo.estaciones.find((e) => e.stop_id === "18000"));
const sol = EstacionModelo.parse(modelo.estaciones.find((e) => e.stop_id === "18101"));

const base = {
  estaciones: [{ nombre: "Parla", accesible: true }, { nombre: "Sol", accesible: true }, { nombre: "Atocha", accesible: true }],
  ascensores: [{ id: "ASCEN-04-C", estado: "servicio" as const }, { id: "ASCEN-15-C", estado: "servicio" as const }],
  trenes: [{ nombre: "C-4 de las 7:55", accesible: true }, { nombre: "C-3 de las 8:32", accesible: true }],
};

describe("veredictoRecorrido", () => {
  it("todo accesible y confirmado: «Todo el recorrido es sin escalones»", () => {
    expect(veredictoRecorrido(base)).toMatchObject({ estado: "sin-escalones", titulo: "Todo el recorrido es sin escalones" });
  });
  it("un tren C-5 no accesible en el GTFS: «Recorrido no accesible», nunca sin escalones", () => {
    const v = veredictoRecorrido({ ...base, trenes: [...base.trenes, { nombre: "C-5 de las 8:40", accesible: false }] });
    expect(v.estado).toBe("no-accesible");
    expect(v.titulo).toBe("Recorrido no accesible");
    expect(v.motivos[0]).toMatch(/C-5/);
  });
  it("un ascensor sin confirmar: «Sin confirmar»", () => {
    const v = veredictoRecorrido({ ...base, ascensores: [{ id: "ASCEN-04-C", estado: "sin-confirmar" }] });
    expect(v.estado).toBe("sin-confirmar");
    expect(v.titulo).not.toMatch(/sin escalones/);
  });
  it("un tren sin dato de accesibilidad: «Sin confirmar»", () => {
    expect(veredictoRecorrido({ ...base, trenes: [{ nombre: "C-4", accesible: null }] }).estado).toBe("sin-confirmar");
  });
  it("lo no accesible manda sobre lo dudoso", () => {
    const v = veredictoRecorrido({ ...base, ascensores: [{ id: "X", estado: "sin-confirmar" }], trenes: [{ nombre: "C-5", accesible: false }] });
    expect(v.estado).toBe("no-accesible");
  });
  it("un ascensor averiado en el camino o una estación no accesible: «Recorrido no accesible»", () => {
    expect(veredictoRecorrido({ ...base, ascensores: [{ id: "ASCEN-03-C", estado: "averiado" }] }).estado).toBe("no-accesible");
    expect(veredictoRecorrido({ ...base, estaciones: [{ nombre: "X", accesible: false }] }).estado).toBe("no-accesible");
  });
  it("sin trenes no se da por accesible", () => {
    expect(veredictoRecorrido({ ...base, trenes: [] }).estado).toBe("sin-confirmar");
  });
});

describe("rutaInterior", () => {
  it("Marta en Atocha: vía 7 → ASCEN-04-C → vestíbulo → ASCEN-15-C → calle", () => {
    const r = rutaInterior(atocha, { nivel: "anden-7-8", via: 7 }, { nivel: "calle" }, new Set(["ASCEN-03-C"]));
    expect(r?.ascensores).toEqual(["ASCEN-04-C", "ASCEN-15-C"]);
    expect(r?.niveles).toEqual(["anden-7-8", "vestibulo", "calle"]);
    expect(r?.pasos[0]!.texto).toBe("A · Origen: la vía 7 (nivel −3).");
    expect(r?.pasos.at(-1)!.texto).toBe("B · Destino: la calle (nivel 0).");
  });
  it("con el ASCEN-03-C averiado no hay camino sin escalones al andén de las vías 5 y 6 (la escalera no cuenta)", () => {
    expect(rutaInterior(atocha, { nivel: "anden-5-6", via: 6 }, { nivel: "calle" }, new Set(["ASCEN-03-C"]))).toBeNull();
  });
  it("Sol: transbordo en el mismo andén, de la vía 1 a la vía 2, sin ascensores", () => {
    const r = rutaInterior(sol, { nivel: "anden-central", via: 1 }, { nivel: "anden-central", via: 2 }, new Set());
    expect(r?.ascensores).toEqual([]);
    expect(r?.pasos.map((p) => p.tipo)).toEqual(["inicio", "andar", "fin"]);
  });
});

describe("estadoEstacion", () => {
  const ruta = rutaInterior(atocha, { nivel: "anden-7-8", via: 7 }, { nivel: "calle" }, new Set(["ASCEN-03-C"]));
  it("avería con camino alternativo", () => {
    expect(estadoEstacion({ accesible: true, averiadas: ["ASCEN-03-C"], ruta, conPlano: true, irisConsultado: true }).estado).toBe("Ascensor averiado: ruta alternativa");
  });
  it("ascensores sin consultar en IRIS: sin confirmar", () => {
    expect(estadoEstacion({ accesible: true, averiadas: [], ruta, conPlano: true, irisConsultado: false }).estado).toBe("Sin confirmar");
  });
  it("sin incidencias", () => {
    expect(estadoEstacion({ accesible: true, averiadas: [], ruta, conPlano: true, irisConsultado: true }).estado).toBe("Sin incidencias");
  });
});
