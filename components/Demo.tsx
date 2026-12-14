"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Linea } from "@/lib/tipos";

/**
 * Estado compartido de la demo: modo oscuro y lo que el operador ha decidido (respuesta, registro y cierre).
 * Se guarda en la pestaña (sessionStorage) para que ir y volver entre el CAU y el móvil no lo pierda.
 * Nada de esto sale del navegador: es una maqueta.
 */
export type Respuesta = "no" | "si" | null;

interface EstadoDemo {
  oscuro: boolean;
  respuesta: Respuesta;
  registrada: boolean;
  cerrada: boolean;
}

interface Demo extends EstadoDemo {
  lineas: Linea[];
  cambiarOscuro: () => void;
  responder: (r: Respuesta) => void;
  registrar: () => void;
  cerrar: () => void;
  reiniciar: () => void;
}

const inicial: EstadoDemo = { oscuro: false, respuesta: null, registrada: false, cerrada: false };
const Ctx = createContext<Demo | null>(null);
const CLAVE = "vl-demo";
const CLAVE_TEMA = "vl-oscuro";

export function DemoProvider({ lineas, children }: { lineas: Linea[]; children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoDemo>(inicial);

  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem(CLAVE);
      const oscuro = localStorage.getItem(CLAVE_TEMA) === "1";
      const previo = guardado ? (JSON.parse(guardado) as Partial<EstadoDemo>) : {};
      setEstado((e) => ({ ...e, ...previo, oscuro }));
    } catch {
      /* sin almacenamiento: la demo funciona igual, sin recordar */
    }
  }, []);

  useEffect(() => {
    try {
      const { oscuro, ...resto } = estado;
      sessionStorage.setItem(CLAVE, JSON.stringify(resto));
      localStorage.setItem(CLAVE_TEMA, oscuro ? "1" : "0");
    } catch {
      /* idem */
    }
    document.body.classList.toggle("oscuro", estado.oscuro);
    document.documentElement.style.colorScheme = estado.oscuro ? "dark" : "light";
  }, [estado]);

  const cambiarOscuro = useCallback(() => setEstado((e) => ({ ...e, oscuro: !e.oscuro })), []);
  const responder = useCallback((r: Respuesta) => setEstado((e) => ({ ...e, respuesta: r })), []);
  const registrar = useCallback(() => setEstado((e) => (e.respuesta ? { ...e, registrada: true } : e)), []);
  const cerrar = useCallback(() => setEstado((e) => ({ ...e, cerrada: true })), []);
  const reiniciar = useCallback(() => setEstado((e) => ({ ...inicial, oscuro: e.oscuro })), []);

  const valor = useMemo<Demo>(
    () => ({ ...estado, lineas, cambiarOscuro, responder, registrar, cerrar, reiniciar }),
    [estado, lineas, cambiarOscuro, responder, registrar, cerrar, reiniciar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo(): Demo {
  const d = useContext(Ctx);
  if (!d) throw new Error("useDemo fuera de DemoProvider");
  return d;
}
