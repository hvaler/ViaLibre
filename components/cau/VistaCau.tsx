"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { escenarioDemo, escenariosDemo, type IdEscenario } from "@/lib/demo/escenarios";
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
const TITULOS: Record<PasoCau, string> = { 1: "Aviso del personal", 2: "Clasificación", 3: "Viajeros afectados", 4: "Averías abiertas y cierre" };
export const rutaPaso = (p: PasoCau) => (p === 1 ? "/cau" : `/cau?paso=${p}`);

/** Origen de lo que se ve: el modelo en directo, la respuesta guardada o las reglas. Siempre con texto. */
export function EtiquetaOrigen({ origen, modelo, aviso }: { origen: string; modelo?: string; aviso?: string | null }) {
  const texto = origen === "modelo" ? `Modelo en directo · ${modelo ?? ""}` : origen === "api" ? "API propia · IRIS · simulado" : origen === "reglas" ? "Sin modelo: campos por reglas" : "Respuesta guardada";
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", gap: 4 }}>
      <span className={origen === "modelo" || origen === "api" ? "tag" : "sup"}>
        <Icono nombre={origen === "modelo" || origen === "api" ? "check" : "info"} tam={18} grosor={2.4} />
        {texto}
      </span>
      {aviso && <span className="muted">{aviso}</span>}
    </span>
  );
}

/** Pantallas 1–4 del CAU como pasos de una misma vista, con el reloj simulado y los tres escenarios. */
export function VistaCau({ paso, pie, historiales }: { paso: PasoCau; pie: string; historiales: Record<string, Escenario["historial"]> }) {
  const d = useDemo();
  const { registrada, cerrada, reiniciar, escenario, clasificacion, registro, ponerReloj, clasificar, ocupado } = d;
  const router = useRouter();
  const e = escenarioDemo(escenario);

  useEffect(() => {
    document.title = `Vía Libre · Centro de control · ${TITULOS[paso]}`;
  }, [paso]);

  // Reloj simulado: llamada → registro → avisos → cierre.
  const hora = paso === 1 ? e.reloj[0]!.hora : paso === 2 ? (registrada ? e.reloj[1]!.hora : e.reloj[0]!.hora) : paso === 3 ? e.reloj[2]!.hora : e.reloj[3]!.hora;
  useEffect(() => {
    ponerReloj(hora);
  }, [hora, ponerReloj]);

  const estados: EstadoEtapa[] =
    paso === 1
      ? ["ahora", "pendiente", "pendiente", "pendiente", "pendiente"]
      : paso === 2
        ? ["hecha", "ahora", registrada ? "hecha" : "pendiente", "pendiente", "pendiente"]
        : paso === 3
          ? ["hecha", "hecha", "hecha", "ahora", "pendiente"]
          : ["hecha", "hecha", "hecha", "hecha", cerrada ? "hecha" : "ahora"];

  const bloqueado = (paso === 2 && !registrada) || ocupado !== null;
  const avanzar = async () => {
    if (paso === 4) {
      reiniciar();
      router.push(rutaPaso(1));
    } else if (paso === 1) {
      if (clasificacion || (await clasificar())) router.push(rutaPaso(2));
    } else if (!bloqueado) {
      router.push(rutaPaso((paso + 1) as PasoCau));
    }
  };
  const elegir = (id: IdEscenario) => {
    d.elegirEscenario(id);
    router.push(rutaPaso(1));
  };

  // Sin los pasos anteriores hechos, se dice qué falta (y no se inventa nada).
  const falta = paso === 2 && !clasificacion ? "Primero, revisa el aviso." : (paso === 3 || paso === 4) && !registro ? "Primero, clasifica y registra la avería." : null;

  return (
    <MarcoCau pie={pie}>
      <nav aria-label="Progreso, escenario y reloj de la demo" className="progreso">
        <div className="progreso-in">
          <Progreso estados={estados} />
          <div className="reloj" style={{ flexWrap: "wrap" }}>
            <label className="muted fuerte" htmlFor="escenario">
              Escenario
            </label>
            <select id="escenario" className="sel" value={escenario} onChange={(ev) => elegir(ev.target.value as IdEscenario)}>
              {escenariosDemo.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
            <span className="muted fuerte">Reloj simulado</span>
            <span className="reloj-h" aria-live="polite">
              <Icono nombre="reloj" tam={18} style={{ verticalAlign: -2, marginRight: 6 }} />
              {hora}
            </span>
            <button className="btn btn-s btn-sm" type="button" onClick={avanzar} disabled={bloqueado} aria-describedby={bloqueado ? "reloj-motivo" : undefined}>
              {paso === 4 ? "Reiniciar la demo" : "Avanzar"}
            </button>
            {bloqueado && (
              <span id="reloj-motivo" className="sr">
                {ocupado ? "Espera: hay una acción en curso." : "Para avanzar, responde lo pendiente y registra la avería."}
              </span>
            )}
          </div>
        </div>
      </nav>
      {falta ? (
        <main id="contenido" className="main w960">
          <section className="card" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
            <h1 className="h1">{TITULOS[paso]}</h1>
            <p style={{ margin: 0, fontSize: 20 }}>{falta}</p>
            <Link className="btn btn-p" href={rutaPaso(1)}>
              Ir al aviso
            </Link>
          </section>
        </main>
      ) : (
        <>
          {paso === 1 && <Llamada siguiente={rutaPaso(2)} />}
          {paso === 2 && <Clasificacion siguiente={rutaPaso(3)} />}
          {paso === 3 && registro && <Viajeros viajeros={registro.viajeros} ci={registro.demo.averia.elemento} siguiente="/" origen={registro.origen} aviso={d.aviso} />}
          {paso === 4 && <Cierre historiales={historiales} siguiente="/via-libre" />}
        </>
      )}
    </MarcoCau>
  );
}
