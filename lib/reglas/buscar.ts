/**
 * `buscarEstacion` y `buscarElemento`: del texto de la llamada a un `stop_id` y a un código del inventario.
 * Regla: se compara el nombre normalizado (sin tildes, minúsculas) palabra a palabra; si hay más de un candidato, es
 * una duda y se devuelven las opciones para que decida el operador.
 */
import type { ElementoInventario } from "./estaciones";
import { normalizar } from "./texto";

const VACIAS = new Set(["de", "del", "la", "el", "los", "las", "estacion", "cercanias", "madrid", "en", "y", "llamo", "desde"]);

function palabras(texto: string): string[] {
  return normalizar(texto).split(" ").filter((p) => p && !VACIAS.has(p));
}

export interface ResultadoBusqueda<T> {
  estado: "ok" | "duda" | "error";
  valor?: T;
  opciones: T[];
  mensaje: string;
}

export interface ParadaBuscable { stop_id: string; nombre: string }

/** Busca la estación en las paradas del horario. «Atocha Cercanías» → 18000 «Madrid-Atocha Cercanías». */
export function buscarEstacion(texto: string, paradas: Record<string, { nombre: string }>): ResultadoBusqueda<ParadaBuscable> {
  const q = palabras(texto);
  if (q.length === 0) return { estado: "duda", opciones: [], mensaje: "La llamada no dice la estación." };
  const candidatas: (ParadaBuscable & { sobra: number })[] = [];
  for (const [stop_id, p] of Object.entries(paradas)) {
    const s = palabras(p.nombre);
    if (q.every((w) => s.includes(w))) candidatas.push({ stop_id, nombre: p.nombre, sobra: s.length - q.length });
  }
  candidatas.sort((a, b) => a.sobra - b.sobra || a.nombre.localeCompare(b.nombre));
  const opciones = candidatas.map(({ stop_id, nombre }) => ({ stop_id, nombre }));
  if (candidatas.length === 0) return { estado: "error", opciones, mensaje: `«${texto}» no es una estación de Cercanías Madrid en el horario.` };
  const exactas = candidatas.filter((c) => c.sobra === 0);
  if (candidatas.length === 1 || exactas.length === 1) {
    const v = (exactas[0] ?? candidatas[0])!;
    return { estado: "ok", valor: { stop_id: v.stop_id, nombre: v.nombre }, opciones, mensaje: `${v.nombre} (${v.stop_id}), en el horario.` };
  }
  return { estado: "duda", opciones, mensaje: `«${texto}» puede ser ${opciones.map((o) => o.nombre).join(" o ")}.` };
}

const TIPOS: { prefijo: string; patron: RegExp; tipo: ElementoInventario["tipo"] }[] = [
  { prefijo: "ASCEN", patron: /\b(ascensor|ascensores|elevador)\b/, tipo: "Ascensor" },
  { prefijo: "ESCM", patron: /\b(escalera|escaleras|mecanica|mecanicas)\b/, tipo: "Escaleras mecánicas" },
];

/** Número de un código: `ASCEN-03-C` → 3. */
function numeroDeCodigo(codigo: string): number | null {
  const m = /-(\d+)/.exec(codigo);
  return m ? Number(m[1]) : null;
}

const NUMEROS: Record<string, number> = { uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15 };

/**
 * Busca el elemento entre los de la estación. «el ascensor 3» en Atocha → `ASCEN-03-C`; «el 3» también, si solo hay
 * un elemento con ese número. Acepta el código escrito («ASCEN-03-C»).
 */
export function buscarElemento(elementos: ElementoInventario[], texto: string): ResultadoBusqueda<ElementoInventario> {
  const n = normalizar(texto);
  if (!n || n === "no dicho") return { estado: "duda", opciones: elementos, mensaje: "La llamada no dice qué ascensor o escalera." };
  const codigo = /\b(ascen|escm)\s*(\d+)(\s*c\b)?/i.exec(n);
  let tipo = TIPOS.find((t) => t.patron.test(n));
  let numero: number | null = null;
  if (codigo) {
    tipo = TIPOS.find((t) => t.prefijo === codigo[1]!.toUpperCase());
    numero = Number(codigo[2]);
  } else {
    const m = /\b(\d+)\b/.exec(n) ?? new RegExp(`\\b(${Object.keys(NUMEROS).join("|")})\\b`).exec(n);
    if (m) numero = /^\d+$/.test(m[1]!) ? Number(m[1]) : NUMEROS[m[1]!]!;
  }
  const candidatos = elementos.filter((e) => (!tipo || e.codigo.startsWith(tipo.prefijo)) && (numero === null || numeroDeCodigo(e.codigo) === numero));
  if (numero === null) return { estado: "duda", opciones: candidatos, mensaje: `«${texto}» no dice el número.` };
  if (candidatos.length === 1) {
    const v = candidatos[0]!;
    return { estado: "ok", valor: v, opciones: candidatos, mensaje: `${v.codigo} está en el inventario de ${v.estacion}.` };
  }
  if (candidatos.length === 0) {
    const nombre = tipo ? `${tipo.tipo.toLowerCase()} ${numero}` : `elemento ${numero}`;
    return { estado: "error", opciones: [], mensaje: `No hay ${nombre} en el inventario de esta estación.` };
  }
  return { estado: "duda", opciones: candidatos, mensaje: `«${texto}» puede ser ${candidatos.map((c) => c.codigo).join(" o ")}.` };
}
