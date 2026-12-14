import { describe, expect, it } from "vitest";
import { CANALES, NOTA_CANAL, rutasHabituales } from "./rutas";
import { Alta, altaPorDefecto } from "./vista";

const nombres: Record<string, string> = { "37012": "Parla", "18000": "Madrid-Atocha Cercanías" };
const nombre = (s: string) => nombres[s] ?? s;

describe("Mis rutas habituales y canal del aviso", () => {
  it("el canal por defecto es la app y WhatsApp lleva «simulado»", () => {
    expect(CANALES.app).toBe("En la app");
    expect(CANALES.whatsapp).toBe("Por WhatsApp · simulado");
    expect(NOTA_CANAL).toContain("En la demo el aviso se muestra aquí");
  });
  it("lista los trayectos guardados con origen, destino, hora y canal", () => {
    const r = rutasHabituales([altaPorDefecto(), null, { ...altaPorDefecto(), canal: "whatsapp" }], nombre);
    expect(r).toEqual([
      { origen: "Parla", destino: "Madrid-Atocha Cercanías", hora: "7:55", linea: "C-4", canal: "En la app" },
      { origen: "Parla", destino: "Madrid-Atocha Cercanías", hora: "7:55", linea: "C-4", canal: "Por WhatsApp · simulado" },
    ]);
  });
  it("el alta no admite número de teléfono: se descarta", () => {
    const a = Alta.parse({ ...altaPorDefecto(), canal: "whatsapp", telefono: "600000000" });
    expect(a).not.toHaveProperty("telefono");
    expect(a.canal).toBe("whatsapp");
  });
});

import { anadirReciente, personasAyudadas } from "./rutas";

describe("Recientes y contador (simulado)", () => {
  const b = (o: string, d: string) => ({ origen: o, destino: d, origenNombre: o, destinoNombre: d });
  it("guarda las últimas 5 búsquedas, sin repetir, la más nueva primero", () => {
    let l: ReturnType<typeof anadirReciente> = [];
    for (const d of ["1", "2", "3", "4", "5", "6", "2"]) l = anadirReciente(l, b("0", d));
    expect(l.map((x) => x.destino)).toEqual(["2", "6", "5", "4", "3"]);
  });
  it("cuenta trayectos avisados distintos más asistencias simuladas", () => {
    expect(personasAyudadas([{ avisos: [{ trayecto_id: "marta" }, { trayecto_id: "luis" }] }, { avisos: [{ trayecto_id: "marta" }] }], 2)).toBe(4);
    expect(personasAyudadas([], 0)).toBe(0);
  });
});
