"use client";

import Link from "next/link";
import { useState } from "react";
import { escenarioDemo } from "@/lib/demo/escenarios";
import type { Escenario } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { EtiquetaOrigen } from "./VistaCau";

const corta = (estacion: string) => estacion.replace(/^Madrid-/, "").replace(/ Cercanías$/, "");

/** Paso 4 · averías abiertas, la llamada de cierre (clasificada por el modelo) y «Confirmar cierre». */
export function Cierre({ historiales, siguiente }: { historiales: Record<string, Escenario["historial"]>; siguiente: string }) {
  const { escenario, averias, cierreClasificacion: cc, cierre, cerrada, clasificarCierre, cerrar, ocupado, error, aviso, registro } = useDemo();
  const e = escenarioDemo(escenario);
  const objetivo = averias.find((a) => a.averia.id === cc?.cierre?.averia_id) ?? null;
  const elemento = objetivo?.averia.elemento ?? registro?.demo.averia.elemento ?? "ASCEN-03-C";
  const h = historiales[elemento] ?? historiales["ASCEN-03-C"]!;
  // Si el modelo duda («¿se refiere a…?»), la persona lo confirma antes de cerrar. Con error, no se cierra.
  const [confirmada, setConfirmada] = useState<string | null>(null);
  const duda = cc?.cierre?.estado === "duda" && objetivo !== null && confirmada !== objetivo.averia.id;
  const listo = objetivo !== null && (cc?.cierre?.estado === "ok" || (cc?.cierre?.estado === "duda" && confirmada === objetivo.averia.id));

  return (
    <main id="contenido" className="main w1160">
      <h1 className="h1">Averías abiertas · {e.cierre.hora}</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
        <section className="card" aria-labelledby="ci-t" style={{ flex: "2 1 560px", padding: 28, display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="circ" style={{ width: 48, height: 48 }}>
              <Icono nombre="telefono" tam={24} />
            </div>
            <div>
              <div className="muted fuerte">
                {e.cierre.hora} · {e.cierre.quien}
              </div>
              <h2 id="ci-t" style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>
                «{e.cierre.texto}»
              </h2>
            </div>
          </div>
          <div aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {!cc ? (
              <div className="propuesta">
                <div>
                  <div className="muted fuerte">Llamada de cierre</div>
                  <div className="muted">El modelo propone qué avería se cierra. Tú confirmas.</div>
                </div>
                <button className="btn btn-p" type="button" onClick={() => void clasificarCierre()} disabled={ocupado !== null}>
                  {ocupado === "cierre" ? "Clasificando…" : "Clasificar la llamada"}
                </button>
              </div>
            ) : !cerrada ? (
              <>
                <EtiquetaOrigen origen={cc.origen} modelo={cc.modelo} aviso={aviso ?? cc.aviso} />
                <div className="propuesta">
                  <div>
                    <div className="muted fuerte">Propuesta</div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>{cc.cierre?.propuesta ?? "No es una llamada de cierre"}</div>
                    <div className="muted">{listo && cc.cierre ? cc.cierre.detalle : cc.cierre?.mensaje ?? "Revisa la llamada."}</div>
                  </div>
                  {duda && objetivo && (
                    <button className="btn" type="button" onClick={() => setConfirmada(objetivo.averia.id)} disabled={ocupado !== null}>
                      Sí, es {objetivo.averia.elemento}
                    </button>
                  )}
                  <button className="btn btn-p" type="button" onClick={() => void cerrar()} disabled={!listo || ocupado !== null}>
                    {ocupado === "cerrar" ? "Cerrando…" : "Confirmar cierre"}
                  </button>
                </div>
              </>
            ) : (
              <div className="cerrada fade">
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <Icono nombre="hecho" tam={30} grosor={2.4} color="#44846B" style={{ flex: "none" }} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <p style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{cierre?.mensaje}</p>
                    {cierre && <EtiquetaOrigen origen={cierre.origen} aviso={cierre.aviso} />}
                  </div>
                </div>
                <Link className="btn btn-p" href={siguiente}>
                  Ver lo que recibe la viajera
                  <Icono nombre="flecha" grosor={2.2} />
                </Link>
              </div>
            )}
            {error && (
              <p className="fuerte" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}
          </div>
        </section>
        <aside className="card" aria-labelledby="nv-t" style={{ flex: "1 1 300px", padding: 28, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="muted fuerte">{h.etiqueta}</div>
          <div id="nv-t" style={{ fontSize: 64, lineHeight: 1, fontWeight: 700, letterSpacing: "-.02em" }}>
            {h.valor}
          </div>
          <p style={{ margin: 0, fontSize: 18 }}>{h.texto}</p>
          <p className="muted" style={{ margin: 0 }}>
            {h.fuente}
          </p>
        </aside>
      </div>

      <section className="card" aria-labelledby="ab-t">
        <h2 id="ab-t" style={{ margin: 0, padding: "24px 24px 8px", fontSize: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          Averías en IRIS · simulado
          <span className="tag">
            <Icono nombre="persona" tam={18} />
            Usuarios ficticios
          </span>
        </h2>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {averias.map((a) => {
            const n = a.avisos.length;
            return (
              <li className="frow" key={a.averia.id}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>
                    {corta(a.averia.estacion)} · {a.averia.elemento}
                  </div>
                  <div className="muted">
                    {a.averia.prioridad.valor} · Avisados {n} · {a.cerrada ? `de ${a.hora} a ${a.cerrada}` : `desde las ${a.hora}`}
                    {a.previa ? ` · ${a.previa}` : ""}
                  </div>
                </div>
                {a.cerrada ? (
                  <span className="pill-ok">
                    <Icono nombre="check" tam={18} grosor={3} color="#44846B" />
                    Cerrada · {a.cerrada}
                  </span>
                ) : (
                  <span className="pill-err">
                    <Icono nombre="alerta" tam={18} grosor={2.4} />
                    Avería · {a.averia.prioridad.valor}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <p className="muted" style={{ margin: 0 }}>
        La IA propone. Las reglas priorizan. Tú confirmas.
      </p>
    </main>
  );
}
