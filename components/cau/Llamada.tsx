"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Llamada as TLlamada } from "@/lib/tipos";
import { Icono } from "../Icono";
import { plano } from "../Rico";

const ALTURAS = [22, 40, 30, 52, 26, 46, 34, 56, 24, 42, 30, 48, 20, 38, 28, 44];
const RETRASOS = [0.1, 0.5, 0.2, 0.7, 0.3, 0.9, 0.4, 0.6, 0.15, 0.8, 0.35, 0.55, 0.25, 0.75, 0.45, 0.95];

/** Paso 1 · la llamada entrante, transcrita palabra a palabra. */
export function Llamada({ llamada, siguiente }: { llamada: TLlamada; siguiente: string }) {
  const palabras = useRef(plano(llamada.transcripcion).split(" "));
  const total = palabras.current.length;
  const [n, setN] = useState(0);
  const terminado = n >= total;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(total);
      return;
    }
    const t = setInterval(() => setN((x) => (x >= total ? x : x + 1)), 230);
    return () => clearInterval(t);
  }, [total]);

  return (
    <main id="contenido" className="main w960">
      <div className="fila-tit">
        <h1 className="h1">Una llamada nueva</h1>
        <span className="tag">
          <Icono nombre="aviso" tam={18} />
          CAU · simulado
        </span>
      </div>
      <section className="card fade" aria-labelledby="ll-t" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 20px" }}>
          <div className="circ" style={{ width: 56, height: 56 }}>
            <Icono nombre="telefono" tam={28} />
          </div>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="muted fuerte">Llamada entrante · {llamada.hora}</div>
            <h2 id="ll-t" style={{ margin: 0, fontSize: 26, lineHeight: 1.25 }}>
              {llamada.quien} · {llamada.estacion}
            </h2>
          </div>
          <div className={terminado ? "wave idle" : "wave"} aria-hidden="true">
            {ALTURAS.map((h, i) => (
              <span key={i} style={{ height: h, animationDelay: `-${RETRASOS[i]}s` }} />
            ))}
          </div>
        </div>
        <div style={{ borderTop: "1px solid var(--bd)", paddingTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 18 }} className="muted">
              Transcripción en directo
            </h3>
            {!terminado && (
              <button className="btn btn-s btn-sm" type="button" onClick={() => setN(total)}>
                Mostrar todo
              </button>
            )}
          </div>
          {/* El lector de pantalla recibe la frase completa al terminar, no palabra a palabra. */}
          <p className="transc" aria-hidden="true">
            «{palabras.current.slice(0, n).join(" ")}
            {terminado ? "»" : <span className="caret" />}
          </p>
          <p className="sr" aria-live="polite">
            {terminado ? `Transcripción: ${palabras.current.join(" ")}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, borderTop: "1px solid var(--bd)", paddingTop: 24 }}>
          <p className="muted" style={{ margin: 0, maxWidth: 520 }}>
            Vía Libre escucha la llamada y propone los campos de la avería. Tú los revisas antes de registrar nada.
          </p>
          <Link className="btn btn-p" href={siguiente}>
            Clasificar
            <Icono nombre="flecha" grosor={2.2} />
          </Link>
        </div>
      </section>
    </main>
  );
}
