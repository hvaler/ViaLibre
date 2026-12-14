import type { ConectorEsquema, EsquemaEstacion, NivelEsquema } from "@/lib/reglas/esquema";
import { Icono } from "../Icono";

/**
 * Esquema de niveles de una estación (pantalla 6): escalera vertical calle → vestíbulo → andenes con cada ascensor
 * o escalera como conector. Generado del modelo de estaciones (sin planos ni imágenes de terceros).
 * Averiado: carmesí con ✗ y «averiado»; funciona: ✓ y «funciona»; tu camino: borde verde y el texto «tu camino».
 * Debajo, la misma información como lista numerada.
 */
const W = 360;
const PAD = 10;
const SANGRIA = 52;
const TRONCO = 28;
const FILA_CON = 34;
const ALTO_NIVEL = 42;
const LINEA_MARCA = 22;
const CARMESI = "#D62D61";
const VERDE = "#44846B";

const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

interface Pieza { nivel: NivelEsquema; y: number; alto: number; x: number; conectores: { c: ConectorEsquema; y: number; x: number }[]; rama: string | null }

function maquetar(e: EsquemaEstacion): { piezas: Pieza[]; alto: number } {
  const piezas: Pieza[] = [];
  let y = PAD;
  e.niveles.forEach((n, i) => {
    const entran = i === 0 ? [] : e.conectores.filter((c) => c.abajo === n.id);
    const previo = e.niveles[i - 1]?.id;
    const rama = entran.find((c) => c.arriba !== previo)?.arriba ?? null;
    const x = rama ? SANGRIA : PAD;
    const conectores = entran.map((c) => {
      const fila = { c, y: y + 4, x: rama ? SANGRIA : PAD + 18 };
      y += c.enCamino ? FILA_CON + LINEA_MARCA - 4 : FILA_CON;
      return fila;
    });
    if (i > 0 && !entran.length) y += 12;
    const alto = ALTO_NIVEL + n.marcas.length * LINEA_MARCA;
    piezas.push({ nivel: n, y, alto, x, conectores, rama });
    y += alto + 8;
  });
  return { piezas, alto: y + PAD };
}

function Conector({ c, x, y }: { c: ConectorEsquema; x: number; y: number }) {
  const roto = !c.funciona;
  return (
    <g>
      <rect x={x} y={y} width={26} height={26} rx={5} style={{ fill: roto ? CARMESI : "var(--sf)", stroke: roto ? CARMESI : c.enCamino ? VERDE : "var(--tx)", strokeWidth: c.enCamino ? 4 : 2 }} />
      {roto ? (
        <path d={`M${x + 8} ${y + 8}l10 10M${x + 18} ${y + 8}l-10 10`} style={{ stroke: "#FFFFFF", strokeWidth: 3, strokeLinecap: "round" }} />
      ) : (
        <path d={`M${x + 7} ${y + 13.5}l4.5 4.5 8-9`} style={{ stroke: "var(--tx)", strokeWidth: 3, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" }} />
      )}
      <text x={x + 34} y={y + 18} style={{ fill: "var(--tx)", fontSize: 15, fontWeight: 700 }}>
        {c.tipo === "ascensor" ? "Ascensor" : "Escalera"} {c.id} · {roto ? "averiado" : "funciona"}
      </text>
      {c.enCamino && (
        <text x={x + 34} y={y + 18 + LINEA_MARCA - 2} style={{ fill: "var(--tx)", fontSize: 14 }}>
          tu camino
        </text>
      )}
    </g>
  );
}

export function EsquemaNiveles({ e }: { e: EsquemaEstacion }) {
  const { piezas, alto } = maquetar(e);
  const id = `esq-${e.stop_id}`;
  const y = (nivel: string) => piezas.find((p) => p.nivel.id === nivel);
  return (
    <section className="card fade" aria-labelledby={`${id}-h`} style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <h2 id={`${id}-h`} style={{ margin: 0, fontSize: 22 }}>
          {e.nombre}
        </h2>
        <span className="sup">{e.supuesto}</span>
      </div>
      {e.nota && (
        <p className="fuerte" style={{ margin: 0, display: "flex", gap: 8, alignItems: "flex-start" }}>
          <Icono nombre="anden" tam={22} style={{ flex: "none" }} />
          {e.nota}
        </p>
      )}
      <svg viewBox={`0 0 ${W} ${alto}`} width="100%" role="img" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`} style={{ display: "block", maxWidth: 520 }}>
        <title id={`${id}-t`}>Esquema de niveles de {e.nombre}</title>
        <desc id={`${id}-d`}>{e.lista.join(" ")}</desc>
        {/* Líneas: del nivel de arriba a cada conector y del conector al nivel de abajo */}
        {piezas.map((p) =>
          p.conectores.map(({ c, x, y: cy }) => {
            const arriba = y(c.arriba);
            if (!arriba) return null;
            const color = c.enCamino ? VERDE : "var(--tx2)";
            const ancho = c.enCamino ? 4 : 2;
            if (p.rama) {
              return (
                <g key={`l-${c.id}`}>
                  <line x1={TRONCO} y1={arriba.y + arriba.alto} x2={TRONCO} y2={cy + 13} style={{ stroke: "var(--tx2)", strokeWidth: 2 }} />
                  <line x1={TRONCO} y1={cy + 13} x2={x} y2={cy + 13} style={{ stroke: color, strokeWidth: ancho }} />
                  <line x1={x + 13} y1={cy + 26} x2={x + 13} y2={p.y} style={{ stroke: color, strokeWidth: ancho }} />
                </g>
              );
            }
            return <line key={`l-${c.id}`} x1={x + 13} y1={arriba.y + arriba.alto} x2={x + 13} y2={p.y} style={{ stroke: color, strokeWidth: ancho }} />;
          }),
        )}
        {piezas.map((p) => (
          <g key={p.nivel.id}>
            <rect x={p.x} y={p.y} width={W - PAD - p.x} height={p.alto} rx={8} style={{ fill: "var(--sf)", stroke: p.nivel.enCamino ? VERDE : "var(--tx2)", strokeWidth: p.nivel.enCamino ? 4 : 1.5 }} />
            <text x={p.x + 12} y={p.y + 27} style={{ fill: "var(--tx)", fontSize: 16, fontWeight: 700 }}>
              {mayus(p.nivel.corto)}
              {p.nivel.enCamino && !p.nivel.marcas.length ? <tspan style={{ fontWeight: 400 }}> · tu camino</tspan> : null}
            </text>
            {p.nivel.marcas.map((m, i) => (
              <text key={m} x={p.x + 12} y={p.y + 27 + (i + 1) * LINEA_MARCA} style={{ fill: "var(--tx)", fontSize: 15, fontWeight: 700 }}>
                ▸ {m}
              </text>
            ))}
          </g>
        ))}
        {piezas.map((p) => p.conectores.map(({ c, x, y: cy }) => <Conector key={c.id} c={c} x={x} y={cy} />))}
      </svg>
      <ol style={{ margin: 0, paddingLeft: 24, display: "flex", flexDirection: "column", gap: 6, fontSize: 18 }}>
        {e.lista.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ol>
    </section>
  );
}
