"use client";

import { useId, useState } from "react";
import { accionReportar } from "@/app/acciones";
import { TIPOS_FALLO } from "@/lib/reglas/reporte";
import { useDemo } from "../Demo";

type Reporte = { estacion: string; tipo: string; elemento: string; etiqueta: string; verificada: boolean };

/** «Reportar incidencia»: entra en Pulso · simulado, sin datos personales. No cambia ninguna ruta. */
export function Reportar({ estaciones, elementos, estacionInicial }: { estaciones: { stop_id: string; nombre: string }[]; elementos: Record<string, string[]>; estacionInicial: string }) {
  const id = useId();
  const { averias } = useDemo();
  const conModelo = estaciones.filter((e) => elementos[e.stop_id]);
  const [abierto, setAbierto] = useState(false);
  const [stop, setStop] = useState(conModelo.some((e) => e.stop_id === estacionInicial) ? estacionInicial : conModelo[0]?.stop_id ?? "");
  const [tipo, setTipo] = useState<(typeof TIPOS_FALLO)[number]>(TIPOS_FALLO[0]);
  const [elemento, setElemento] = useState("");
  const [texto, setTexto] = useState("");
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [error, setError] = useState<string | null>(null);
  const nombre = (s: string) => estaciones.find((x) => x.stop_id === s)?.nombre ?? s;

  const enviar = async () => {
    setError(null);
    const previos = reportes.filter((r) => r.estacion === nombre(stop) && r.elemento === elemento).length;
    const confirmadaIris = averias.some((a) => a.cerrada === null && a.averia.stop_id === stop && a.averia.elemento === elemento);
    try {
      const r = await accionReportar({ stop_id: stop, tipo, elemento, texto, previos, confirmadaIris });
      if (!r.ok) { setError(r.error); return; }
      setReportes((l) => [{ estacion: nombre(stop), tipo, elemento, ...r.dato }, ...l]);
      setTexto("");
    } catch {
      setError("Sin conexión con el servidor. Vuelve a probar.");
    }
  };

  return (
    <section className="card" aria-labelledby={`${id}-t`} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <h2 id={`${id}-t`} style={{ margin: 0, fontSize: 21 }}>Reportar incidencia</h2>
      <span className="sup" style={{ alignSelf: "flex-start" }}>Pulso · simulado · sin datos personales</span>
      {!abierto ? (
        <button className="btn btn-s" type="button" onClick={() => setAbierto(true)}>Reportar incidencia</button>
      ) : (
        <form style={{ display: "flex", flexDirection: "column", gap: 12 }} onSubmit={(ev) => { ev.preventDefault(); void enviar(); }}>
          <div className="campo">
            <label htmlFor={`${id}-e`}>Estación</label>
            <select id={`${id}-e`} value={stop} onChange={(ev) => { setStop(ev.target.value); setElemento(""); }}>
              {conModelo.map((x) => <option key={x.stop_id} value={x.stop_id}>{x.nombre}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${id}-q`}>Qué falla</label>
            <select id={`${id}-q`} value={tipo} onChange={(ev) => setTipo(ev.target.value as (typeof TIPOS_FALLO)[number])}>
              {TIPOS_FALLO.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${id}-c`}>Cuál</label>
            <select id={`${id}-c`} value={elemento} onChange={(ev) => setElemento(ev.target.value)}>
              <option value="">No lo sé</option>
              {(elementos[stop] ?? []).map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${id}-x`}>Qué pasa (máximo 280 caracteres)</label>
            <textarea id={`${id}-x`} className="area" rows={3} maxLength={280} value={texto} onChange={(ev) => setTexto(ev.target.value)} />
          </div>
          <button className="btn btn-p" type="submit">Enviar a Pulso</button>
        </form>
      )}
      <div aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {error && <p className="fuerte" style={{ margin: 0 }}>✗ {error}</p>}
        {reportes.map((r, i) => (
          <p key={i} className="fuerte" style={{ margin: 0 }}>{r.verificada ? "✓" : "⏳"} {r.etiqueta} · {r.tipo}{r.elemento ? ` ${r.elemento}` : ""} · {r.estacion}</p>
        ))}
        {reportes.length > 0 && <p className="muted" style={{ margin: 0 }}>Lo no confirmado no cambia tu ruta: solo el personal, al confirmarlo en IRIS · simulado, puede cambiarla.</p>}
      </div>
    </section>
  );
}
