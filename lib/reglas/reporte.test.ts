import { describe, expect, it } from "vitest";
import { EntradaReporte, estadoReporte, PENDIENTE, VERIFICADA } from "./reporte";

const base = { stop_id: "18000", tipo: "Ascensor", elemento: "ASCEN-04-C", texto: "No abre la puerta", previos: 0, confirmadaIris: false } as const;

describe("Reportar incidencia (Pulso · simulado)", () => {
  it("un reporte solo queda pendiente de confirmar", () => {
    expect(estadoReporte(1, false)).toEqual({ verificada: false, etiqueta: PENDIENTE });
  });
  it("3 viajeros o la confirmación en IRIS lo verifican", () => {
    expect(estadoReporte(3, false).etiqueta).toBe(VERIFICADA);
    expect(estadoReporte(1, true).etiqueta).toBe(VERIFICADA);
  });
  it("el texto se limita a 280 caracteres y no admite datos personales extra", () => {
    expect(EntradaReporte.safeParse({ ...base, texto: "x".repeat(281) }).success).toBe(false);
    const ok = EntradaReporte.parse({ ...base, telefono: "600000000" });
    expect(ok).not.toHaveProperty("telefono");
  });
});
