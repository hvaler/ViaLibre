/**
 * Esquema de la solución (fuentes → procesamiento → usuario), el mismo del notebook M2 (sección 12), en SVG.
 * El lector de pantalla recibe la misma información como lista.
 */

interface Caja {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lineas: string[];
  clase?: string;
}

const W = 1100;
const FUENTES: Caja[] = [
  ["L", "Aviso del personal", "de estación"],
  ["X", "Excel / IRIS", "(simulado)"],
  ["I", "Inventario de", "ascensores"],
  ["G", "GTFS de Renfe", "horarios y trenes accesibles"],
  ["R", "GTFS-RT de Renfe", "avisos y retrasos"],
  ["C", "CRTM M5_Red", "andenes y accesibilidad"],
].map(([id, a, b], i) => ({ id: id!, x: 0, y: 48 + i * 66, w: 300, h: 56, lineas: [a!, b!] }));

const PROCESO: Caja[] = [
  { id: "IA", x: 400, y: 48, w: 300, h: 64, lineas: ["El sistema propone", "tipología, elemento, estación"], clase: "esq-marca" },
  { id: "RG", x: 400, y: 200, w: 300, h: 64, lineas: ["Reglas comprueban y priorizan", "inventario, duplicados, prioridad"], clase: "esq-marca" },
  { id: "OP", x: 400, y: 352, w: 300, h: 64, lineas: ["Operador confirma", "o pregunta"], clase: "esq-marca" },
];

const USUARIO: Caja[] = [
  { id: "AV", x: 820, y: 120, w: 280, h: 92, lineas: ["Aviso 15 min antes de salir", "¿Me afecta? ¿Qué hago?", "¿Llegaré?"], clase: "esq-marca" },
  { id: "CI", x: 820, y: 330, w: 280, h: 56, lineas: ["Cierre: «Vía libre»"], clase: "esq-ok" },
];

const centroY = (c: Caja) => c.y + c.h / 2;

function CajaSvg({ c }: { c: Caja }) {
  const primera = c.lineas.length === 1 ? centroY(c) + 6 : c.y + 24;
  return (
    <g>
      <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={12} className={`esq-caja ${c.clase ?? ""}`} />
      {c.lineas.map((l, i) => (
        <text key={l} x={c.x + 16} y={primera + i * 22} className={i === 0 ? "esq-t esq-t1" : "esq-t esq-t2"}>
          {l}
        </text>
      ))}
    </g>
  );
}

export function EsquemaSolucion() {
  const [ia, rg, op] = PROCESO as [Caja, Caja, Caja];
  const [av, ci] = USUARIO as [Caja, Caja];
  const flecha = { markerEnd: "url(#esq-punta)", className: "esq-flecha" };
  return (
    <figure style={{ margin: 0 }}>
      <div className="esq-marco" tabIndex={0} role="region" aria-label="Esquema de la solución (desplazable)">
        <svg viewBox={`0 0 ${W} 452`} className="esq" role="img" aria-labelledby="esq-tit esq-desc">
          <title id="esq-tit">Esquema de la solución</title>
          <desc id="esq-desc">
            Seis fuentes alimentan el procesamiento: el sistema propone, las reglas comprueban y priorizan, y el operador
            confirma. Al confirmar, la viajera recibe el aviso; al confirmarse la reparación, el cierre «Vía libre».
          </desc>
          <defs>
            <marker id="esq-punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="currentColor" />
            </marker>
          </defs>
          <text x={0} y={28} className="esq-col">Fuentes</text>
          <text x={400} y={28} className="esq-col">Procesamiento</text>
          <text x={820} y={28} className="esq-col">Usuario</text>

          {FUENTES.map((f, i) => {
            const destino = i === 0 ? ia : rg;
            return <path key={f.id} d={`M300 ${centroY(f)} C350 ${centroY(f)}, 350 ${centroY(destino)}, 396 ${centroY(destino)}`} {...flecha} />;
          })}
          <path d={`M550 ${ia.y + ia.h} V${rg.y - 4}`} {...flecha} />
          <path d={`M550 ${rg.y + rg.h} V${op.y - 4}`} {...flecha} />
          <path d={`M700 ${centroY(op) - 10} C760 ${centroY(op) - 10}, 760 ${centroY(av)}, 816 ${centroY(av)}`} {...flecha} />
          <path d={`M700 ${centroY(op) + 10} C760 ${centroY(op) + 10}, 760 ${centroY(ci)}, 816 ${centroY(ci)}`} {...flecha} />
          <text x={772} y={318} className="esq-t esq-t2">confirma</text>
          <text x={716} y={420} className="esq-t esq-t2">reparación</text>
          <text x={716} y={438} className="esq-t esq-t2">confirmada</text>

          {[...FUENTES, ...PROCESO, ...USUARIO].map((c) => (
            <CajaSvg key={c.id} c={c} />
          ))}
          <path d={`M${ci.x + ci.w - 40} ${centroY(ci)} l6 6 12 -14`} className="esq-check" />
        </svg>
      </div>
      <ol className="sr">
        <li>Fuentes: {FUENTES.map((f) => f.lineas.join(" ")).join("; ")}.</li>
        <li>El aviso del personal va al sistema, que propone tipología, elemento y estación.</li>
        <li>Las reglas comprueban y priorizan con el resto de fuentes: inventario, duplicados y prioridad.</li>
        <li>El operador confirma o pregunta.</li>
        <li>Si confirma: aviso 15 minutos antes de salir (¿Me afecta? ¿Qué hago? ¿Llegaré?).</li>
        <li>Con la reparación confirmada: cierre «Vía libre».</li>
      </ol>
      <figcaption className="muted" style={{ marginTop: 8 }}>
        Las flechas indican hacia dónde van los datos. Mismo esquema que el notebook M2 (sección 12).
      </figcaption>
    </figure>
  );
}
