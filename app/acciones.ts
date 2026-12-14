"use server";

/**
 * Acciones del servidor de la demo enganchada (M3b). Las pantallas nunca llaman a la API con la clave del operador:
 * registrar y cerrar pasan por aquí, que llama a los manejadores de la API en el propio servidor con
 * `Authorization: Bearer <VL_CLAVE_OPERADOR>` (variable de entorno de servidor). `GROQ_API_KEY` tampoco sale de aquí.
 *
 * Cada acción valida su entrada con zod, aplica un límite por IP y no guarda estado propio: la pestaña manda su
 * sesión de demo (averías, avisos y alta).
 */
import { headers } from "next/headers";
import { SESION_API } from "@/lib/servidor/contexto";
import { z } from "zod";
import { POST as postAveria } from "@/app/api/averias/route";
import { POST as postCerrar } from "@/app/api/averias/[id]/cerrar/route";
import { Alta, AveriaDemo, Hora, type Resultado, type VistaCierre, type VistaClasificacion, type VistaRegistro, type VistaViajera } from "@/lib/demo/vista";
import { Averia } from "@/lib/dominio";
import { LONGITUD_MAXIMA } from "@/lib/modelo/clasificar";
import { EntradaReporte, estadoReporte } from "@/lib/reglas/reporte";
import { limitador } from "@/lib/servidor/http";
import { VARIABLE_CLAVE_OPERADOR } from "@/lib/servidor/http";
import { rutaSinEscalones, vistaClasificacion, vistaRegistro, vistaViajera, type VistaRuta } from "@/lib/servidor/vistas";

const limiteModelo = limitador(10, 60_000);
const limiteResto = limitador(60, 60_000);

async function ipDeLaPeticion(): Promise<Headers> {
  const h = await headers();
  const fuera = new Headers();
  for (const k of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const v = h.get(k);
    if (v) fuera.set(k, v);
  }
  return fuera;
}

async function limitar(lim: ReturnType<typeof limitador>): Promise<string | null> {
  const r = lim(new Request("http://accion.local/", { headers: await ipDeLaPeticion() }));
  return r ? "Demasiadas peticiones seguidas. Espera un minuto y vuelve a probar." : null;
}

/**
 * Sesión de demo de la pestaña. Nunca la de la API REST («api»): así una acción, que añade la clave del operador en el
 * servidor, solo puede registrar o cerrar averías de su propia sesión de demo, nunca las de la API.
 */
const Sesion = z.string().regex(/^[a-z0-9-]{8,64}$/).refine((s) => s !== SESION_API, "Sesión reservada.");
const Averias = z.array(AveriaDemo).max(10);

function mal(e: z.ZodError): { ok: false; error: string } {
  return { ok: false, error: `Datos no válidos: ${e.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`).join("; ")}` };
}

// ---------- Clasificar (paso 1 → 2, y la llamada de cierre del paso 4) ----------

const EntradaClasificar = z.object({ transcripcion: z.string().trim().min(5, "La transcripción está vacía.").max(LONGITUD_MAXIMA), averias: Averias, hora: Hora.optional() });

export async function accionClasificar(entrada: z.input<typeof EntradaClasificar>): Promise<Resultado<VistaClasificacion>> {
  const p = EntradaClasificar.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteModelo);
  if (bloqueo) return { ok: false, error: bloqueo };
  const abiertas = p.data.averias.filter((x) => !x.cerrada).map((x) => x.averia);
  try {
    return { ok: true, dato: await vistaClasificacion(p.data.transcripcion, abiertas, { hora: p.data.hora, historial: p.data.averias.map((x) => x.averia) }) };
  } catch (e) {
    return { ok: false, error: `No se pudo clasificar: ${(e as Error).message}` };
  }
}

// ---------- Registrar (paso 2) ----------

const EntradaRegistrar = z.object({
  sesion: Sesion,
  stop_id: z.string().min(1).max(10),
  elemento: z.string().min(1).max(30),
  personas_dentro: z.enum(["si", "no", "no_dicho"]),
  estado: z.string().max(200),
  anden: z.string().max(60).nullable(),
  hora: Hora,
  horaVista: Hora,
  averias: Averias,
  alta: Alta.nullable(),
});

/** Respuesta de la API: el cuerpo JSON y el estado HTTP. */
async function cuerpoDe(r: Response): Promise<{ status: number; json: Record<string, unknown> }> {
  return { status: r.status, json: (await r.json().catch(() => ({}))) as Record<string, unknown> };
}

function cabecerasOperador(ip: Headers): Headers {
  const h = new Headers(ip);
  h.set("content-type", "application/json");
  const clave = process.env[VARIABLE_CLAVE_OPERADOR];
  if (clave) h.set("authorization", `Bearer ${clave}`);
  return h;
}

export async function accionRegistrar(entrada: z.input<typeof EntradaRegistrar>): Promise<Resultado<VistaRegistro>> {
  const p = EntradaRegistrar.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteResto);
  if (bloqueo) return { ok: false, error: bloqueo };
  const d = p.data;
  const ip = await ipDeLaPeticion();
  const r = await cuerpoDe(await postAveria(new Request("http://interno.local/api/averias", {
    method: "POST",
    headers: cabecerasOperador(ip),
    body: JSON.stringify({ confirmado: true, stop_id: d.stop_id, elemento: d.elemento, personas_dentro: d.personas_dentro, estado: d.estado, ...(d.anden ? { anden: d.anden } : {}), hora: d.hora, sesion: d.sesion }),
  })));
  if (r.status !== 201) return { ok: false, error: String(r.json.error ?? `La API respondió ${r.status}.`) };
  const averia = Averia.safeParse(r.json.averia);
  if (!averia.success) return { ok: false, error: "La API devolvió una avería que no cumple el esquema." };
  return { ok: true, dato: vistaRegistro(averia.data, d.hora, d.horaVista, d.averias, d.alta, "api", null) };
}

// ---------- Cerrar (paso 4) ----------

const EntradaCerrar = z.object({ sesion: Sesion, demo: AveriaDemo, hora: Hora });

export async function accionCerrar(entrada: z.input<typeof EntradaCerrar>): Promise<Resultado<VistaCierre>> {
  const p = EntradaCerrar.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteResto);
  if (bloqueo) return { ok: false, error: bloqueo };
  const { demo, hora, sesion } = p.data;
  if (demo.previa) return { ok: false, error: "Esta avería es de partida del escenario: se cierra en su propio escenario." };
  const id = demo.averia.id;
  const r = await cuerpoDe(await postCerrar(
    new Request(`http://interno.local/api/averias/${encodeURIComponent(id)}/cerrar`, {
      method: "POST",
      headers: cabecerasOperador(await ipDeLaPeticion()),
      body: JSON.stringify({ confirmado: true, hora, sesion, copia: { averia: demo.averia, avisos: demo.avisos } }),
    }),
    { params: Promise.resolve({ id }) },
  ));
  if (r.status !== 200) return { ok: false, error: String(r.json.error ?? `La API respondió ${r.status}.`) };
  const avisados = Array.isArray(r.json.avisos) ? r.json.avisos.length : demo.avisos.length;
  return { ok: true, dato: { id, hora, avisados, mensaje: `Avería cerrada. Hemos avisado a ${avisados} ${avisados === 1 ? "persona" : "personas"}: vía libre.`, origen: "api", aviso: null } };
}

// ---------- Viajera (pantallas 5–7) ----------

const EntradaViajera = z.object({ alta: Alta, averias: Averias, reloj: Hora });

export async function accionViajera(entrada: z.input<typeof EntradaViajera>): Promise<Resultado<VistaViajera>> {
  const p = EntradaViajera.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteResto);
  if (bloqueo) return { ok: false, error: bloqueo };
  try {
    return { ok: true, dato: await vistaViajera(p.data.alta, p.data.averias, p.data.reloj) };
  } catch (e) {
    return { ok: false, error: `No se pudo calcular tu plan: ${(e as Error).message}` };
  }
}

// ---------- Rutas sin escalones a cualquier estación del piloto (Fase 2) ----------

const EntradaRuta = z.object({ origen: z.string().regex(/^\d{4,6}$/), destino: z.string().regex(/^\d{4,6}$/), reloj: Hora, averias: Averias });

export async function accionRuta(entrada: z.input<typeof EntradaRuta>): Promise<Resultado<VistaRuta>> {
  const p = EntradaRuta.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteResto);
  if (bloqueo) return { ok: false, error: bloqueo };
  try {
    return { ok: true, dato: rutaSinEscalones(p.data.origen, p.data.destino, p.data.reloj, p.data.averias) };
  } catch (e) {
    return { ok: false, error: `No se pudo calcular la ruta: ${(e as Error).message}` };
  }
}

// ---------- Reportar incidencia (Pulso · simulado) ----------

export async function accionReportar(entrada: z.input<typeof EntradaReporte>): Promise<Resultado<{ verificada: boolean; etiqueta: string }>> {
  const p = EntradaReporte.safeParse(entrada);
  if (!p.success) return mal(p.error);
  const bloqueo = await limitar(limiteResto);
  if (bloqueo) return { ok: false, error: bloqueo };
  return { ok: true, dato: estadoReporte(p.data.previos + 1, p.data.confirmadaIris) };
}
