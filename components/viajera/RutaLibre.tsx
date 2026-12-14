"use client";

import { useEffect, useId, useState } from "react";
import { anadirReciente, CANALES, CLAVE_RECIENTES, CLAVE_RUTAS, guardarLista, leerLista, type Busqueda, type RutaHabitual } from "@/lib/demo/rutas";
import { accionRuta } from "@/app/acciones";
import type { VistaRuta } from "@/lib/servidor/vistas";
import { Icono } from "../Icono";

const FUENTE_PROXIMOS = "Horario GTFS de Renfe (CC BY 4.0)";
import { useDemo } from "../Demo";

/** Ruta sin escalones a cualquier estación del piloto, con la hora del reloj de la demo y las averías de IRIS · simulado. */
export function RutaLibre({ estaciones, origenInicial, destinoInicial }: { estaciones: { stop_id: string; nombre: string }[]; origenInicial: string; destinoInicial: string }) {
  const id = useId();
  const { reloj, averias } = useDemo();
  const [origen, setOrigen] = useState(origenInicial);
  const [destino, setDestino] = useState(destinoInicial);
  const [ruta, setRuta] = useState<VistaRuta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [recientes, setRecientes] = useState<Busqueda[]>([]);
  const [anadida, setAnadida] = useState(false);
  useEffect(() => setRecientes(leerLista<Busqueda>(CLAVE_RECIENTES)), []);
  const nombre = (s: string) => estaciones.find((x) => x.stop_id === s)?.nombre ?? s;
  const anadir = () => {
    if (!ruta?.hay || !ruta.proximos[0]) return;
    const t = ruta.proximos[0];
    const r: RutaHabitual = { origen: nombre(origen), destino: nombre(destino), hora: t.hora, linea: t.linea, canal: CANALES.app };
    guardarLista(CLAVE_RUTAS, [...leerLista<RutaHabitual>(CLAVE_RUTAS), r].slice(-10));
    setAnadida(true);
  };

  const buscar = async () => {
    setOcupado(true); setError(null); setAnadida(false);
    const l = anadirReciente(leerLista<Busqueda>(CLAVE_RECIENTES), { origen, destino, origenNombre: nombre(origen), destinoNombre: nombre(destino) });
    guardarLista(CLAVE_RECIENTES, l); setRecientes(l);
    try {
      const r = await accionRuta({ origen, destino, reloj, averias });
      if (r.ok) setRuta(r.dato); else { setRuta(null); setError(r.error); }
    } catch {
      setError("Sin conexión con el servidor. Vuelve a probar.");
    }
    setOcupado(false);
  };

  return (
    <section className="card" aria-labelledby={`${id}-t`} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 id={`${id}-t`} style={{ margin: 0, fontSize: 21, lineHeight: 1.3 }}>Otra ruta sin escalones</h2>
      <p className="muted" style={{ margin: 0 }}>Entre estaciones del piloto (C-3 y C-4), con la hora del reloj de la demo ({reloj}) y las averías de IRIS · simulado.</p>
      <form style={{ display: "flex", flexDirection: "column", gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); void buscar(); }}>
        <div className="campo">
          <label htmlFor={`${id}-o`}>Desde</label>
          <select id={`${id}-o`} value={origen} onChange={(ev) => setOrigen(ev.target.value)}>
            {estaciones.map((x) => <option key={x.stop_id} value={x.stop_id}>{x.nombre}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={`${id}-d`}>Hasta</label>
          <select id={`${id}-d`} value={destino} onChange={(ev) => setDestino(ev.target.value)}>
            {estaciones.filter((x) => x.stop_id !== origen).map((x) => <option key={x.stop_id} value={x.stop_id}>{x.nombre}</option>)}
          </select>
        </div>
        <button className="btn btn-s" type="submit" disabled={ocupado}>{ocupado ? "Buscando…" : "Buscar ruta sin escalones"}</button>
      </form>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>Recientes</h3>
        {recientes.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Aún no hay búsquedas.</p>
        ) : (
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 8 }}>
            {recientes.map((b) => (
              <li key={`${b.origen}-${b.destino}`}>
                <button className="btn btn-s btn-sm" type="button" onClick={() => { setOrigen(b.origen); setDestino(b.destino); }}>{b.origenNombre} → {b.destinoNombre}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {error && <p className="fuerte" style={{ margin: 0 }}>✗ {error}</p>}
        {ruta && !ruta.hay && <p className="fuerte" style={{ margin: 0 }}>✗ {ruta.texto}</p>}
        {ruta && ruta.hay && (
          <>
            <p className="fuerte" style={{ margin: 0 }}>{ruta.tren}{ruta.llegada ? ` · llegas a las ${ruta.llegada}` : ""}</p>
            <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 4 }}>
              {ruta.pasos.map((p, i) => <li key={i}>{p}</li>)}
            </ol>
            <p className="muted" style={{ margin: 0 }}>{ruta.texto}</p>
            <button className="btn btn-s" type="button" onClick={anadir} disabled={anadida}>{anadida ? "Añadida a «Mis rutas habituales»" : "Añadir a mis rutas habituales"}</button>
          </>
        )}
        {ruta && ruta.proximos.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <h3 style={{ margin: "6px 0 0", fontSize: 18 }}>Próximos trenes</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
              {ruta.proximos.map((t) => (
                <li key={`${t.linea}-${t.hora}`} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Icono nombre={t.accesible ? "hecho" : "alerta"} tam={20} />
                  <span><span className="fuerte">{t.hora}</span> · {t.linea} hacia {t.destino} · {t.accesible === true ? "tren accesible" : t.accesible === false ? "tren no accesible" : "accesibilidad sin dato"}</span>
                </li>
              ))}
            </ul>
            <p className="muted" style={{ margin: 0 }}>Desde las {reloj} del lunes 14/12 · {FUENTE_PROXIMOS}</p>
          </div>
        )}
      </div>
    </section>
  );
}
