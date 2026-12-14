/** Pruebas del esquema de niveles y del aviso por cambio de plan, con el modelo real de `datos/estaciones.json`. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { Trayecto } from "../dominio";
import { avisosPorCambioDePlan, caminoEntre, esquemaDeEstacion, Horario, planAlternativo, validarModeloEstaciones } from "./index";

const leer = (r: string) => JSON.parse(readFileSync(path.join(process.cwd(), r), "utf8"));
const modelo = validarModeloEstaciones(leer("datos/estaciones.json"));
const horario = Horario.parse(leer("datos/horario-madrid-2026-12-14.json"));
const atocha = modelo.estaciones.find((e) => e.stop_id === "18000")!;
const sol = modelo.estaciones.find((e) => e.stop_id === "18101")!;
const marta = Trayecto.parse((leer("datos/demo/trayectos.json").trayectos as { id: string }[]).find((t) => t.id === "marta"));

describe("esquemaDeEstacion", () => {
  it("Atocha con el ASCEN-03-C averiado: llegas por la vía 7 y sales por ASCEN-04-C y ASCEN-15-C", () => {
    const e = esquemaDeEstacion(atocha, new Set(["ASCEN-03-C"]), { tipo: "llegada", llega: { anden: "anden-7-8", via: 7, hora: "8:37" }, habitual: { anden: "anden-5-6", via: 6 } });
    expect(e.niveles.map((n) => n.tipo).slice(0, 2)).toEqual(["calle", "vestibulo"]);
    expect(e.niveles.find((n) => n.id === "anden-7-8")!.marcas).toEqual(["Llegas aquí a las 8:37 (vía 7)"]);
    expect(e.niveles.find((n) => n.id === "anden-5-6")!.marcas).toEqual(["Aquí llegarías (vía 6)"]);
    expect(e.conectores.find((k) => k.id === "ASCEN-03-C")).toMatchObject({ funciona: false, enCamino: false });
    expect(e.conectores.filter((k) => k.enCamino).map((k) => k.id).sort()).toEqual(["ASCEN-04-C", "ASCEN-15-C"]);
    expect(e.niveles.filter((n) => n.enCamino).map((n) => n.id)).toEqual(["calle", "vestibulo", "anden-7-8"]);
    expect(e.lista.join(" ")).toMatch(/ASCEN-03-C, del andén de las vías 5 y 6, está averiado: por eso no llegas por la vía 6/);
    expect(e.supuesto).toBe("Esquema supuesto: sin plano oficial");
  });

  it("Sol: cambias de sentido en el mismo andén, sin ascensor", () => {
    const e = esquemaDeEstacion(sol, new Set(), { tipo: "transbordo", llega: { anden: "anden-central", via: 1, hora: "8:27" }, sale: { anden: "anden-central", via: 2, hora: "8:32", linea: "C-3" } });
    expect(e.nota).toBe("Cambias de sentido en el mismo andén");
    expect(e.conectores.some((k) => k.enCamino)).toBe(false);
    expect(e.niveles.find((n) => n.id === "anden-central")!.marcas).toEqual(["Llegas a las 8:27 (vía 1)", "Sales a las 8:32 (vía 2)"]);
  });

  it("las escaleras nunca forman parte del camino sin escalones", () => {
    expect(caminoEntre(atocha, "anden-5-6", ["calle"], new Set(["ASCEN-03-C"]))).toBeNull();
    expect(caminoEntre(atocha, "anden-5-6", ["calle"], new Set(["ESCM-37"]))?.conectores).toEqual(["ASCEN-03-C", "ASCEN-15-C"]);
  });
});

describe("avisosPorCambioDePlan", () => {
  it("si Sol también falla, Marta recibe un aviso porque su plan cambiaba de tren allí", () => {
    const A = { stop_id: "18000", elemento: "ASCEN-03-C", cerrada_en: null };
    const antes = planAlternativo(marta, [A], horario, modelo);
    const despues = planAlternativo(marta, [A, { stop_id: "18101", elemento: "ASCEN-03", cerrada_en: null }], horario, modelo);
    const avisos = avisosPorCambioDePlan({ id: "VL-2", stop_id: "18101", elemento: "ASCEN-03" }, "Sol", [{ trayecto: marta, antes, despues }], 7 * 60 + 52);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ trayecto_id: "marta", hora: "7:52" });
    // Sin cambio de plan no hay aviso
    expect(avisosPorCambioDePlan({ id: "VL-3", stop_id: "18101", elemento: "ASCEN-03" }, "Sol", [{ trayecto: marta, antes, despues: antes }], 470)).toHaveLength(0);
  });
});
