"use client";

import type { Escenario } from "@/lib/tipos";
import { Icono } from "./Icono";
import { MarcoCau } from "./cau/MarcoCau";
import { Rico, plano } from "./Rico";

const COLORES = ["var(--b1)", "var(--b2)"];

/** Pantalla 8 · los resultados del análisis de incidencias (cifras del notebook M2). */
export function Resultados({ e }: { e: Escenario }) {
  const r = e.resultados;
  const b = r.barras;
  const maximo = Math.max(1, ...b.estaciones.flatMap((s) => s.valores));
  // La barra más larga ocupa el 70 % para dejar sitio a su etiqueta.
  const ancho = (n: number) => `${((n / maximo) * 70).toFixed(1)}%`;
  const resumen = b.estaciones
    .map((s) => `${s.nombre}: ${s.valores.map((v, i) => `${v} de ${b.series[i]?.corto.toLowerCase() ?? ""}`).join(" y ")}`)
    .join(". ");

  return (
    <MarcoCau pie={e.pie}>
      <main id="contenido" className="main w1200">
        <div>
          <div className="muted fuerte">{r.periodo}</div>
          <h1 className="h1 h1-xl">Los resultados</h1>
        </div>

        <div className="kpis">
          {r.cifras.map((c) => (
            <section className="card kpi fade" key={c.valor} aria-label={`${c.valor} ${plano(c.texto)}`}>
              <div className="kn" aria-hidden="true">
                {c.valor}
              </div>
              <p style={{ margin: 0, fontSize: 18 }} aria-hidden="true">
                <Rico texto={c.texto} />
              </p>
            </section>
          ))}
        </div>

        <section className="card" style={{ padding: 28, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px 24px" }}>
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.35, fontWeight: 700, flex: "1 1 520px" }}>
            <Rico texto={r.regla.texto} />
          </p>
          <span className="sup">{r.regla.fuente}</span>
        </section>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <section className="card" aria-labelledby="gr-t" style={{ flex: "3 1 560px", minWidth: 0, padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <h2 id="gr-t" style={{ margin: 0, fontSize: 22 }}>
                {b.titulo}
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                {b.subtitulo}
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 20px" }} aria-hidden="true">
              {b.series.map((s, i) => (
                <span className="bl" key={s.id}>
                  <span style={{ width: 18, height: 18, borderRadius: 4, background: COLORES[i] }} />
                  {s.nombre}
                </span>
              ))}
            </div>
            <div role="img" aria-label={`${resumen}.`} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {b.estaciones.map((s) => (
                <div className="brow" key={s.nombre}>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{s.nombre}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {s.valores.map((v, i) => (
                      <div className="bl" key={i}>
                        <div className="barra" style={{ width: ancho(v), background: COLORES[i] }} />
                        <span>
                          {b.series[i]?.corto} · {v}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {b.nota}
            </p>
          </section>

          <section className="card" aria-labelledby="hoy-t" style={{ flex: "2 1 340px", minWidth: 0, padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 id="hoy-t" style={{ margin: 0, fontSize: 22 }}>
              Hoy
            </h2>
            {r.hoy.map((h, i) => (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Icono
                  nombre={h.icono === "escudo" ? "escudoOk" : h.icono}
                  tam={26}
                  grosor={2.2}
                  className={h.icono === "escudo" ? "ok-ico" : "info-ico"}
                  style={{ flex: "none", marginTop: 2 }}
                />
                <p style={{ margin: 0, fontSize: 18 }}>
                  <Rico texto={h.texto} />
                </p>
              </div>
            ))}
          </section>
        </div>

        <section className="card" aria-labelledby="fl-t" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          <h2 id="fl-t" style={{ margin: 0, fontSize: 22 }}>
            Cómo funciona
          </h2>
          <ol className="flujo">
            {r.flujo.map((paso, i) => (
              <li key={paso} style={{ display: "contents" }}>
                {i > 0 && (
                  <span className="arr" aria-hidden="true">
                    →
                  </span>
                )}
                <span className="box" style={i === r.flujo.length - 1 ? { borderColor: "var(--brand)" } : undefined}>
                  <span className="bn" aria-hidden="true">
                    {i + 1}
                  </span>
                  <b>{paso}</b>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <p className="fuerte" style={{ margin: 0 }}>
          Datos: Renfe (<a href="https://creativecommons.org/licenses/by/4.0/deed.es">CC BY 4.0</a>) ·{" "}
          <a href="https://www.crtm.es">Powered by CRTM</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
        </p>
      </main>
    </MarcoCau>
  );
}
