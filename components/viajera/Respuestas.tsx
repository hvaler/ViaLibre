"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Escenario } from "@/lib/tipos";
import { Icono } from "../Icono";
import { Linea } from "../Linea";
import { Rico } from "../Rico";
import { MarcoMovil, MensajeInfo, Notificacion } from "./MarcoMovil";

/** Minutos desde medianoche de una hora «H:MM». */
const minutos = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return (a ?? 0) * 60 + (b ?? 0);
};

/** Pantalla 5 · las tres respuestas: qué pasa, qué hacer y ¿llegaré? */
export function Respuestas({ v, pie, siguiente, cabecera, pieExtra, facilInicial = false }: { v: Escenario["viajera"]; pie: string; siguiente: string; cabecera?: ReactNode; pieExtra?: ReactNode; facilInicial?: boolean }) {
  const r = v.respuestas;
  const [facil, setFacil] = useState(facilInicial);
  const [aviso, setAviso] = useState(false);
  const [asistencia, setAsistencia] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [mensajeVoz, setMensajeVoz] = useState("");

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const leer = () => {
    const s = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!s || typeof SpeechSynthesisUtterance === "undefined") {
      setMensajeVoz("La lectura en voz alta no está disponible en este navegador.");
      return;
    }
    if (leyendo) {
      s.cancel();
      setLeyendo(false);
      setMensajeVoz("");
      return;
    }
    const u = new SpeechSynthesisUtterance(v.voz);
    u.lang = "es-ES";
    u.onend = () => {
      setLeyendo(false);
      setMensajeVoz("");
    };
    s.cancel();
    s.speak(u);
    setLeyendo(true);
    setMensajeVoz("Leyendo en voz alta las tres respuestas…");
  };

  // Barra «de siempre» proporcional a la duración: misma salida, llegada habitual frente a la de hoy.
  const b = r.barras;
  const sale = b ? minutos(b.hoySale) : 0;
  const ancho = b ? Math.min(100, Math.max(20, Math.round(((minutos(b.habitual) - sale) / Math.max(1, minutos(b.hoyLlega) - sale)) * 100))) : 100;

  return (
    <MarcoMovil titulo="Cercanías · Vía Libre" facil={facil} pie={pie}>
      {cabecera}
      <Notificacion hora={v.notificacion.hora} texto={v.notificacion.texto} />

      <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "4px 2px 0" }}>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.2 }}>
          {v.trayecto.origen} → {v.trayecto.destino}
        </h1>
        <div className="muted fuerte" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Linea id={v.trayecto.linea} />
          <span>
            de las {v.trayecto.sale} · sales a las {v.trayecto.saleDeCasa}
          </span>
        </div>
        <button className="sw" type="button" role="switch" aria-checked={facil} onClick={() => setFacil(!facil)}>
          <span className="trk" aria-hidden="true">
            <i />
          </span>
          <span className="fuerte">Lectura fácil</span>
        </button>
      </div>

      <section className="card ans" aria-labelledby="a1">
        <span className="num" aria-hidden="true">1</span>
        <svg className="pic" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="10" y="6" width="34" height="52" rx="4" />
          <path d="M27 6v52" />
          <path d="M18 22l4-5 4 5M32 17l4 5 4-5" />
          <circle cx="48" cy="46" r="12" fill="#D62D61" stroke="#D62D61" />
          <path d="M43 41l10 10M53 41 43 51" stroke="#FFFFFF" />
        </svg>
        <div>
          <h2 id="a1" className="lbl">1. Qué pasa</h2>
          <p className="big">
            <Rico texto={r.quePasa} />
          </p>
        </div>
      </section>

      <section className="card ans" aria-labelledby="a2">
        <span className="num" aria-hidden="true">2</span>
        <svg className="pic" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="14" cy="50" r="6" />
          <circle cx="50" cy="14" r="6" />
          <path d="M20 50h18a10 10 0 0 0 0-20H26a10 10 0 0 1 0-20h18" />
        </svg>
        <div>
          <h2 id="a2" className="lbl">2. Qué hacer</h2>
          <p className="big">
            <Rico texto={r.queHacer} />
          </p>
        </div>
      </section>

      <section className="card ans" aria-labelledby="a3" style={{ flexDirection: "column" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <span className="num" aria-hidden="true">3</span>
          <svg className="pic" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="32" cy="34" r="24" />
            <path d="M32 20v14l9 6" />
            <path d="M24 4h16" />
          </svg>
          <div>
            <h2 id="a3" className="lbl">3. ¿Llegaré?</h2>
            <p className="big" style={{ fontSize: 26 }}>
              {r.llegare}
            </p>
            <p className="fuerte" style={{ margin: 0 }}>
              {r.retraso}
            </p>
          </div>
        </div>
        {b && (
        <div role="img" aria-label={`Llegada habitual a las ${b.habitual}; con el nuevo camino, a las ${b.hoyLlega}`} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span className="muted">{b.etiquetaHabitual}</span>
            <div className="tl" style={{ width: `${ancho}%`, background: "var(--soft)", color: "var(--tx)" }}>
              {b.habitual}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span className="muted">{b.etiquetaHoy}</span>
            <div className="tl" style={{ width: "100%", background: "#2C2A86", color: "#FFFFFF", justifyContent: "space-between" }}>
              <span>{b.hoySale}</span>
              <span>{b.hoyLlega}</span>
            </div>
          </div>
        </div>
        )}
      </section>

      <div className="fuerte" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icono nombre="hecho" tam={22} grosor={2.6} color="#44846B" />
        {v.confirmacion}
      </div>

      <Link className="btn btn-p" href={siguiente}>
        Entendido
      </Link>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        <button className="btn btn-s" type="button" onClick={leer} aria-pressed={leyendo}>
          <Icono nombre="altavoz" />
          {leyendo ? "Parar" : "Leer en voz alta"}
        </button>
        <button className="btn btn-s" type="button" onClick={() => setAsistencia(true)}>
          <Icono nombre="persona" />
          Pedir asistencia
        </button>
      </div>
      <button className="btn btn-s" type="button" onClick={() => setAviso(!aviso)} aria-expanded={aviso} aria-controls="aviso-oficial">
        <Icono nombre="documento" />
        Ver aviso oficial
      </button>

      <Link className="btn btn-s" href="/tres-personas">
        <Icono nombre="persona" />
        La misma avería para tres personas
      </Link>
      {pieExtra}
      <div aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {mensajeVoz && (
          <p className="card fade" style={{ margin: 0, padding: "14px 16px" }}>
            {mensajeVoz}
          </p>
        )}
        {asistencia && <MensajeInfo texto={v.asistencia} />}
        <div id="aviso-oficial" hidden={!aviso}>
          <div className="card fade" style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="lbl">{v.avisoOficial.titulo}</div>
            <p className="mono">{v.avisoOficial.texto}</p>
            <p className="muted" style={{ margin: 0 }}>
              {v.avisoOficial.nota}
            </p>
          </div>
        </div>
      </div>
    </MarcoMovil>
  );
}
