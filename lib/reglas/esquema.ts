/**
 * Esquema de niveles de una estación (pantalla 6, «Dentro de la estación»), generado a partir del modelo de
 * `datos/estaciones.json`: sirve para cualquier estación del modelo. Es una escalera vertical calle → vestíbulo →
 * andenes, con cada ascensor o escalera como conector entre dos niveles, si funciona o no, el camino sin escalones
 * de la persona y la misma información como lista numerada. Supuesto: sin plano oficial.
 */
import type { EstacionModelo, Nivel } from "./estaciones";

export const SUPUESTO_ESQUEMA = "Esquema supuesto: sin plano oficial";

export interface NivelEsquema {
  id: string;
  tipo: Nivel["tipo"];
  nombre: string;
  /** Nombre corto para el dibujo y la lista («andén de las vías 7 y 8», «vestíbulo»). */
  corto: string;
  vias: number[] | null;
  /** Textos que se marcan en el nivel («Llegas aquí a las 8:37 (vía 7)»). */
  marcas: string[];
  enCamino: boolean;
}

export interface ConectorEsquema {
  id: string;
  tipo: "ascensor" | "escalera";
  /** Nivel de arriba y de abajo (por el orden calle → vestíbulo → andenes). */
  arriba: string;
  abajo: string;
  funciona: boolean;
  enCamino: boolean;
}

export interface EsquemaEstacion {
  stop_id: string;
  nombre: string;
  niveles: NivelEsquema[];
  conectores: ConectorEsquema[];
  /** Lo mismo que el dibujo, en orden, para el lector de pantalla y la lectura fácil. */
  lista: string[];
  /** Nota destacada («Cambias de sentido en el mismo andén»). */
  nota: string | null;
  supuesto: typeof SUPUESTO_ESQUEMA;
}

export interface PuntoDeAnden { anden: string; via: number | null }

export type Recorrido =
  /** Llegas a esta estación y sales a la calle. `habitual`: el andén al que llegarías sin la avería. */
  | { tipo: "llegada"; llega: PuntoDeAnden & { hora: string }; habitual?: PuntoDeAnden | null }
  /** Cambias de tren en esta estación. */
  | { tipo: "transbordo"; llega: PuntoDeAnden & { hora: string }; sale: PuntoDeAnden & { hora: string; linea: string } }
  /** Solo se muestra dónde llegarías (no hay camino sin escalones o no se baja aquí). */
  | { tipo: "habitual"; habitual: PuntoDeAnden };

const ORDEN: Record<Nivel["tipo"], number> = { calle: 0, vestibulo: 1, pasillo: 2, otro: 3, anden: 4 };

/** «Andén de las vías 7 y 8 · vía 7 sentido…» → «andén de las vías 7 y 8». */
export function nombreCortoNivel(n: Pick<Nivel, "tipo" | "nombre" | "vias">): string {
  if (n.tipo === "calle") return "calle";
  if (n.tipo === "vestibulo") return "vestíbulo";
  const base = n.nombre.split(" · ")[0]!.trim();
  if (n.tipo === "anden" && n.vias?.length && !/v[ií]as?\s+\d/i.test(base)) {
    return `${base.charAt(0).toLowerCase()}${base.slice(1)} (vía${n.vias.length > 1 ? "s" : ""} ${n.vias.join(" y ")})`;
  }
  return `${base.charAt(0).toLowerCase()}${base.slice(1)}`;
}

const viaTexto = (p: PuntoDeAnden) => (p.via !== null ? `vía ${p.via}` : "tu andén");
const conVia = (p: PuntoDeAnden) => (p.via !== null ? ` (vía ${p.via})` : "");

/** Conectores del modelo (ascensores, escaleras y pasos sin escalones), con su estado. */
function conectoresDe(e: EstacionModelo, averiados: Set<string>, orden: Map<string, number>) {
  const ordenar = (c: [string, string]): [string, string] => ((orden.get(c[0]) ?? 9) <= (orden.get(c[1]) ?? 9) ? c : [c[1], c[0]]);
  return [
    ...e.ascensores.map((a) => ({ id: a.id, tipo: "ascensor" as const, c: ordenar(a.conecta as [string, string]) })),
    ...(e.escaleras ?? []).map((a) => ({ id: a.id, tipo: "escalera" as const, c: ordenar(a.conecta as [string, string]) })),
  ].map(({ id, tipo, c }) => ({ id, tipo, arriba: c[0], abajo: c[1], funciona: !averiados.has(id), enCamino: false }));
}

/**
 * Camino sin escalones entre dos niveles con lo que funciona: ascensores y pasos sin escalones (nunca escaleras,
 * tampoco para quien evita escaleras: usa el ascensor). Devuelve los niveles y los conectores, en orden, o `null`.
 */
export function caminoEntre(e: EstacionModelo, desde: string, hasta: string[], averiados: Set<string>): { niveles: string[]; conectores: string[] } | null {
  const aristas = [
    ...e.ascensores.filter((a) => !averiados.has(a.id)).map((a) => ({ id: a.id, c: a.conecta })),
    ...(e.sin_escalones ?? []).map((a) => ({ id: "", c: a.conecta })),
  ];
  const previo = new Map<string, { de: string; por: string }>();
  const visto = new Set([desde]);
  const cola = [desde];
  let fin: string | null = hasta.includes(desde) ? desde : null;
  while (cola.length && !fin) {
    const n = cola.shift()!;
    for (const { id, c } of aristas) {
      const otro = c[0] === n ? c[1] : c[1] === n ? c[0] : null;
      if (!otro || visto.has(otro)) continue;
      visto.add(otro);
      previo.set(otro, { de: n, por: id });
      if (hasta.includes(otro)) { fin = otro; break; }
      cola.push(otro);
    }
  }
  if (!fin) return null;
  const niveles = [fin];
  const conectores: string[] = [];
  for (let n = fin; previo.has(n); n = previo.get(n)!.de) {
    niveles.unshift(previo.get(n)!.de);
    if (previo.get(n)!.por) conectores.unshift(previo.get(n)!.por);
  }
  return { niveles, conectores };
}

function salidas(e: EstacionModelo): string[] {
  const calles = e.niveles.filter((n) => n.tipo === "calle").map((n) => n.id);
  return calles.length ? calles : e.niveles.filter((n) => n.tipo === "vestibulo").map((n) => n.id);
}

/** Genera el esquema de la estación con las averías y el recorrido de la persona. */
export function esquemaDeEstacion(e: EstacionModelo, averiados: Set<string>, recorrido: Recorrido): EsquemaEstacion {
  const niveles = [...e.niveles]
    .map((n, i) => ({ n, i }))
    .sort((a, b) => ORDEN[a.n.tipo] - ORDEN[b.n.tipo] || a.i - b.i)
    .map(({ n }): NivelEsquema => ({ id: n.id, tipo: n.tipo, nombre: n.nombre, corto: nombreCortoNivel(n), vias: n.vias ?? null, marcas: [], enCamino: false }));
  const orden = new Map(niveles.map((n, i) => [n.id, i]));
  const conectores = conectoresDe(e, averiados, orden);
  const nivel = (id: string) => niveles.find((n) => n.id === id);
  const corto = (id: string) => nivel(id)?.corto ?? id;
  const nombreEst = e.nombre.replace(/^Madrid-/, "").replace(/ Cercanías$/, "");
  const lista: string[] = [];
  let nota: string | null = null;

  const marcarCamino = (c: { niveles: string[]; conectores: string[] }) => {
    for (const id of c.niveles) { const n = nivel(id); if (n) n.enCamino = true; }
    for (const id of c.conectores) { const k = conectores.find((x) => x.id === id); if (k) k.enCamino = true; }
  };
  /** «Sube en el ascensor ASCEN-04-C, que funciona, al vestíbulo.» para cada tramo del camino. */
  const pasosDelCamino = (c: { niveles: string[]; conectores: string[] }) => {
    let k = 0;
    for (let i = 1; i < c.niveles.length; i++) {
      const de = c.niveles[i - 1]!;
      const a = c.niveles[i]!;
      const sube = (orden.get(a) ?? 0) < (orden.get(de) ?? 0);
      const con = conectores.find((x) => x.id === c.conectores[k] && [x.arriba, x.abajo].includes(de) && [x.arriba, x.abajo].includes(a));
      if (con) { k++; lista.push(`${sube ? "Sube" : "Baja"} en el ascensor ${con.id}, que funciona, ${a === "calle" || nivel(a)?.tipo === "calle" ? "a la calle" : `al ${corto(a)}`}.`); }
      else lista.push(`Pasa sin escalones ${nivel(a)?.tipo === "calle" ? "a la calle" : `al ${corto(a)}`}.`);
    }
  };

  if (recorrido.tipo === "llegada") {
    const { llega, habitual } = recorrido;
    const anden = nivel(llega.anden);
    anden?.marcas.push(`Llegas aquí a las ${llega.hora}${conVia(llega)}`);
    const otroHabitual = habitual && habitual.anden !== llega.anden ? habitual : null;
    if (otroHabitual) nivel(otroHabitual.anden)?.marcas.push(`Aquí llegarías${conVia(otroHabitual)}`);
    lista.push(`Llegas a ${nombreEst} a las ${llega.hora} por la ${viaTexto(llega)} (${corto(llega.anden)}).`);
    const c = caminoEntre(e, llega.anden, salidas(e), averiados);
    if (c) { marcarCamino(c); pasosDelCamino(c); }
    else lista.push("Desde este andén no hay ahora camino sin escalones: pide asistencia.");
    if (otroHabitual) {
      const rotos = conectores.filter((k) => !k.funciona && (k.abajo === otroHabitual.anden || k.arriba === otroHabitual.anden));
      if (rotos.length) lista.push(`${rotos.map((k) => `El ${k.tipo} ${k.id}`).join(" y ")}, del ${corto(otroHabitual.anden)}, está averiado: por eso no llegas por la ${viaTexto(otroHabitual)}.`);
    }
  } else if (recorrido.tipo === "transbordo") {
    const { llega, sale } = recorrido;
    lista.push(`Llegas a ${nombreEst} a las ${llega.hora} por la ${viaTexto(llega)} (${corto(llega.anden)}).`);
    if (llega.anden === sale.anden) {
      nota = "Cambias de sentido en el mismo andén";
      nivel(llega.anden)?.marcas.push(`Llegas a las ${llega.hora}${conVia(llega)}`, `Sales a las ${sale.hora}${conVia(sale)}`);
      const n = nivel(llega.anden);
      if (n) n.enCamino = true;
      lista.push(`Cambias de sentido en el mismo andén: pasa a la ${viaTexto(sale)}. No necesitas ascensor.`);
    } else {
      nivel(llega.anden)?.marcas.push(`Llegas a las ${llega.hora}${conVia(llega)}`);
      nivel(sale.anden)?.marcas.push(`Sales a las ${sale.hora}${conVia(sale)}`);
      const c = caminoEntre(e, llega.anden, [sale.anden], averiados);
      if (c) { marcarCamino(c); pasosDelCamino(c); }
      else lista.push(`No hay ahora camino sin escalones hasta el ${corto(sale.anden)}: pide asistencia.`);
    }
    lista.push(`Sales a las ${sale.hora} en la ${sale.linea} por la ${viaTexto(sale)}.`);
  } else {
    const { habitual } = recorrido;
    nivel(habitual.anden)?.marcas.push(`Aquí llegarías${conVia(habitual)}`);
    lista.push(`Tu tren de siempre llega a la ${viaTexto(habitual)} (${corto(habitual.anden)}).`);
    const c = caminoEntre(e, habitual.anden, salidas(e), averiados);
    if (c) { marcarCamino(c); pasosDelCamino(c); }
    else {
      const rotos = conectores.filter((k) => !k.funciona && (k.abajo === habitual.anden || k.arriba === habitual.anden));
      lista.push(rotos.length ? `${rotos.map((k) => `El ${k.tipo} ${k.id}`).join(" y ")} está averiado: ese andén no tiene ahora camino sin escalones.` : "Ese andén no tiene ahora camino sin escalones.");
    }
  }

  const estado = (k: ConectorEsquema) => `${k.id} ${k.funciona ? "funciona" : "averiado"}`;
  const asc = conectores.filter((k) => k.tipo === "ascensor");
  const esc = conectores.filter((k) => k.tipo === "escalera");
  lista.push(`Ascensores de ${nombreEst}: ${asc.map(estado).join("; ")}.${esc.length ? ` Escaleras mecánicas: ${esc.map(estado).join("; ")}.` : ""}`);
  return { stop_id: e.stop_id, nombre: nombreEst, niveles, conectores, lista, nota, supuesto: SUPUESTO_ESQUEMA };
}
