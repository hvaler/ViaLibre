"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import type { VistaViajera } from "@/lib/demo/vista";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Rico } from "../Rico";
import { EsquemaNiveles } from "./EsquemaNiveles";
import { MapaCamino } from "./MapaCamino";
import { estacionDeFalla } from "@/lib/reglas/asistencia";
import { InterruptorGrande, MarcoMovil } from "./MarcoMovil";
import { PedirAsistencia } from "./PedirAsistencia";

type Pestana = "camino" | "dentro" | "falla";

/** Pantalla 6 · el nuevo camino: mapa y pasos, el esquema de niveles de las estaciones y «Si … también falla». */
export function Camino({ vista, volver, siguiente, textoSiguiente, pie, cabecera, extra }: { vista: VistaViajera; volver: string; siguiente: string; textoSiguiente: string; pie: string; cabecera?: ReactNode; extra?: ReactNode }) {
  const { lineas } = useDemo();
  const [pestana, setPestana] = useState<Pestana>("camino");
  // /camino#dentro abre «Dentro de la estación» (enlace «Ver el esquema accesible» de Atocha en 3D).
  useEffect(() => {
    if (window.location.hash === "#dentro") setPestana("dentro");
  }, []);
  const t = vista.viajera.trayecto;
  const p = vista.plan;
  const pestanas: { id: Pestana; texto: string }[] = [
    { id: "camino", texto: "Tu camino" },
    { id: "dentro", texto: "Dentro de la estación" },
    ...(p.tabFalla ? [{ id: "falla" as const, texto: p.tabFalla }] : []),
  ];

  // Flechas izquierda y derecha entre pestañas (patrón ARIA de pestañas).
  const flechas = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
    const i = pestanas.findIndex((x) => x.id === pestana);
    const otra = pestanas[(i + (ev.key === "ArrowRight" ? 1 : pestanas.length - 1)) % pestanas.length]!.id;
    setPestana(otra);
    document.getElementById(`tab-${otra}`)?.focus();
  };
  const color = (id: string) => lineas.find((l) => l.id === id)?.color ?? "#40474E";

  return (
    <MarcoMovil titulo="Tu nuevo camino" volver={{ href: volver, etiqueta: "Volver a las tres respuestas" }} pie={pie}>
      <h1 className="sr">Tu nuevo camino</h1>
      {cabecera}
      <InterruptorGrande />
      <div className="fuerte" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <Rico texto={p.resumen} />
      </div>

      <div className="tabs" role="tablist" aria-label="Camino" onKeyDown={flechas}>
        {pestanas.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} className="tab" type="button" role="tab" aria-selected={pestana === t.id} aria-controls={`panel-${t.id}`} tabIndex={pestana === t.id ? 0 : -1} onClick={() => setPestana(t.id)}>
            {t.texto}
          </button>
        ))}
      </div>

      {pestana === "camino" && (
        <div id="panel-camino" role="tabpanel" aria-labelledby="tab-camino" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <figure className="card fade" style={{ margin: 0, overflow: "hidden" }}>
            <MapaCamino mapa={p.mapa} lineas={lineas} />
            <figcaption style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid var(--bd)" }}>
              <div className="fuerte" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <Icono nombre={p.llegada ? "hecho" : "persona"} tam={22} grosor={2.6} className={p.llegada ? "ok-ico" : undefined} style={{ flex: "none", marginTop: 1 }} />
                {p.llegadaAnden}
              </div>
              <div className="leyenda">
                {p.mapa.tramos.map((t, i) => (
                  <span key={`${t.linea}-${i}`}>
                    <span aria-hidden="true" style={{ width: 22, height: 6, borderRadius: 3, background: t.estilo === "continua" ? color(t.linea) : `repeating-linear-gradient(90deg, ${color(t.linea)} 0 3px, transparent 3px 8px)` }} />
                    {t.linea} ({t.estilo === "continua" ? "línea continua" : "línea de puntos"})
                  </span>
                ))}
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

          {p.datos.length > 0 && (
            <section className="card" aria-labelledby="datos-t" style={{ padding: "12px 14px" }}>
              <h2 id="datos-t" style={{ margin: "0 0 6px", fontSize: 18 }}>
                Datos que usamos
              </h2>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                {p.datos.map((d) => (
                  <li key={d.texto} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <Icono nombre={d.confirmado ? "escudoOk" : "aviso"} tam={20} color={d.confirmado ? "#44846B" : undefined} style={{ flex: "none", marginTop: 2 }} />
                    <span>
                      <span className="sr">{d.confirmado ? "Confirmado: " : "Sin confirmar: "}</span>
                      {d.texto}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="sup" style={{ alignSelf: "flex-start" }}>
              {p.supuesto}
            </span>
            <div className="card" style={{ padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start", border: `2px solid ${p.llegada ? "#44846B" : "var(--tx2)"}` }}>
              <Icono nombre={p.llegada ? "escudoOk" : "persona"} tam={24} grosor={2.6} color={p.llegada ? "#44846B" : undefined} style={{ flex: "none" }} />
              <p className="fuerte" style={{ margin: 0 }}>
                {p.comprobado}
              </p>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {vista.fuentes}
            </p>
          </div>
          <PedirAsistencia estacion={t.destino} tren={t.linea} hora={t.sale} />
        </div>
      )}

      {pestana === "dentro" && (
        <div id="panel-dentro" role="tabpanel" aria-labelledby="tab-dentro" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {vista.esquemas.length ? (
            vista.esquemas.map((e) => <EsquemaNiveles key={e.stop_id} e={e} />)
          ) : (
            <p className="card" style={{ margin: 0, padding: 16 }}>
              Las estaciones de este camino no están en el modelo de estaciones: no hay esquema de niveles.
            </p>
          )}
        </div>
      )}

      {pestana === "falla" && (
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
            <PedirAsistencia principal etiqueta={p.siFalla.boton} estacion={estacionDeFalla(p.tabFalla) ?? t.destino} tren={t.linea} hora={t.sale} />
          </section>
        </div>
      )}

      {extra}
      <Link className="btn btn-s" href={siguiente}>
        {textoSiguiente}
        <Icono nombre="flecha" grosor={2.2} />
      </Link>
    </MarcoMovil>
  );
}
