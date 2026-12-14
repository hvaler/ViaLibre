"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Escenario } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { MarcoMovil, Notificacion } from "./MarcoMovil";

/** Pantalla 7 · «Vía libre»: el ascensor vuelve a funcionar. Verde solo en borde e icono. */
export function ViaLibre({ v, pie, resultados, inicio, cabecera }: { v: Escenario["viajera"]["viaLibre"]; pie: string; resultados: string; inicio: string; cabecera?: ReactNode }) {
  const { reiniciar } = useDemo();
  return (
    <MarcoMovil titulo="Cercanías · Vía Libre" pie={pie}>
      {cabecera}
      <Notificacion hora={v.hora} texto={v.notificacion} />
      <section className="vialibre pop" aria-labelledby="vl-t">
        <svg width="72" height="72" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="21" stroke="#44846B" strokeWidth="4" />
          <path className="chk" d="M14 25l7 7 13-15" stroke="#44846B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="fuerte" style={{ color: "#40474E" }}>
          {v.etiqueta}
        </div>
        <h1 id="vl-t" style={{ margin: 0, fontSize: 30, lineHeight: 1.2, letterSpacing: "-.01em" }}>
          {v.titulo}
        </h1>
        <p style={{ margin: 0, fontSize: 22, fontWeight: 700, lineHeight: 1.35 }}>{v.texto}</p>
      </section>
      <div className="fuerte" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icono nombre="hecho" tam={22} grosor={2.6} color="#44846B" />
        {v.confirmacion}
      </div>
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        <Link className="btn btn-p" href={resultados}>
          Ver los resultados
        </Link>
        <Link className="btn btn-s" href={inicio} onClick={reiniciar}>
          Volver al inicio de la demo
        </Link>
      </div>
    </MarcoMovil>
  );
}
