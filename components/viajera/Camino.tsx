"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import type { Escenario } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Rico } from "../Rico";
import { MapaCamino } from "./MapaCamino";
import { MarcoMovil, MensajeInfo } from "./MarcoMovil";

type Pestana = "camino" | "falla";

/** Pantalla 6 · el nuevo camino, con mapa, pasos y la simulación «Si Sol también falla». */
export function Camino({ e, volver, siguiente }: { e: Escenario; volver: string; siguiente: string }) {
  const { lineas } = useDemo();
  const [pestana, setPestana] = useState<Pestana>("camino");
  const [asistencia, setAsistencia] = useState(false);
  const p = e.plan;
  const c4 = lineas.find((l) => l.id === "C-4")?.color ?? "#2C2A86";
  const c3 = lineas.find((l) => l.id === "C-3")?.color ?? "#952585";

  // Flechas izquierda y derecha entre pestañas (patrón ARIA de pestañas).
  const flechas = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
    const otra: Pestana = pestana === "camino" ? "falla" : "camino";
    setPestana(otra);
    document.getElementById(`tab-${otra}`)?.focus();
  };

  return (
    <MarcoMovil titulo="Tu nuevo camino" volver={{ href: volver, etiqueta: "Volver a las tres respuestas" }} pie={e.pie}>
      <h1 className="sr">Tu nuevo camino</h1>
      <div className="fuerte" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <Rico texto={p.resumen} />
      </div>

      <div className="tabs" role="tablist" aria-label="Camino" onKeyDown={flechas}>
        <button id="tab-camino" className="tab" type="button" role="tab" aria-selected={pestana === "camino"} aria-controls="panel-camino" tabIndex={pestana === "camino" ? 0 : -1} onClick={() => setPestana("camino")}>
          Tu camino
        </button>
        <button id="tab-falla" className="tab" type="button" role="tab" aria-selected={pestana === "falla"} aria-controls="panel-falla" tabIndex={pestana === "falla" ? 0 : -1} onClick={() => setPestana("falla")}>
          Si Sol también falla
        </button>
      </div>

      {pestana === "camino" ? (
        <div id="panel-camino" role="tabpanel" aria-labelledby="tab-camino" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <figure className="card fade" style={{ margin: 0, overflow: "hidden" }}>
            <MapaCamino mapa={p.mapa} lineas={lineas} />
            <figcaption style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid var(--bd)" }}>
              <div className="fuerte" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <Icono nombre="hecho" tam={22} grosor={2.6} className="ok-ico" style={{ flex: "none", marginTop: 1 }} />
                {p.llegadaAnden}
              </div>
              <div className="leyenda">
                <span>
                  <span aria-hidden="true" style={{ width: 22, height: 6, borderRadius: 3, background: c4 }} />
                  C-4 (línea continua)
                </span>
                <span>
                  <span aria-hidden="true" style={{ width: 22, height: 6, borderRadius: 3, background: `repeating-linear-gradient(90deg, ${c3} 0 3px, transparent 3px 8px)` }} />
                  C-3 (línea de puntos)
                </span>
              </div>
            </figcaption>
          </figure>

          <ol className="card" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {p.pasos.map((s) => (
              <li className="stp" key={s.hora}>
                <span className="ico">
                  <Icono nombre={s.icono} tam={24} />
                </span>
                <div>
                  <div className="muted fuerte">{s.hora}</div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>
                    <Rico texto={s.texto} />
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="sup" style={{ alignSelf: "flex-start" }}>
              {p.supuesto}
            </span>
            <div className="card" style={{ padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start", border: "2px solid #44846B" }}>
              <Icono nombre="escudoOk" tam={24} grosor={2.6} color="#44846B" style={{ flex: "none" }} />
              <p className="fuerte" style={{ margin: 0 }}>
                {p.comprobado}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div id="panel-falla" role="tabpanel" aria-labelledby="tab-falla">
          <section className="card fade" aria-labelledby="alt-t" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <span className="sup" style={{ alignSelf: "flex-start" }}>
              {p.siFalla.etiqueta}
            </span>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Icono nombre="alerta" tam={32} grosor={2.2} color="#D62D61" style={{ flex: "none" }} />
              <h2 id="alt-t" style={{ margin: 0, fontSize: 22, lineHeight: 1.3 }}>
                {p.siFalla.titulo}
              </h2>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {p.siFalla.texto}
            </p>
            <button className="btn btn-p" type="button" onClick={() => setAsistencia(true)}>
              <Icono nombre="persona" />
              {p.siFalla.boton}
            </button>
            <div aria-live="polite">{asistencia && <MensajeInfo texto={e.viajera.asistencia} tarjeta={false} />}</div>
          </section>
        </div>
      )}

      <Link className="btn btn-s" href={siguiente}>
        Seguir la demo: el CAU a las {e.averia.cierre.hora}
        <Icono nombre="flecha" grosor={2.2} />
      </Link>
    </MarcoMovil>
  );
}
