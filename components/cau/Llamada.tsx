"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { escenarioDemo } from "@/lib/demo/escenarios";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Pulso } from "./Pulso";

const ALTURAS = [22, 40, 30, 52, 26, 46, 34, 56, 24, 42, 30, 48, 20, 38, 28, 44];
const RETRASOS = [0.1, 0.5, 0.2, 0.7, 0.3, 0.9, 0.4, 0.6, 0.15, 0.8, 0.35, 0.55, 0.25, 0.75, 0.45, 0.95];
const MAXIMO = 2000;

/** Paso 1 · la llamada entrante: transcripción de demo (sin micrófono) o la que pegue el operador. */
export function Llamada({ siguiente }: { siguiente: string }) {
  const { escenario, transcripcion, cambiarTranscripcion, clasificar, ocupado, error } = useDemo();
  const router = useRouter();
  const e = escenarioDemo(escenario);
  const propia = transcripcion.trim() !== e.llamada.texto.trim();
  const [pegar, setPegar] = useState(false);
  const [borrador, setBorrador] = useState(transcripcion);
  const palabras = transcripcion.split(/\s+/).filter(Boolean);
  const total = palabras.length;
  const [n, setN] = useState(0);
  const terminado = n >= total;

  useEffect(() => {
    setN(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(total);
      return;
    }
    const t = setInterval(() => setN((x) => (x >= total ? x : x + 1)), 230);
    return () => clearInterval(t);
  }, [total, transcripcion]);

  const enviar = async () => {
    if (await clasificar()) router.push(siguiente);
  };

  return (
    <main id="contenido" className="main w960">
      <div className="fila-tit">
        <h1 className="h1">Una llamada nueva</h1>
        <span className="tag">
          <Icono nombre="aviso" tam={18} />
          Llamada de demo · sin micrófono
        </span>
      </div>
      <p style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Los viajeros lo ven primero. El personal lo confirma.</p>
      <Pulso />
      <div className="muted fuerte">Segundo origen · Llamada al CAU · jefe de estación</div>
      <section className="card fade" aria-labelledby="ll-t" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 20px" }}>
          <div className="circ" style={{ width: 56, height: 56 }}>
            <Icono nombre="telefono" tam={28} />
          </div>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="muted fuerte">Llamada entrante · {e.llamada.hora}</div>
            <h2 id="ll-t" style={{ margin: 0, fontSize: 26, lineHeight: 1.25 }}>
              {propia ? "Llamada pegada por el operador" : `${e.llamada.quien} · ${e.llamada.estacion}`}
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
              Transcripción
            </h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {!terminado && !pegar && (
                <button className="btn btn-s btn-sm" type="button" onClick={() => setN(total)}>
                  Mostrar todo
                </button>
              )}
              <button className="btn btn-s btn-sm" type="button" aria-expanded={pegar} aria-controls="pegar" onClick={() => { setBorrador(transcripcion); setPegar(!pegar); }}>
                {pegar ? "Cancelar" : "Pegar otra llamada"}
              </button>
              {propia && !pegar && (
                <button className="btn btn-s btn-sm" type="button" onClick={() => cambiarTranscripcion(e.llamada.texto)}>
                  Volver a la del escenario
                </button>
              )}
            </div>
          </div>
          {pegar ? (
            <div id="pegar" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label htmlFor="pegar-t" className="fuerte">
                Transcripción de la llamada (máximo {MAXIMO} caracteres)
              </label>
              <textarea id="pegar-t" className="area" rows={5} maxLength={MAXIMO} value={borrador} onChange={(ev) => setBorrador(ev.target.value)} aria-describedby="pegar-n" />
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span id="pegar-n" className="muted">
                  {borrador.length} de {MAXIMO} caracteres. Se trata como dato: el modelo solo propone campos.
                </span>
                <button className="btn btn-p btn-sm" type="button" disabled={borrador.trim().length < 5} onClick={() => { cambiarTranscripcion(borrador.trim()); setPegar(false); }}>
                  Usar esta llamada
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* El lector de pantalla recibe la frase completa al terminar, no palabra a palabra. */}
              <p className="transc" aria-hidden="true">
                «{palabras.slice(0, n).join(" ")}
                {terminado ? "»" : <span className="caret" />}
              </p>
              <p className="sr" aria-live="polite">
                {terminado ? `Transcripción: ${transcripcion}` : ""}
              </p>
            </>
          )}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, borderTop: "1px solid var(--bd)", paddingTop: 24 }}>
          <p className="muted" style={{ margin: 0, maxWidth: 520 }}>
            Vía Libre lee la llamada y propone los campos de la avería. Tú los revisas antes de registrar nada.
          </p>
          <button className="btn btn-p" type="button" onClick={enviar} disabled={ocupado !== null || pegar} aria-describedby="cl-estado">
            {ocupado === "clasificar" ? "Clasificando…" : "Clasificar"}
            <Icono nombre="flecha" grosor={2.2} />
          </button>
        </div>
        <div id="cl-estado" aria-live="polite">
          {ocupado === "clasificar" && <p className="muted fuerte" style={{ margin: 0 }}>Clasificando la llamada con el modelo…</p>}
          {error && (
            <p className="fuerte" role="alert" style={{ margin: 0, display: "flex", gap: 8, alignItems: "flex-start" }}>
              <Icono nombre="alerta" tam={22} color="#D62D61" style={{ flex: "none" }} />
              {error}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
