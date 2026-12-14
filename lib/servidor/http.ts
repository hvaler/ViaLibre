/**
 * Respuestas de la API propia: JSON con cabeceras de seguridad, errores legibles, validación del cuerpo con zod,
 * límite de tamaño y límite de peticiones por IP. Solo servidor.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { z } from "zod";

/** CSP de las respuestas de la API: no cargan nada ni se pueden incrustar. */
export const CSP_API = "default-src 'none'; frame-ancestors 'none'";

export function json(dato: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(dato, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": CSP_API,
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

export function error(status: number, mensaje: string, detalle?: unknown): Response {
  return json({ error: mensaje, ...(detalle === undefined ? {} : { detalle }) }, status);
}

/** Lee el cuerpo como texto sin pasar de `maxBytes`: corta en cuanto el flujo supera el tope. */
async function leerConTope(req: Request, maxBytes: number): Promise<string | null> {
  const declarado = Number(req.headers.get("content-length"));
  if (Number.isFinite(declarado) && declarado > maxBytes) return null;
  if (!req.body) return "";
  const lector = req.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { await lector.cancel(); return null; }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let i = 0;
  for (const t of trozos) { todo.set(t, i); i += t.byteLength; }
  return new TextDecoder().decode(todo);
}

/** Lee y valida el cuerpo JSON. Devuelve el dato o una respuesta de error (413, 400). */
export async function cuerpo<T>(req: Request, esquema: z.ZodType<T>, maxBytes = 8_192): Promise<{ ok: true; dato: T } | { ok: false; respuesta: Response }> {
  const texto = await leerConTope(req, maxBytes);
  if (texto === null) return { ok: false, respuesta: error(413, `El cuerpo supera ${maxBytes} bytes.`) };
  let crudo: unknown;
  try { crudo = JSON.parse(texto || "{}"); } catch { return { ok: false, respuesta: error(400, "El cuerpo no es JSON.") }; }
  const r = esquema.safeParse(crudo);
  if (!r.success) return { ok: false, respuesta: error(400, "El cuerpo no cumple el esquema.", r.error.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`)) };
  return { ok: true, dato: r.data };
}

/**
 * IP del cliente según el proxy de la plataforma. En Vercel, `x-vercel-forwarded-for` y `x-real-ip` los pone el
 * propio proxy; de `x-forwarded-for` se toma la última entrada (la que añade el proxy), no la primera, que la
 * puede escribir el cliente.
 */
export function ipCliente(req: Request): string {
  const h = req.headers;
  const xff = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || xff?.at(-1) || "local";
}

/** Límite de peticiones por IP en una ventana deslizante (en memoria de la instancia). */
export function limitador(maximo: number, ventanaMs: number, maxIps = 5_000) {
  const vistos = new Map<string, number[]>();
  return (req: Request): Response | null => {
    const ip = ipCliente(req);
    const ahora = Date.now();
    const lista = (vistos.get(ip) ?? []).filter((t) => ahora - t < ventanaMs);
    vistos.delete(ip); // se vuelve a insertar al final: el Map queda ordenado de menos a más reciente
    if (lista.length >= maximo) {
      vistos.set(ip, lista);
      return error(429, `Demasiadas peticiones: máximo ${maximo} cada ${ventanaMs / 1000} s.`);
    }
    lista.push(ahora);
    vistos.set(ip, lista);
    // Si hay demasiadas IP, se sacan las más antiguas (nunca se vacía todo: eso reiniciaría los límites).
    for (const clave of vistos.keys()) {
      if (vistos.size <= maxIps) break;
      vistos.delete(clave);
    }
    return null;
  };
}

/** Variable de entorno con la clave del operador del CAU. Solo en Vercel y en `.env.local`; nunca en el cliente. */
export const VARIABLE_CLAVE_OPERADOR = "VL_CLAVE_OPERADOR";

const resumen = (t: string) => createHash("sha256").update(t, "utf8").digest();

/**
 * Comprueba en el servidor la clave del operador (`Authorization: Bearer <clave>`) antes de registrar o cerrar.
 * Sin la variable configurada, registrar y cerrar quedan desactivados (503): nunca abiertos por defecto.
 * La comparación es de tiempo constante sobre el SHA-256, para no filtrar la longitud ni el prefijo.
 */
export function operador(req: Request, entorno: Record<string, string | undefined> = process.env): Response | null {
  const clave = entorno[VARIABLE_CLAVE_OPERADOR]?.trim();
  if (!clave) return error(503, "Registrar y cerrar están desactivados: falta la clave del operador en el servidor.");
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") ?? "");
  const dada = m?.[1]?.trim();
  if (!dada || !timingSafeEqual(resumen(dada), resumen(clave))) {
    return json({ error: "Hace falta la clave del operador del CAU." }, 401, { "WWW-Authenticate": 'Bearer realm="cau"' });
  }
  return null;
}
