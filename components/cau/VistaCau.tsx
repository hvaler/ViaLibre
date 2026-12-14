"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Escenario } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Cierre } from "./Cierre";
import { Clasificacion } from "./Clasificacion";
import { Llamada } from "./Llamada";
import { MarcoCau } from "./MarcoCau";
import { Progreso, type EstadoEtapa } from "./Progreso";
import { Viajeros } from "./Viajeros";

export type PasoCau = 1 | 2 | 3 | 4;
const TITULOS: Record<PasoCau, string> = { 1: "Llamada", 2: "Clasificación", 3: "Viajeros afectados", 4: "Averías abiertas y cierre" };
export const rutaPaso = (p: PasoCau) => (p === 1 ? "/cau" : `/cau?paso=${p}`);

/** Pantallas 1–4 del CAU como pasos de una misma vista, con el reloj de demo. */
export function VistaCau({ e, paso }: { e: Escenario; paso: PasoCau }) {
  const { registrada, cerrada, reiniciar } = useDemo();
  const router = useRouter();

  useEffect(() => {
    document.title = `Vía Libre · CAU · ${TITULOS[paso]}`;
  }, [paso]);

  const estados: EstadoEtapa[] =
    paso === 1
      ? ["ahora", "pendiente", "pendiente", "pendiente", "pendiente"]
      : paso === 2
        ? ["hecha", "ahora", registrada ? "hecha" : "pendiente", "pendiente", "pendiente"]
        : paso === 3
          ? ["hecha", "hecha", "hecha", "ahora", "pendiente"]
          : ["hecha", "hecha", "hecha", "hecha", cerrada ? "hecha" : "ahora"];

  // Reloj de demo: 7:38 → 7:41 (registro) → 7:42 (aviso) → 11:20 (cierre).
  const hito = (p: number) => e.reloj.find((h) => h.paso === p);
  const hora = paso === 2 && !registrada ? hito(1)?.hora : hito(paso)?.hora;
  const bloqueado = paso === 2 && !registrada;
  const avanzar = () => {
    if (paso === 4) {
      reiniciar();
      router.push(rutaPaso(1));
    } else if (!bloqueado) {
      router.push(rutaPaso((paso + 1) as PasoCau));
    }
  };

  return (
    <MarcoCau pie={e.pie}>
      <nav aria-label="Progreso y reloj de la demo" className="progreso">
        <div className="progreso-in">
          <Progreso estados={estados} />
          <div className="reloj">
            <span className="muted fuerte">Reloj de demo</span>
            <span className="reloj-h" aria-live="polite">
              <Icono nombre="reloj" tam={18} style={{ verticalAlign: -2, marginRight: 6 }} />
              {hora ?? "[por confirmar]"}
            </span>
            <button className="btn btn-s btn-sm" type="button" onClick={avanzar} disabled={bloqueado} aria-describedby={bloqueado ? "reloj-motivo" : undefined}>
              {paso === 4 ? "Reiniciar la demo" : "Avanzar"}
            </button>
            {bloqueado && (
              <span id="reloj-motivo" className="sr">
                Para avanzar, responde la pregunta y registra la avería.
              </span>
            )}
          </div>
        </div>
      </nav>
      {paso === 1 && <Llamada llamada={e.llamada} siguiente={rutaPaso(2)} />}
      {paso === 2 && <Clasificacion averia={e.averia} llamada={e.llamada} siguiente={rutaPaso(3)} />}
      {paso === 3 && <Viajeros viajeros={e.viajeros} ci={e.averia.ci} siguiente="/" />}
      {paso === 4 && <Cierre e={e} siguiente="/via-libre" />}
    </MarcoCau>
  );
}
