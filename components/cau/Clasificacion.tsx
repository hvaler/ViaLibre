"use client";

import Link from "next/link";
import type { Averia, Llamada } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";

/** Paso 2 · campos propuestos, comprobaciones, la pregunta pendiente y el registro simulado. */
export function Clasificacion({ averia, llamada, siguiente }: { averia: Averia; llamada: Llamada; siguiente: string }) {
  const { respuesta, registrada, responder, registrar } = useDemo();
  const si = respuesta === "si";
  const prio = si ? averia.prioridad.conPersonas : averia.prioridad.sinPersonas;
  const p = averia.pregunta;

  return (
    <>
      <main id="contenido" className="main w1160" style={{ paddingBottom: 32 }}>
        <div className="fila-tit">
          <div>
            <div className="muted fuerte">
              {averia.estacion} · {averia.horaLlamada} · {averia.quien}
            </div>
            <h1 className="h1">{averia.titulo}</h1>
          </div>
          <p className="muted fuerte" style={{ margin: 0 }}>
            La IA propone. Las reglas priorizan. Tú confirmas.
          </p>
        </div>

        <div aria-live="polite">
          {respuesta === null ? (
            <section className="card borde-marca" aria-labelledby="q-t" style={{ padding: "24px 28px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "20px 32px" }}>
              <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flex: 1, minWidth: 280 }}>
                <Icono nombre="pregunta" tam={32} style={{ flex: "none", color: "var(--link)" }} />
                <div>
                  <div className="fuerte" style={{ color: "var(--link)" }}>
                    1 cosa por confirmar
                  </div>
                  <h2 id="q-t" style={{ margin: 0, fontSize: 26, lineHeight: 1.25 }}>
                    {p.texto}
                  </h2>
                  <p className="muted" style={{ margin: "4px 0 0" }}>
                    {p.motivo}
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <button className="btn btn-s" type="button" onClick={() => responder("no")}>
                  {p.respuestaNo}
                </button>
                <button className="btn btn-s" type="button" onClick={() => responder("si")}>
                  {p.respuestaSi}
                </button>
              </div>
            </section>
          ) : (
            <section className="card fade borde-ok" style={{ padding: "24px 28px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 24px" }}>
              <Icono nombre="hecho" tam={32} grosor={2.4} color="#44846B" style={{ flex: "none" }} />
              <div style={{ flex: 1, minWidth: 280 }}>
                <div className="fuerte">Resuelta · {p.texto}</div>
                <p style={{ margin: 0, fontSize: 20 }}>{si ? p.textoSi : p.textoNo}</p>
              </div>
              {!registrada && (
                <button className="btn btn-s" type="button" onClick={() => responder(null)}>
                  Cambiar respuesta
                </button>
              )}
            </section>
          )}
        </div>

        <section className="card" aria-labelledby="tr-t" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 id="tr-t" style={{ margin: 0, fontSize: 20 }}>
            Transcripción con lo que ha entendido
          </h2>
          <p style={{ margin: 0, fontSize: 20, lineHeight: 2.1 }}>
            «
            {llamada.transcripcion.map((tr, i) =>
              tr.etiqueta ? (
                <span key={i} className="frag">
                  {tr.t}
                  <span className="flab">
                    <span className="sr"> (</span>
                    {tr.etiqueta}
                    <span className="sr">)</span>
                  </span>
                </span>
              ) : (
                <span key={i}>{tr.t}</span>
              ),
            )}
            »
          </p>
        </section>

        <section className="card" aria-labelledby="cp-t" style={{ padding: "28px 12px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 id="cp-t" style={{ margin: "0 16px", fontSize: 20 }}>
            Campos propuestos y comprobaciones
          </h2>
          <div style={{ overflowX: "auto" }} tabIndex={0} role="region" aria-labelledby="cp-t">
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">Campo</th>
                  <th scope="col">Propuesta</th>
                  <th scope="col">Comprobación</th>
                  <th scope="col">Confianza</th>
                </tr>
              </thead>
              <tbody>
                {averia.comprobaciones.map((c) => (
                  <tr key={c.campo}>
                    <th scope="row">{c.campo}</th>
                    <td className="fuerte">{c.tipo === "regla" ? prio.valor : c.propuesta}</td>
                    <td>
                      {c.tipo === "ok" && (
                        <span className="ck">
                          <Icono nombre="check" tam={18} grosor={3} />
                          {c.comprobacion}
                        </span>
                      )}
                      {c.tipo === "supuesto" && <span className="sup tag-sup">{c.comprobacion}</span>}
                      {c.tipo === "regla" && (
                        <span className="tag">
                          <Icono nombre="regla" tam={18} grosor={2.2} />
                          Regla: {prio.regla}
                        </span>
                      )}
                    </td>
                    <td>{c.confianza}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <p className="muted" style={{ margin: 0 }}>
          La IA propone. Las reglas priorizan. Tú confirmas.
        </p>
      </main>
      <div className="barra-fija">
        <div className="barra-fija-in" aria-live="polite">
          {!registrada ? (
            <>
              <p id="motivo" className="muted fuerte" style={{ margin: 0 }}>
                {respuesta === null ? "Responde antes la pregunta de arriba: ¿hay alguien dentro?" : "Todo comprobado. Revisa y registra."}
              </p>
              <button className="btn btn-p" type="button" disabled={respuesta === null} aria-describedby="motivo" onClick={registrar}>
                Registrar en {averia.registro.sistema}
              </button>
            </>
          ) : (
            <>
              <p className="fade fuerte" style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
                <Icono nombre="hecho" tam={24} grosor={2.6} color="#44846B" />
                Registrada en {averia.registro.sistema} · {averia.registro.hora}
              </p>
              <Link className="btn btn-p" href={siguiente}>
                Ver viajeros afectados
                <Icono nombre="flecha" grosor={2.2} />
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
