"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Atribucion } from "../Atribucion";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Sos } from "./Sos";

/** Marco de la app Renfe Cercanías: barra superior, cuerpo con desplazamiento y pie de la demo. */
export function MarcoMovil({
  titulo,
  volver,
  facil = false,
  pie,
  children,
}: {
  titulo: string;
  volver?: { href: string; etiqueta: string };
  facil?: boolean;
  pie: string;
  children: ReactNode;
}) {
  const { oscuro: oscuroTema, cambiarOscuro, grande } = useDemo();
  // «Texto grande y contraste alto»: solo texto #0D0F12 sobre blanco, también con el modo oscuro activado.
  const oscuro = oscuroTema && !grande;
  return (
    <div className={oscuro ? "escena dark" : "escena"}>
      <div className={`ph${oscuro ? " dark" : ""}${facil ? " easy" : ""}${grande ? " grande" : ""}`}>
        <div className="bar" style={volver ? { paddingLeft: 8, gap: 8 } : undefined}>
          {volver ? (
            <Link href={volver.href} aria-label={volver.etiqueta} className="ico-btn" style={{ border: 0 }}>
              <Icono nombre="volver" tam={22} grosor={2.4} />
            </Link>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/marca/renfe-blanco.png" alt="Renfe" width={63} height={24} />
          )}
          <div className="bar-tit">{titulo}</div>
          <Sos />
          <button type="button" className="ico-btn" onClick={cambiarOscuro} aria-pressed={oscuro} aria-label="Modo oscuro">
            <Icono nombre="luna" />
          </button>
        </div>
        <main id="contenido" className="ph-cuerpo">
          {children}
          <p className="ph-pie">
            {pie} · <Atribucion />
          </p>
        </main>
      </div>
    </div>
  );
}

/** Interruptor «Texto grande y contraste alto» (junto a «Lectura fácil»): letra base de 20 px, texto #0D0F12 sobre blanco y bordes de 2 px. */
export function InterruptorGrande() {
  const { grande, cambiarGrande } = useDemo();
  return (
    <button className="sw" type="button" role="switch" aria-checked={grande} onClick={cambiarGrande}>
      <span className="trk" aria-hidden="true">
        <i />
      </span>
      <span className="fuerte">Texto grande y contraste alto</span>
    </button>
  );
}

/** Notificación del sistema, tal como llega al móvil. */
export function Notificacion({ hora, texto }: { hora: string; texto: string }) {
  return (
    <div className="card drop noti" role="status">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/renfe-isotipo.png" alt="" width={36} height={36} />
      <div>
        <div className="muted fuerte">Renfe Cercanías · Vía Libre · {hora}</div>
        <div className="fuerte">{texto}</div>
      </div>
    </div>
  );
}

/** Mensaje de «Solicitud enviada…»: borde e icono azules de información, con texto. */
export function MensajeInfo({ texto, tarjeta = true }: { texto: string; tarjeta?: boolean }) {
  return (
    <div className={`${tarjeta ? "card " : ""}fade borde-info`} style={{ padding: "14px 16px", borderRadius: tarjeta ? 16 : 12, display: "flex", gap: 10, alignItems: "flex-start" }}>
      <Icono nombre="info" tam={22} grosor={2.2} className="info-ico" style={{ flex: "none", marginTop: 2 }} />
      <p className="fuerte" style={{ margin: 0 }}>
        {texto}
      </p>
    </div>
  );
}
