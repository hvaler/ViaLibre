/**
 * Respuestas de la API propia: JSON con cabeceras de seguridad, errores legibles, validación del cuerpo con zod,
 * límite de tamaño y límite de peticiones por IP. Solo servidor.
 */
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

/** Lee y valida el cuerpo JSON. Devuelve el dato o una respuesta de error (413, 400). */
export async function cuerpo<T>(req: Request, esquema: z.ZodType<T>, maxBytes = 8_192): Promise<{ ok: true; dato: T } | { ok: false; respuesta: Response }> {
  const texto = await req.text();
  if (new TextEncoder().encode(texto).length > maxBytes) return { ok: false, respuesta: error(413, `El cuerpo supera ${maxBytes} bytes.`) };
  let crudo: unknown;
  try { crudo = JSON.parse(texto || "{}"); } catch { return { ok: false, respuesta: error(400, "El cuerpo no es JSON.") }; }
  const r = esquema.safeParse(crudo);
  if (!r.success) return { ok: false, respuesta: error(400, "El cuerpo no cumple el esquema.", r.error.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`)) };
  return { ok: true, dato: r.data };
}

/** Límite de peticiones por IP en una ventana deslizante (en memoria de la instancia). */
export function limitador(maximo: number, ventanaMs: number) {
  const vistos = new Map<string, number[]>();
  return (req: Request): Response | null => {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
    const ahora = Date.now();
    const lista = (vistos.get(ip) ?? []).filter((t) => ahora - t < ventanaMs);
    if (lista.length >= maximo) {
      vistos.set(ip, lista);
      return error(429, `Demasiadas peticiones: máximo ${maximo} cada ${ventanaMs / 1000} s.`);
    }
    lista.push(ahora);
    vistos.set(ip, lista);
    if (vistos.size > 5_000) vistos.clear();
    return null;
  };
}
