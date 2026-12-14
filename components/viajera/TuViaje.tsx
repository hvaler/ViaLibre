"use client";

import Link from "next/link";
import { useState } from "react";
import { CANALES, CLAVE_RUTAS, guardarLista, leerLista, type RutaHabitual } from "@/lib/demo/rutas";
import type { EstacionViaje, VistaTuViaje } from "@/lib/servidor/tuViaje";
import { Atribucion, PIE_DEMO } from "../Atribucion";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { InterruptorGrande } from "./MarcoMovil";
import { PedirAsistencia } from "./PedirAsistencia";
import { RutaEstacion } from "./RutaEstacion";
import { Sos } from "./Sos";

function ChipLinea({ linea, color }: { linea: string; color: string }) {
  return <span className="ln" style={{ background: color, color: "#FFFFFF" }}>{linea}</span>;
}

function TrenAccesible({ accesible }: { accesible: boolean | null }) {
  if (accesible === true) {
    return (
      <span className="tv-acc">
        <Icono nombre="silla" tam={18} grosor={2.2} /> tren accesible
      </span>
    );
  }
  return <span className="tv-noacc">{accesible === false ? "✗ tren no accesible" : "accesibilidad sin dato"}</span>;
}

const ICONO_VEREDICTO = { "sin-escalones": "escudoOk", "no-accesible": "alerta", "sin-confirmar": "aviso" } as const;
const ICONO_TONO = { ok: "check", aviso: "aviso", mal: "alerta" } as const;

function Estacion({ e, n }: { e: EstacionViaje; n: number }) {
  return (
    <li className={`tv-est tv-t-${e.tono}`}>
      <span className="tv-num" aria-hidden="true">{n}</span>
      <div>
        <div className="muted fuerte">{e.rol}</div>
        <div className="fuerte" style={{ fontSize: 18 }}>{e.nombre}</div>
        <div className="tv-estado">
          <Icono nombre={ICONO_TONO[e.tono]} tam={18} grosor={2.4} /> {e.estado}
        </div>
        <p className="muted" style={{ margin: "4px 0 0" }}>{e.detalle}</p>
      </div>
    </li>
  );
}

export function TuViaje({ vista: v, estaciones }: { vista: VistaTuViaje; estaciones: { stop_id: string; nombre: string }[] }) {
  const { oscuro: oscuroTema, cambiarOscuro, grande } = useDemo();
  const oscuro = oscuroTema && !grande;
  const [guardada, setGuardada] = useState(false);
  const primero = v.tramos[0];
  const guardar = () => {
    if (!primero) return;
    const r: RutaHabitual = { origen: primero.desde, destino: v.tramos.at(-1)!.hasta, hora: primero.sale, linea: primero.linea, canal: CANALES.app };
    guardarLista(CLAVE_RUTAS, [...leerLista<RutaHabitual>(CLAVE_RUTAS), r].slice(-10));
    setGuardada(true);
  };
  const conPlano = v.estaciones.filter((e) => e.plano);

  return (
    <div className={`vl tv${oscuro ? " dark" : ""}${grande ? " grande" : ""}`}>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className="hd">
        <div className="hd-in tv-hd">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/renfe-blanco.png" alt="Renfe" width={63} height={24} />
          <div className="hd-tit">Vía Libre · Tu viaje</div>
          <nav aria-label="Secciones" className="hd-nav">
            <Link className="navl" href="/">Inicio</Link>
            <Sos />
            <button className="navl" type="button" onClick={cambiarOscuro} aria-pressed={oscuro}>
              {oscuro ? "Modo claro" : "Modo oscuro"}
            </button>
          </nav>
        </div>
      </header>

      <main id="contenido" className="tv-main">
        <section className="tv-buscar card" aria-labelledby="tv-t">
          <h1 id="tv-t" style={{ margin: 0, fontSize: 26 }}>Tu viaje · {v.titulo}</h1>
          {v.aviso && (
            <p className="tv-aviso fuerte">
              <Icono nombre="alerta" tam={22} grosor={2.2} style={{ flex: "none" }} /> {v.aviso}
            </p>
          )}
          <form method="get" action="/tu-viaje" className="tv-form">
            <div className="campo">
              <label htmlFor="tv-origen">Origen</label>
              <select id="tv-origen" name="origen" defaultValue={v.origen}>
                {estaciones.map((e) => <option key={e.stop_id} value={e.stop_id}>{e.nombre}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="tv-destino">Destino</label>
              <select id="tv-destino" name="destino" defaultValue={v.destino}>
                {estaciones.map((e) => <option key={e.stop_id} value={e.stop_id}>{e.nombre}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="tv-hora">Sale a partir de</label>
              <input id="tv-hora" name="hora" type="text" inputMode="numeric" defaultValue={v.hora} pattern="([01]?\d|2[0-3]):[0-5]\d" aria-describedby="tv-hora-a" />
              <span id="tv-hora-a" className="muted">Formato 7:55</span>
            </div>
            <button className="btn btn-p" type="submit">Ver mi viaje</button>
          </form>
          <InterruptorGrande />
        </section>

        <section className="tv-panel" aria-labelledby="tv-tray">
          <div className={`card tv-veredicto tv-v-${v.veredicto.estado}`} role="status">
            <Icono nombre={ICONO_VEREDICTO[v.veredicto.estado]} tam={28} grosor={2.4} style={{ flex: "none" }} />
            <div>
              <p className="fuerte" style={{ margin: 0, fontSize: 20 }}>{v.veredicto.titulo}</p>
              {v.veredicto.estado === "sin-escalones" ? (
                <p style={{ margin: "4px 0 0" }}>Hemos comprobado estaciones, ascensores y trenes{v.llegada ? `. Llegas a las ${v.llegada}` : ""}.</p>
              ) : (
                <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>{v.veredicto.motivos.map((m) => <li key={m}>{m}</li>)}</ul>
              )}
            </div>
          </div>

          <div className="card tv-bloque">
            <h2 id="tv-tray" className="tv-h2">Trayecto</h2>
            {v.tramos.length === 0 && <p style={{ margin: 0 }}>No hay trayecto que mostrar. Si lo necesitas, pide asistencia.</p>}
            <ol className="tv-tramos">
              {v.tramos.map((t) => (
                <li key={`${t.linea}${t.sale}`} className="tv-tramo">
                  <ChipLinea linea={t.linea} color={t.color} />
                  <div>
                    <div className="fuerte">{t.desde} {t.sale} → {t.hasta} {t.llega}</div>
                    <div className="muted">{t.viaLlegada ? `Llega por la vía ${t.viaLlegada}` : "Vía de llegada sin dato"}</div>
                    <TrenAccesible accesible={t.accesible} />
                  </div>
                </li>
              ))}
            </ol>
            {v.pasos.length > 0 && (
              <details className="tv-det">
                <summary className="fuerte">Qué hacer, paso a paso</summary>
                <ol>{v.pasos.map((p) => <li key={p}>{p}</li>)}</ol>
              </details>
            )}
          </div>

          <div className="card tv-bloque">
            <h2 className="tv-h2">Próximos trenes de tu viaje</h2>
            {v.proximos.map((p) => (
              <div key={p.tramo}>
                <h3 className="tv-h3">{p.tramo}</h3>
                <ul className="tv-prox">
                  {p.trenes.map((t) => (
                    <li key={`${t.hora}${t.linea}${t.destino}`}>
                      <span className="fuerte tv-hora">{t.hora}</span>
                      <ChipLinea linea={t.linea} color={t.linea === "C-3" ? "#952585" : t.linea === "C-4" ? "#2C2A86" : "#40474E"} />
                      <span>{t.destino}</span>
                      <TrenAccesible accesible={t.accesible} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="muted" style={{ margin: 0 }}>Fuente: {v.fuente}.</p>
          </div>

          <div className="card tv-bloque">
            <h2 className="tv-h2">Paso por estaciones</h2>
            <ol className="tv-ests">{v.estaciones.map((e, i) => <Estacion key={e.stop_id + e.rol} e={e} n={i + 1} />)}</ol>
          </div>

          <div className="tv-acciones">
            <button className="btn btn-s" type="button" onClick={guardar} disabled={!primero}>Guardar como ruta habitual</button>
            <div role="status">{guardada && <p className="fuerte" style={{ margin: 0 }}>Guardada en «Mis rutas habituales» de este navegador.</p>}</div>
            <PedirAsistencia estacion={v.estaciones.at(-1)?.nombre ?? ""} tren={primero ? `${primero.linea} de las ${primero.sale}` : ""} hora={primero?.sale ?? ""} />
          </div>
        </section>

        <section className="tv-interior" aria-labelledby="tv-int">
          <h2 id="tv-int" className="tv-h2">Ruta dentro de cada estación</h2>
          {conPlano.length === 0 && <p className="card tv-bloque" style={{ margin: 0 }}>No tenemos los niveles de estas estaciones en el piloto.</p>}
          {conPlano.map((e) => <RutaEstacion key={e.stop_id + e.rol} e={e} />)}
        </section>

        <p className="ph-pie tv-pie">{PIE_DEMO} · Ascensores y plano interior supuestos · <Atribucion /></p>
      </main>
    </div>
  );
}
