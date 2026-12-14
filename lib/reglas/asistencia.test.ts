import { describe, expect, it } from "vitest";
import { ACUSE_ATENDO, comprobarSolicitud, estacionDeFalla, PUNTOS_ENCUENTRO, resumenSolicitud, TIPOS_AYUDA } from "./asistencia";

const buena = { estacion: "Madrid-Atocha Cercanías", tipo: TIPOS_AYUDA[0], punto: PUNTOS_ENCUENTRO[0], tren: "C-4", hora: "7:55" } as const;

describe("Asistencia de Renfe Atendo (simulado)", () => {
  it("los tipos de ayuda y los puntos de encuentro son los acordados", () => {
    expect(TIPOS_AYUDA).toEqual(["Silla de ruedas: acompañamiento y rampa al tren", "Acompañamiento", "Rampa de acceso al tren", "Ayuda para persona con discapacidad visual"]);
    expect(PUNTOS_ENCUENTRO).toEqual(["Andén de llegada", "Vestíbulo o punto de atención", "Acceso desde la calle"]);
  });
  it("una solicitud completa se puede enviar", () => {
    expect(comprobarSolicitud(buena)).toEqual({});
    expect(resumenSolicitud(buena)).toContain("Andén de llegada");
  });
  it("sin estación, tipo u hora válida no se envía", () => {
    const e = comprobarSolicitud({ ...buena, estacion: " ", hora: "pronto", tipo: undefined });
    expect(Object.keys(e).sort()).toEqual(["estacion", "hora", "tipo"]);
  });
  it("el acuse dice simulado y no promete la asistencia", () => {
    expect(ACUSE_ATENDO).toBe("Solicitud enviada a Renfe Atendo · simulado. Te confirmaremos si hay personal disponible.");
    expect(ACUSE_ATENDO).not.toMatch(/garantiz|confirmada|te esperar/i);
  });
  it("saca la estación de la pestaña «Si … también falla»", () => {
    expect(estacionDeFalla("Si Sol también falla")).toBe("Sol");
    expect(estacionDeFalla(null)).toBeNull();
  });
});
