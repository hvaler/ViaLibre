"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Atribucion } from "../Atribucion";
import { useDemo } from "../Demo";

const secciones = [
  { href: "/cau", texto: "Avería en curso" },
  { href: "/cau/resultados", texto: "Resultados" },
  { href: "/cau/escala", texto: "Cómo escala" },
  { href: "/tres-personas", texto: "Tres personas" },
];

/** Cabecera, contenido y pie comunes a las pantallas del CAU (escritorio). */
export function MarcoCau({ pie, children }: { pie: string; children: ReactNode }) {
  const { oscuro, cambiarOscuro } = useDemo();
  const ruta = usePathname();
  return (
    <div className={oscuro ? "vl dark" : "vl"}>
      <header className="hd">
        <div className="hd-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/renfe-blanco.png" alt="Renfe" width={83} height={32} />
          <div className="hd-tit">Vía Libre · Centro de control · Núcleo Madrid</div>
          <nav aria-label="Secciones" className="hd-nav">
            {secciones.map((s) => (
              <Link key={s.href} className="navl" href={s.href} aria-current={ruta === s.href ? "page" : undefined}>
                {s.texto}
              </Link>
            ))}
            {/* Página estática (public/atocha-3d): enlace normal, no navegación de Next */}
            <a className="navl" href="/atocha-3d">
              Atocha en 3D
            </a>
            <button className="navl" type="button" onClick={cambiarOscuro} aria-pressed={oscuro}>
              {oscuro ? "Modo claro" : "Modo oscuro"}
            </button>
          </nav>
        </div>
      </header>
      {children}
      <footer className="pie">
        <p>
          {pie} · <Atribucion />
        </p>
      </footer>
    </div>
  );
}
