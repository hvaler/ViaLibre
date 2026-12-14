"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { TarjetaPersona } from "@/lib/servidor/tresPersonas";
import { Icono } from "../Icono";
import { Linea } from "../Linea";
import { MarcoCau } from "../cau/MarcoCau";

/** Lee un texto con la síntesis de voz del navegador (solo salida: no se usa el micrófono). */
function decir(texto: string): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = "es-ES";
  window.speechSynthesis.speak(u);
  return true;
}

function Datos({ p }: { p: TarjetaPersona }) {
  return (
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
  );
}

function Voz({ p }: { p: TarjetaPersona }) {
  const [i, setI] = useState(0);
  const [mensaje, setMensaje] = useState("");
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const total = p.pasosVoz.length;
  const paso = p.pasosVoz[i] ?? "";
  const escuchar = (n: number) => {
    const texto = `Paso ${n + 1} de ${total}. ${p.pasosVoz[n] ?? ""}`;
    setMensaje(decir(texto) ? "" : "La voz no está disponible en este navegador: el paso está escrito debajo.");
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p className="muted" style={{ margin: 0 }}>
        La app no conoce tu posición dentro de la estación: avanzas tú.
      </p>
      <div className="card" style={{ padding: "12px 14px" }} aria-live="polite">
        <div className="muted fuerte">
          Paso {i + 1} de {total}
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 700 }}>{paso}</p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button className="btn btn-s" type="button" onClick={() => escuchar(i)} style={{ minHeight: 44 }}>
          <Icono nombre="altavoz" />
          Escuchar
        </button>
        <button
          className="btn btn-p"
          type="button"
          style={{ minHeight: 44 }}
          disabled={i >= total - 1}
          onClick={() => {
            const n = Math.min(i + 1, total - 1);
            setI(n);
            escuchar(n);
          }}
        >
          Siguiente paso
        </button>
        {i > 0 && (
          <button className="btn btn-s" type="button" style={{ minHeight: 44 }} onClick={() => setI(0)}>
            Volver al paso 1
          </button>
        )}
      </div>
      {mensaje && (
        <p role="status" style={{ margin: 0 }}>
          {mensaje}
        </p>
      )}
    </div>
  );
}

function AvisoVisual({ p, megafonia }: { p: TarjetaPersona; megafonia: string }) {
  const [estado, setEstado] = useState("");
  const vibrar = () => {
    const ok = typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && navigator.vibrate([200, 100, 200]);
    setEstado(ok ? "El móvil ha vibrado." : "Este dispositivo no vibra: el aviso se ve en pantalla.");
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="card" role="note" style={{ padding: "12px 14px", border: "3px solid var(--tx)", display: "flex", gap: 10, alignItems: "flex-start" }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: "none" }}>
          <rect x="7" y="3" width="10" height="18" rx="2" />
          <path d="M3 8v8M21 8v8M5 10v4M19 10v4" />
        </svg>
        <div>
          <div className="fuerte">Aviso con vibración</div>
          <p style={{ margin: "2px 0 0", fontSize: 18, fontWeight: 700 }}>{p.pasos[0]}</p>
        </div>
      </div>
      <div className="card" style={{ padding: "12px 14px" }}>
        <div className="fuerte" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Icono nombre="altavoz" tam={20} />
          Megafonía
        </div>
        <p style={{ margin: "2px 0 0", fontSize: 18 }}>«{megafonia}»</p>
      </div>
      <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 6 }}>
        {p.pasos.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <button className="btn btn-s" type="button" onClick={vibrar} style={{ minHeight: 44, alignSelf: "flex-start" }}>
        Probar la vibración
      </button>
      {estado && (
        <p role="status" style={{ margin: 0 }}>
          {estado}
        </p>
      )}
    </div>
  );
}

export function TresPersonas({ tarjetas, megafonia, pie, averia }: { tarjetas: TarjetaPersona[]; megafonia: string; pie: string; averia: string }) {
  return (
    <MarcoCau pie={pie}>
      <main id="contenido" className="main w1200">
        <div>
          <div className="muted fuerte">Usuarios ficticios · IRIS · simulado</div>
          <h1 className="h1 h1-xl">Una avería, tres personas</h1>
          <p style={{ margin: "4px 0 0", fontSize: 20, maxWidth: 820 }}>
            {averia} Cada persona recibe lo que necesita: personas con discapacidad motriz, visual o auditiva, con el mismo plan
            comprobado.
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
          {tarjetas.map((p) => (
            <section key={p.id} className="card" aria-labelledby={`p-${p.id}`} style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <h2 id={`p-${p.id}`} style={{ margin: 0, fontSize: 24 }}>
                  {p.nombre}
                </h2>
                <p className="muted fuerte" style={{ margin: "2px 0 0" }}>
                  {p.necesidad}
                </p>
                <p className="tray" style={{ margin: "6px 0 0" }}>
                  {p.trayecto} <Linea id={p.linea} />
                </p>
              </div>
              <p style={{ margin: 0 }}>{p.queRecibe}</p>

              {p.id === "luis" ? (
                <Voz p={p} />
              ) : p.id === "ana" ? (
                <AvisoVisual p={p} megafonia={megafonia} />
              ) : (
                <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 6 }}>
                  {p.pasos.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              )}

              <div>
                <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Datos que usamos</h3>
                <Datos p={p} />
              </div>
              <p className="fuerte" style={{ margin: 0 }}>
                {p.comprobado}
              </p>
            </section>
          ))}
        </div>
        <p>
          <Link className="btn btn-s" href="/cau">Volver a la avería en curso</Link>
        </p>
      </main>
    </MarcoCau>
  );
}
