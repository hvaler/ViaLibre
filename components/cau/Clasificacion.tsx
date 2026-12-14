"use client";

import Link from "next/link";
import { escenarioDemo } from "@/lib/demo/escenarios";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { EtiquetaOrigen } from "./VistaCau";

/** Paso 2 · campos propuestos por el modelo, comprobaciones de las reglas, lo que falta por confirmar y el registro. */
export function Clasificacion({ siguiente }: { siguiente: string }) {
  const { clasificacion: c, respuestas, responder, registrar, registro, registrada, puedeRegistrar, personas, ocupado, error, escenario, transcripcion, aviso } = useDemo();
  if (!c) return null;
  const e = escenarioDemo(escenario);
  const propia = transcripcion.trim() !== e.llamada.texto.trim();
  const prio = personas === "si" ? c.prioridad.si : c.prioridad.no;
  const pendientes = c.preguntas.filter((p) => !(p.campo in respuestas));
  const p = pendientes[0];
  const resueltas = c.preguntas.filter((x) => x.campo in respuestas);
  const bloqueo = c.preguntas.map((x) => x.opciones.find((o) => o.valor === respuestas[x.campo])).find((o) => o?.bloquea);
  const motivo = registrada
    ? ""
    : c.tipo === "cierre"
      ? "Es una llamada de cierre: se gestiona en «Averías abiertas y cierre»."
      : c.tipo === "ya_existe"
        ? "Ya hay una avería abierta de este elemento: la llamada se suma a ella, no se crea otra."
        : c.errores.length
          ? "Hay comprobaciones con error: corrige la llamada y vuelve a clasificar."
          : bloqueo
            ? bloqueo.texto
            : pendientes.length
              ? `Responde antes lo pendiente de arriba: ${pendientes[0]!.texto.toLowerCase()}`
              : "Todo comprobado. Revisa y registra.";

  return (
    <>
      <main id="contenido" className="main w1160" style={{ paddingBottom: 32 }}>
        <div className="fila-tit">
          <div>
            <div className="muted fuerte">
              {c.estacion} · {e.llamada.hora} · {propia ? "Llamada pegada" : e.llamada.quien}
            </div>
            <h1 className="h1">{c.titulo}</h1>
          </div>
          <EtiquetaOrigen origen={c.origen} modelo={c.modelo} aviso={aviso ?? c.aviso} />
        </div>

        <div aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {resueltas.map((q) => {
            const o = q.opciones.find((x) => x.valor === respuestas[q.campo]);
            return (
              <section key={q.campo} className={`card fade ${o?.bloquea ? "borde-marca" : "borde-ok"}`} style={{ padding: "24px 28px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 24px" }}>
                <Icono nombre={o?.bloquea ? "alerta" : "hecho"} tam={32} grosor={2.4} color={o?.bloquea ? "#D62D61" : "#44846B"} style={{ flex: "none" }} />
                <div style={{ flex: 1, minWidth: 280 }}>
                  <div className="fuerte">Resuelta · {q.texto}</div>
                  <p style={{ margin: 0, fontSize: 20 }}>{o?.texto}</p>
                </div>
                {!registrada && (
                  <button className="btn btn-s" type="button" onClick={() => responder(q.campo, null)}>
                    Cambiar respuesta
                  </button>
                )}
              </section>
            );
          })}
          {p && (
            <section className="card borde-marca" aria-labelledby="q-t" style={{ padding: "24px 28px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "20px 32px" }}>
              <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flex: 1, minWidth: 280 }}>
                <Icono nombre="pregunta" tam={32} style={{ flex: "none", color: "var(--link)" }} />
                <div>
                  <div className="fuerte" style={{ color: "var(--link)" }}>
                    {pendientes.length === 1 ? "1 cosa por confirmar" : `${pendientes.length} cosas por confirmar`}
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
                {p.opciones.map((o) => (
                  <button key={o.valor} className="btn btn-s" type="button" onClick={() => responder(p.campo, o.valor)}>
                    {o.etiqueta}
                  </button>
                ))}
              </div>
            </section>
          )}
          {c.errores.length > 0 && (
            <section className="card borde-marca" style={{ padding: "24px 28px", display: "flex", gap: 16, alignItems: "flex-start" }}>
              <Icono nombre="alerta" tam={32} grosor={2.2} color="#D62D61" style={{ flex: "none" }} />
              <div>
                <h2 style={{ margin: 0, fontSize: 22 }}>No se puede registrar así</h2>
                <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                  {c.errores.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </div>

        <section className="card" aria-labelledby="tr-t" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 id="tr-t" style={{ margin: 0, fontSize: 20 }}>
            Transcripción con lo que ha entendido
          </h2>
          <p style={{ margin: 0, fontSize: 20, lineHeight: 2.1 }}>
            «
            {c.transcripcion.map((tr, i) =>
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

        {c.filas.length > 0 && (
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
                  {c.filas.map((f0) => {
                    const q = f0.clave ? c.preguntas.find((x) => x.campo === f0.clave) : undefined;
                    const o = q?.opciones.find((x) => x.valor === respuestas[q.campo]);
                    const f = f0.tipo === "duda" && o && !o.bloquea
                      ? { ...f0, tipo: "ok" as const, propuesta: o.valor === "ok" ? f0.propuesta : o.etiqueta, comprobacion: o.texto, confianza: "Confirmado por ti" }
                      : f0;
                    return (
                    <tr key={f.campo}>
                      <th scope="row">{f.campo}</th>
                      <td className="fuerte">{f.tipo === "regla" ? prio.valor : f.propuesta}</td>
                      <td>
                        {f.tipo === "ok" && (
                          <span className="ck">
                            <Icono nombre="check" tam={18} grosor={3} />
                            {f.comprobacion}
                          </span>
                        )}
                        {f.tipo === "supuesto" && (
                          <span style={{ display: "inline-flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
                            <span>{f.comprobacion.replace(/ ?Supuesto: sin plano oficial\.?$/, "")}</span>
                            <span className="sup tag-sup">Supuesto: sin plano oficial</span>
                          </span>
                        )}
                        {f.tipo === "duda" && (
                          <span className="ck">
                            <Icono nombre="pregunta" tam={18} grosor={2.4} />
                            Por confirmar: {f.comprobacion}
                          </span>
                        )}
                        {f.tipo === "error" && (
                          <span className="ck">
                            <Icono nombre="alerta" tam={18} grosor={2.4} color="#D62D61" />
                            Error: {f.comprobacion}
                          </span>
                        )}
                        {f.tipo === "regla" && (
                          <span className="tag">
                            <Icono nombre="regla" tam={18} grosor={2.2} />
                            Regla: {prio.regla}
                          </span>
                        )}
                      </td>
                      <td>{f.confianza}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <p className="muted" style={{ margin: 0 }}>
          La IA propone. Las reglas priorizan. Tú confirmas.
        </p>
      </main>
      <div className="barra-fija">
        <div className="barra-fija-in" aria-live="polite">
          {!registrada ? (
            <>
              <p id="motivo" className="muted fuerte" style={{ margin: 0 }}>
                {ocupado === "registrar" ? "Registrando en IRIS · simulado…" : error ?? motivo}
              </p>
              <button className="btn btn-p" type="button" disabled={!puedeRegistrar || ocupado !== null} aria-describedby="motivo" onClick={() => void registrar()}>
                Registrar en IRIS · simulado
              </button>
            </>
          ) : (
            <>
              <p className="fade fuerte" style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
                <Icono nombre="hecho" tam={24} grosor={2.6} color="#44846B" />
                Registrada en IRIS · simulado · {registro?.demo.hora} · {registro?.demo.averia.id}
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
