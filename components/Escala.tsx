"use client";

import type { Escenario } from "@/lib/tipos";
import { Icono } from "./Icono";
import { MarcoCau } from "./cau/MarcoCau";

/** Pantalla 9 · cómo escala: lo que funciona hoy y la propuesta para toda la red. */
export function Escala({ e }: { e: Escenario }) {
  const s = e.escala;
  const [geofabrik, osm2pgsql, ...otras] = s.red.fuentes;
  return (
    <MarcoCau pie={e.pie}>
      <main id="contenido" className="main w1200">
        <h1 className="h1 h1-xl">Cómo escala</h1>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
          <section className="card fade" aria-labelledby="hoy-t" style={{ flex: "1 1 320px", minWidth: 0, padding: 28 }}>
            <h2 id="hoy-t" style={{ margin: "0 0 4px", fontSize: 24 }}>
              Hoy, en un día
            </h2>
            <p className="muted" style={{ margin: "0 0 8px" }}>
              {s.hoy.subtitulo}
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {s.hoy.piezas.map((p) => (
                <li className="it" key={p.nombre}>
                  <Icono nombre="check" grosor={3} />
                  <div>
                    <b>{p.nombre}</b>
                    <div className="muted">{p.texto}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="card fade" aria-labelledby="red-t" style={{ flex: "2 1 560px", minWidth: 0, padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 16px" }}>
              <h2 id="red-t" style={{ margin: 0, fontSize: 24 }}>
                Para toda la red
              </h2>
              <span className="sup" style={{ padding: "4px 12px" }}>
                {s.red.etiqueta}
              </span>
            </div>
            {s.red.origenes && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 12 }}>
                  {s.red.origenes.map((f) => (
                    <div className="nd" key={f.nombre}>
                      <b>{f.nombre}</b>
                      <span>{f.texto}</span>
                    </div>
                  ))}
                </div>
                <div className="ar" aria-hidden="true">
                  ↓ ↓
                </div>
              </>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))", gap: 12, alignItems: "stretch" }}>
              {geofabrik && osm2pgsql && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div className="nd">
                    <b>{geofabrik.nombre}</b>
                    <span>{geofabrik.texto}</span>
                  </div>
                  <div className="ar" aria-hidden="true">
                    ↓
                  </div>
                  <div className="nd">
                    <b>{osm2pgsql.nombre}</b>
                    <span>{osm2pgsql.texto}</span>
                  </div>
                </div>
              )}
              {otras.map((f) => (
                <div className="nd" key={f.nombre}>
                  <b>{f.nombre}</b>
                  <span>{f.texto}</span>
                </div>
              ))}
            </div>
            <div className="ar" aria-hidden="true">
              ↓ ↓ ↓
            </div>
            <div className="nd core">
              <b>{s.red.nucleo.nombre}</b>
              <span>{s.red.nucleo.texto}</span>
            </div>
            <div className="ar" aria-hidden="true">
              ↓ ↓ ↓ ↓
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(230px, 100%), 1fr))", gap: 12 }}>
              {s.red.salidas.map((f) => (
                <div className="nd" key={f.nombre}>
                  <b>{f.nombre}</b>
                  <span>{f.texto}</span>
                </div>
              ))}
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {s.red.nota}
            </p>
            <p style={{ margin: 0, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}>
              <a className="btn btn-s btn-sm" href="/atocha-3d">
                Atocha en 3D
              </a>
              <span className="muted">El modelo de una estación con los datos de Vía Libre: niveles del CRTM, ascensores del inventario y estado de IRIS (simulado). Vista para el centro de control; la alternativa accesible es el esquema de la pantalla 6.</span>
            </p>
          </section>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 20 }}>
          {s.principios.map((p, i) => (
            <section className="card" aria-labelledby={`pr-${i}`} key={p.titulo} style={{ padding: 24, display: "flex", flexDirection: "column", gap: 8 }}>
              <Icono nombre={p.icono} tam={32} style={{ color: "var(--link)" }} />
              <h2 id={`pr-${i}`} style={{ margin: 0, fontSize: 22 }}>
                {p.titulo}
              </h2>
              <p style={{ margin: 0 }}>{p.texto}</p>
            </section>
          ))}
        </div>
      </main>
    </MarcoCau>
  );
}
