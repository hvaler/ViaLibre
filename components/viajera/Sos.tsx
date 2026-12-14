"use client";

import { useRef, useState } from "react";
import { PedirAsistencia } from "./PedirAsistencia";

/** Botón «SOS» de la viajera: diálogo modal (foco atrapado, Escape cierra) con el 112 real y dos opciones simuladas. */
export function Sos() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [avisado, setAvisado] = useState(false);
  const abrir = () => { setAvisado(false); dialogo.current?.showModal(); };
  const cerrar = () => dialogo.current?.close();
  return (
    <>
      <button type="button" className="sos-btn" onClick={abrir} aria-haspopup="dialog">SOS</button>
      <dialog ref={dialogo} className="sos-dlg" aria-labelledby="sos-t" aria-describedby="sos-d">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 id="sos-t" style={{ margin: 0, fontSize: 22 }}>Ayuda ahora</h2>
          <p id="sos-d" className="fuerte" style={{ margin: 0 }}>Si es una emergencia, llama al 112.</p>
          <a className="btn btn-p" href="tel:112">Llamar al 112</a>
          <button className="btn btn-s" type="button" onClick={() => setAvisado(true)}>Avisar al personal de la estación · simulado</button>
          <div role="status">{avisado && <p className="fuerte" style={{ margin: 0 }}>Aviso enviado al personal de la estación · simulado. No se ha enviado a nadie de verdad.</p>}</div>
          <PedirAsistencia estacion="" tren="" hora="" etiqueta="Solicitar asistencia Renfe Atendo" />
          <button className="btn btn-s" type="button" onClick={cerrar}>Cerrar</button>
        </div>
      </dialog>
    </>
  );
}
