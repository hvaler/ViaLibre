import { describe, expect, it } from "vitest";
import { z } from "zod";
import { cuerpo, ipCliente, limitador, operador } from "./http";

const peticion = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  new Request("http://x/api", { method: "POST", body, headers, ...(body instanceof ReadableStream ? { duplex: "half" } : {}) } as RequestInit);

describe("cuerpo", () => {
  const E = z.object({ a: z.number() });

  it("acepta un cuerpo válido", async () => {
    const r = await cuerpo(peticion('{"a":1}'), E);
    expect(r.ok && r.dato).toEqual({ a: 1 });
  });

  it("devuelve 413 por Content-Length sin leer el cuerpo", async () => {
    const r = await cuerpo(peticion("{}", { "content-length": "999999" }), E, 100);
    expect(!r.ok && r.respuesta.status).toBe(413);
  });

  it("corta el flujo al pasar del tope aunque no declare Content-Length", async () => {
    let enviados = 0;
    const flujo = new ReadableStream<Uint8Array>({
      pull(c) { enviados++; c.enqueue(new Uint8Array(64)); if (enviados > 1000) c.close(); },
    });
    const r = await cuerpo(peticion(flujo), E, 256);
    expect(!r.ok && r.respuesta.status).toBe(413);
    expect(enviados).toBeLessThan(20);
  });
});

describe("ipCliente y limitador", () => {
  it("no se fía de la primera entrada de x-forwarded-for", () => {
    expect(ipCliente(peticion(null, { "x-forwarded-for": "1.1.1.1, 9.9.9.9" }))).toBe("9.9.9.9");
    expect(ipCliente(peticion(null, { "x-forwarded-for": "1.1.1.1", "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
  });

  it("cambiar la primera entrada de x-forwarded-for no salta el límite", () => {
    const lim = limitador(2, 60_000);
    const con = (falsa: string) => lim(peticion(null, { "x-forwarded-for": `${falsa}, 9.9.9.9` }));
    expect(con("1.1.1.1")).toBeNull();
    expect(con("2.2.2.2")).toBeNull();
    expect(con("3.3.3.3")?.status).toBe(429);
  });

  it("muchas IP nuevas no reinician el límite de las demás", () => {
    const lim = limitador(1, 60_000, 3);
    const de = (ip: string) => lim(peticion(null, { "x-real-ip": ip }));
    expect(de("A")).toBeNull();
    expect(de("A")?.status).toBe(429);
    de("B"); de("C");
    expect(de("A")?.status).toBe(429); // A sigue limitada; sale la más antigua solo si pasa de 3
  });
});

describe("operador", () => {
  const conClave = { VL_CLAVE_OPERADOR: "clave-de-prueba" };
  const con = (auth?: string) => peticion(null, auth ? { authorization: auth } : {});

  it("sin la variable en el servidor, registrar y cerrar quedan desactivados (503)", () => {
    expect(operador(con("Bearer algo"), {})?.status).toBe(503);
  });

  it("sin cabecera o con otra clave: 401", () => {
    expect(operador(con(), conClave)?.status).toBe(401);
    expect(operador(con("Bearer otra"), conClave)?.status).toBe(401);
    expect(operador(con("clave-de-prueba"), conClave)?.status).toBe(401);
  });

  it("con la clave correcta deja pasar", () => {
    expect(operador(con("Bearer clave-de-prueba"), conClave)).toBeNull();
  });
});
