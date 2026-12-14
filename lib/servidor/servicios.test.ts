import { describe, expect, it } from "vitest";
import type { Aviso } from "../dominio";
import { iris } from "./contexto";
import { cerrar } from "./servicios";
import { averiaLocal } from "./vistas";

const aviso = (averia_id: string, trayecto_id: string): Aviso => ({
  averia_id, trayecto_id, perfil: "sin escalones", hora: "7:52", motivo: "Tu plan cambia", tipo: "averia",
});

describe("cerrar", () => {
  it("da «vía libre» también a los avisos de la copia de la sesión que esta instancia no tenía (una vez por trayecto)", () => {
    const sesion = "prueba-cierre-copia";
    const a = averiaLocal("VL-T-001", { stop_id: "18101", elemento: "ASCEN-03", personas_dentro: "no", estado: "parado", anden: null }, []);
    iris.guardar(a, sesion);
    iris.avisar([aviso(a.id, "getafe")]);
    const copia = { averia: a, avisos: [aviso(a.id, "marta"), aviso(a.id, "getafe"), aviso(a.id, "marta"), aviso("OTRA", "villaverde")] };
    const r = cerrar(a.id, { confirmado: true, hora: "10:05", sesion, copia });
    expect(r.status).toBe(200);
    const avisos = (r.cuerpo as { avisos: Aviso[] }).avisos;
    expect(avisos.map((x) => x.trayecto_id).sort()).toEqual(["getafe", "marta"]);
    expect(avisos.every((x) => x.tipo === "via_libre" && x.hora === "10:05")).toBe(true);
  });

  it("no acepta copia en la sesión de la API: la copia solo vale para sesiones de demo", () => {
    const a = averiaLocal("VL-T-003", { stop_id: "18101", elemento: "ASCEN-01", personas_dentro: "no", estado: "parado", anden: null }, []);
    const r = cerrar(a.id, { confirmado: true, sesion: "api", copia: { averia: a, avisos: [] } });
    expect(r.status).toBe(400);
    expect(iris.obtener(a.id)).toBeUndefined();
  });

  it("no cierra una avería de otra sesión", () => {
    const a = averiaLocal("VL-T-002", { stop_id: "18101", elemento: "ASCEN-04", personas_dentro: "no", estado: "parado", anden: null }, []);
    iris.guardar(a, "sesion-uno");
    expect(cerrar(a.id, { confirmado: true, sesion: "sesion-dos" }).status).toBe(404);
  });
});
