/**
 * «Tu viaje» (Fase 2): veredicto del recorrido completo y ruta sin escalones dentro de cada estación.
 *
 * Regla obligatoria: solo se dice «Todo el recorrido es sin escalones» si TODAS las estaciones, TODOS los ascensores
 * del camino y TODOS los trenes constan como accesibles. Un tren no accesible en el GTFS (`wheelchair_accessible = 2`,
 * p. ej. la C-5) o un ascensor averiado del camino ponen «Recorrido no accesible»; un dato que falta o un ascensor sin
 * confirmar ponen «Sin confirmar». Nunca se redondea hacia «sin escalones».
 */
import type { EstacionModelo, Nivel } from "./estaciones";

export type EstadoRecorrido = "sin-escalones" | "no-accesible" | "sin-confirmar";
export type EstadoAscensor = "servicio" | "averiado" | "sin-confirmar";

export interface Comprobacion {
  /** `true` accesible (GTFS `wheelchair_boarding = 1`), `false` no accesible, `null` sin dato. */
  estaciones: { nombre: string; accesible: boolean | null }[];
  /** Ascensores del camino que se va a usar (no los averiados que se evitan). */
  ascensores: { id: string; estado: EstadoAscensor }[];
  /** `true` si el GTFS dice `wheelchair_accessible = 1`. */
  trenes: { nombre: string; accesible: boolean | null }[];
}

export const TITULOS: Record<EstadoRecorrido, string> = {
  "sin-escalones": "Todo el recorrido es sin escalones",
  "no-accesible": "Recorrido no accesible",
  "sin-confirmar": "Sin confirmar",
};

export function veredictoRecorrido(c: Comprobacion): { estado: EstadoRecorrido; titulo: string; motivos: string[] } {
  const no: string[] = [];
  const dudas: string[] = [];
  for (const e of c.estaciones) {
    if (e.accesible === false) no.push(`${e.nombre}: la estación no consta como accesible.`);
    else if (e.accesible === null) dudas.push(`${e.nombre}: no hay dato de accesibilidad de la estación.`);
  }
  for (const a of c.ascensores) {
    if (a.estado === "averiado") no.push(`${a.id}: ascensor averiado en el camino.`);
    else if (a.estado === "sin-confirmar") dudas.push(`${a.id}: ascensor sin confirmar.`);
  }
  for (const t of c.trenes) {
    if (t.accesible === false) no.push(`${t.nombre}: según el horario oficial, este tren no es accesible.`);
    else if (t.accesible === null) dudas.push(`${t.nombre}: el horario oficial no dice si es accesible.`);
  }
  if (c.trenes.length === 0) dudas.push("No hay tren en el recorrido.");
  if (c.estaciones.length === 0) dudas.push("No hay estaciones en el recorrido.");
  const estado: EstadoRecorrido = no.length ? "no-accesible" : dudas.length ? "sin-confirmar" : "sin-escalones";
  return { estado, titulo: TITULOS[estado], motivos: [...no, ...dudas] };
}

// ---------- Ruta dentro de la estación ----------

/** Punto A o B: un nivel del modelo y, en un andén, la vía. */
export interface Punto { nivel: string; via?: number | null }

export interface PasoInterior {
  tipo: "inicio" | "ascensor" | "andar" | "fin";
  texto: string;
  /** Nivel donde acaba el paso. */
  nivel: string;
  ascensor?: string;
}

export interface RutaInterior { pasos: PasoInterior[]; niveles: string[]; ascensores: string[] }

const MENOS = "−";
export function textoNivel(n: Pick<Nivel, "nivel">): string {
  return n.nivel === undefined ? "" : `nivel ${n.nivel < 0 ? MENOS + Math.abs(n.nivel) : n.nivel}`;
}

function nombreNivel(n: Nivel, via?: number | null): string {
  const base = n.tipo === "calle" ? "la calle" : n.tipo === "vestibulo" ? "el vestíbulo" : n.tipo === "anden" ? (via ? `la vía ${via}` : "el andén") : n.nombre;
  const t = textoNivel(n);
  return t ? `${base} (${t})` : base;
}

/**
 * Camino sin escalones de A a B dentro de una estación: solo ascensores que no están averiados y tramos
 * `sin_escalones`. Las escaleras nunca cuentan. Devuelve `null` si no hay camino.
 */
export function rutaInterior(estacion: EstacionModelo, a: Punto, b: Punto, averiados: ReadonlySet<string>): RutaInterior | null {
  const nivel = (id: string) => estacion.niveles.find((n) => n.id === id);
  const na = nivel(a.nivel);
  const nb = nivel(b.nivel);
  if (!na || !nb) return null;
  const aristas = [
    ...estacion.ascensores.filter((x) => !averiados.has(x.id)).map((x) => ({ id: x.id, c: x.conecta, ascensor: true })),
    ...(estacion.sin_escalones ?? []).map((x) => ({ id: x.id, c: x.conecta, ascensor: false })),
  ];
  const previo = new Map<string, { de: string; por: (typeof aristas)[number] }>();
  const visto = new Set([na.id]);
  const cola = [na.id];
  while (cola.length) {
    const n = cola.shift()!;
    if (n === nb.id) break;
    for (const ar of aristas) {
      const otro = ar.c[0] === n ? ar.c[1] : ar.c[1] === n ? ar.c[0] : null;
      if (otro && !visto.has(otro)) { visto.add(otro); previo.set(otro, { de: n, por: ar }); cola.push(otro); }
    }
  }
  if (!visto.has(nb.id)) return null;
  const tramos: { de: string; a: string; por: (typeof aristas)[number] }[] = [];
  for (let n = nb.id; previo.has(n); n = previo.get(n)!.de) tramos.unshift({ de: previo.get(n)!.de, a: n, por: previo.get(n)!.por });

  const pasos: PasoInterior[] = [{ tipo: "inicio", nivel: na.id, texto: `A · Origen: ${nombreNivel(na, a.via)}.` }];
  for (const t of tramos) {
    const destino = nivel(t.a)!;
    const sube = (destino.nivel ?? 0) > (nivel(t.de)!.nivel ?? 0);
    pasos.push(t.por.ascensor
      ? { tipo: "ascensor", nivel: t.a, ascensor: t.por.id, texto: `${sube ? "Sube" : "Baja"} en el ascensor ${t.por.id} hasta ${nombreNivel(destino)}.` }
      : { tipo: "andar", nivel: t.a, texto: `Sigue sin escalones hasta ${nombreNivel(destino)}.` });
  }
  if (na.id === nb.id && a.via && b.via && a.via !== b.via) {
    pasos.push({ tipo: "andar", nivel: nb.id, texto: `Cruza el andén de la vía ${a.via} a la vía ${b.via}: mismo nivel, sin escalones.` });
  }
  pasos.push({ tipo: "fin", nivel: nb.id, texto: `B · Destino: ${nombreNivel(nb, b.via)}.` });
  return { pasos, niveles: [na.id, ...tramos.map((t) => t.a)], ascensores: tramos.filter((t) => t.por.ascensor).map((t) => t.por.id) };
}

export type RolEstacion = "Inicio" | "Transbordo" | "Final";

/** Estado de una estación en «Paso por estaciones». */
export function estadoEstacion(p: { accesible: boolean | null; averiadas: string[]; ruta: RutaInterior | null; conPlano: boolean; irisConsultado: boolean }): { estado: string; tono: "ok" | "aviso" | "mal" } {
  if (p.accesible === false) return { estado: "Estación no accesible", tono: "mal" };
  if (p.conPlano && !p.ruta) return { estado: p.averiadas.length ? "Ascensor averiado: sin ruta sin escalones" : "Sin ruta sin escalones", tono: "mal" };
  if (p.averiadas.length) return { estado: "Ascensor averiado: ruta alternativa", tono: "aviso" };
  if (p.accesible === null || (p.conPlano && (p.ruta?.ascensores.length ?? 0) > 0 && !p.irisConsultado)) return { estado: "Sin confirmar", tono: "aviso" };
  return { estado: "Sin incidencias", tono: "ok" };
}
