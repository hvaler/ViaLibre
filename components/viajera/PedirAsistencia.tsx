"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ACUSE_ATENDO, comprobarSolicitud, PUNTOS_ENCUENTRO, resumenSolicitud, TIPOS_AYUDA, type PuntoEncuentro, type SolicitudAsistencia, type TipoAyuda } from "@/lib/reglas/asistencia";
import { CLAVE_ASISTENCIAS, guardarLista, leerLista } from "@/lib/demo/rutas";
import { Icono } from "../Icono";

/** Botón «Pedir asistencia» y formulario para Renfe Atendo · simulado: no se envía nada ni se promete la asistencia. */
export function PedirAsistencia({ estacion, tren, hora, etiqueta = "Pedir asistencia", principal = false }: { estacion: string; tren: string; hora: string; etiqueta?: string; principal?: boolean }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [enviada, setEnviada] = useState<SolicitudAsistencia | null>(null);
  const [errores, setErrores] = useState<Partial<Record<keyof SolicitudAsistencia, string>>>({});
  const [s, setS] = useState<SolicitudAsistencia>({ estacion, tipo: TIPOS_AYUDA[0], punto: PUNTOS_ENCUENTRO[0], tren, hora });
  const boton = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primeraVez = useRef(true);

  useEffect(() => {
    if (primeraVez.current) { primeraVez.current = false; return; }
    if (abierto) titulo.current?.focus();
    else boton.current?.focus();
  }, [abierto]);

  const enviar = () => {
    const e = comprobarSolicitud(s);
    setErrores(e);
    if (Object.keys(e).length === 0) {
      setEnviada(s);
      guardarLista(CLAVE_ASISTENCIAS, [...leerLista<string>(CLAVE_ASISTENCIAS), new Date().toISOString()].slice(-50));
      window.dispatchEvent(new Event("vl-ayuda"));
    }
  };
  const cerrar = () => { setAbierto(false); setEnviada(null); setErrores({}); };
  const campo = (k: keyof SolicitudAsistencia) => ({ id: `${id}-${k}`, "aria-invalid": errores[k] ? true : undefined, "aria-describedby": errores[k] ? `${id}-${k}-e` : undefined });
  const error = (k: keyof SolicitudAsistencia) => errores[k] && <span id={`${id}-${k}-e`} className="fuerte">✗ {errores[k]}</span>;

  return (
    <>
      <button ref={boton} className={`btn ${principal ? "btn-p" : "btn-s"}`} type="button" onClick={() => setAbierto(true)} aria-expanded={abierto} aria-controls={`${id}-f`}>
        <Icono nombre="persona" />
        {etiqueta}
      </button>
      {abierto && (
        <section id={`${id}-f`} className="card" aria-labelledby={`${id}-t`} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14, gridColumn: "1 / -1" }}>
          <h2 id={`${id}-t`} ref={titulo} tabIndex={-1} style={{ margin: 0, fontSize: 21, lineHeight: 1.3 }}>
            Solicitar asistencia a Renfe Atendo
          </h2>
          <span className="sup" style={{ alignSelf: "flex-start" }}>Simulado · no se envía a Renfe</span>
          {enviada ? (
            <div role="status" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <p className="fuerte" style={{ margin: 0 }}>{ACUSE_ATENDO}</p>
              <p className="muted" style={{ margin: 0 }}>{resumenSolicitud(enviada)}</p>
            </div>
          ) : (
            <form noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }} onSubmit={(ev) => { ev.preventDefault(); enviar(); }}>
              <div className="campo">
                <label htmlFor={`${id}-estacion`}>Estación</label>
                <input {...campo("estacion")} type="text" value={s.estacion} onChange={(ev) => setS({ ...s, estacion: ev.target.value })} />
                {error("estacion")}
              </div>
              <div className="campo">
                <label htmlFor={`${id}-tipo`}>Tipo de ayuda</label>
                <select {...campo("tipo")} value={s.tipo} onChange={(ev) => setS({ ...s, tipo: ev.target.value as TipoAyuda })}>
                  {TIPOS_AYUDA.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
                {error("tipo")}
              </div>
              <div className="campo">
                <label htmlFor={`${id}-punto`}>Punto de encuentro</label>
                <select {...campo("punto")} value={s.punto} onChange={(ev) => setS({ ...s, punto: ev.target.value as PuntoEncuentro })}>
                  {PUNTOS_ENCUENTRO.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
                {error("punto")}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                <div className="campo">
                  <label htmlFor={`${id}-tren`}>Tren</label>
                  <input {...campo("tren")} type="text" value={s.tren} onChange={(ev) => setS({ ...s, tren: ev.target.value })} />
                  {error("tren")}
                </div>
                <div className="campo">
                  <label htmlFor={`${id}-hora`}>Hora</label>
                  <input {...campo("hora")} type="text" inputMode="numeric" value={s.hora} onChange={(ev) => setS({ ...s, hora: ev.target.value })} />
                  {error("hora")}
                </div>
              </div>
              <p className="muted" style={{ margin: 0 }}>Renfe Atendo confirma si hay personal disponible. Esta solicitud no garantiza la asistencia.</p>
              <button className="btn btn-p" type="submit">Enviar solicitud</button>
            </form>
          )}
          <button className="btn btn-s" type="button" onClick={cerrar}>Cerrar</button>
        </section>
      )}
    </>
  );
}
