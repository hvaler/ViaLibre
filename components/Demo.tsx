"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { accionCerrar, accionClasificar, accionRegistrar } from "@/app/acciones";
import { escenarioDemo, type IdEscenario } from "@/lib/demo/escenarios";
import { altaPorDefecto, type Alta, type AveriaDemo, type Instantanea, type VistaCierre, type VistaClasificacion, type VistaRegistro } from "@/lib/demo/vista";
import type { Linea } from "@/lib/tipos";

/**
 * Estado de la sesión de demo, en la pestaña (sessionStorage): escenario, reloj simulado, la llamada, lo que
 * propone el modelo, lo que decide el operador, las averías de IRIS · simulado y el alta de la viajera.
 * Las acciones del servidor hacen el trabajo; si fallan la red o la API, se usa la instantánea calculada con la
 * respuesta guardada del modelo y se dice («Respuesta guardada»).
 */
export type Respuesta = "no" | "si" | null;

interface EstadoDemo {
  oscuro: boolean;
  sesion: string;
  escenario: IdEscenario;
  reloj: string;
  transcripcion: string;
  clasificacion: VistaClasificacion | null;
  respuestas: Record<string, string>;
  registro: VistaRegistro | null;
  averias: AveriaDemo[];
  alta: Alta | null;
  cierreClasificacion: VistaClasificacion | null;
  cierre: VistaCierre | null;
  /** Aviso de la última acción que no pudo usar el servidor. */
  aviso: string | null;
}

type Ocupado = "clasificar" | "registrar" | "cierre" | "cerrar" | null;

interface Demo extends EstadoDemo {
  /** «Texto grande y contraste alto» de la viajera (se recuerda en localStorage). */
  grande: boolean;
  cambiarGrande: () => void;
  lineas: Linea[];
  instantaneas: Record<IdEscenario, Instantanea>;
  ocupado: Ocupado;
  error: string | null;
  /** Respuesta a «¿hay alguien dentro?»: la de la llamada o la del operador. */
  personas: Respuesta;
  /** Todo resuelto y sin errores: se puede registrar. */
  puedeRegistrar: boolean;
  registrada: boolean;
  cerrada: boolean;
  cambiarOscuro: () => void;
  elegirEscenario: (id: IdEscenario) => void;
  cambiarTranscripcion: (t: string) => void;
  ponerReloj: (h: string) => void;
  clasificar: () => Promise<boolean>;
  responder: (campo: string, valor: string | null) => void;
  registrar: () => Promise<boolean>;
  clasificarCierre: () => Promise<boolean>;
  cerrar: () => Promise<boolean>;
  guardarAlta: (a: Alta | null) => void;
  reiniciar: () => void;
}

const Ctx = createContext<Demo | null>(null);
const CLAVE = "vl-demo-m3";
const CLAVE_TEMA = "vl-oscuro";
const CLAVE_GRANDE = "vl-grande";

const nuevaSesion = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now().toString(36)}`).toLowerCase();

function inicial(id: IdEscenario, previas: AveriaDemo[], oscuro = false, alta: Alta | null = null): EstadoDemo {
  const e = escenarioDemo(id);
  return {
    oscuro, sesion: nuevaSesion(), escenario: id, reloj: e.reloj[0]!.hora, transcripcion: e.llamada.texto, clasificacion: null, respuestas: {},
    registro: null, averias: previas, alta, cierreClasificacion: null, cierre: null, aviso: null,
  };
}

const minutos = (h: string) => { const [a, b] = h.split(":").map(Number); return (a ?? 0) * 60 + (b ?? 0); };

export function DemoProvider({ lineas, instantaneas, children }: { lineas: Linea[]; instantaneas: Record<IdEscenario, Instantanea>; children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoDemo>(() => inicial("A", instantaneas.A.previas));
  const [grande, setGrande] = useState(false);
  useEffect(() => {
    try {
      setGrande(localStorage.getItem(CLAVE_GRANDE) === "1");
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
  }, []);
  const cambiarGrande = useCallback(() => setGrande((g) => {
    try {
      localStorage.setItem(CLAVE_GRANDE, g ? "0" : "1");
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
    return !g;
  }), []);
  const [ocupado, setOcupado] = useState<Ocupado>(null);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const ref = useRef(estado);
  ref.current = estado;

  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem(CLAVE);
      const oscuro = localStorage.getItem(CLAVE_TEMA) === "1";
      const previo = guardado ? (JSON.parse(guardado) as Partial<EstadoDemo>) : {};
      setEstado((e) => ({ ...e, ...previo, oscuro }));
    } catch {
      /* sin almacenamiento: la demo funciona igual, sin recordar */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (listo) {
      try {
        const { oscuro, ...resto } = estado;
        sessionStorage.setItem(CLAVE, JSON.stringify(resto));
        localStorage.setItem(CLAVE_TEMA, oscuro ? "1" : "0");
      } catch {
        /* idem */
      }
    }
    document.body.classList.toggle("oscuro", estado.oscuro);
    document.documentElement.style.colorScheme = estado.oscuro ? "dark" : "light";
  }, [estado, listo]);

  const esc = escenarioDemo(estado.escenario);
  const inst = instantaneas[estado.escenario];
  const delEscenario = (t: string) => t.trim() === esc.llamada.texto.trim();

  const cambiarOscuro = useCallback(() => setEstado((e) => ({ ...e, oscuro: !e.oscuro })), []);
  const elegirEscenario = useCallback((id: IdEscenario) => {
    setError(null);
    setEstado((e) => inicial(id, instantaneas[id].previas, e.oscuro, null));
  }, [instantaneas]);
  const reiniciar = useCallback(() => {
    setError(null);
    setEstado((e) => inicial(e.escenario, instantaneas[e.escenario].previas, e.oscuro, e.alta));
  }, [instantaneas]);
  const cambiarTranscripcion = useCallback((t: string) => setEstado((e) => ({ ...e, transcripcion: t, clasificacion: null, respuestas: {} })), []);
  const ponerReloj = useCallback((h: string) => setEstado((e) => (e.reloj === h ? e : { ...e, reloj: h })), []);
  const responder = useCallback((campo: string, valor: string | null) => setEstado((e) => {
    const r = { ...e.respuestas };
    if (valor === null) delete r[campo]; else r[campo] = valor;
    return { ...e, respuestas: r };
  }), []);
  const guardarAlta = useCallback((a: Alta | null) => setEstado((e) => ({ ...e, alta: a })), []);

  const clasificar = useCallback(async () => {
    const e = ref.current;
    setOcupado("clasificar");
    setError(null);
    let vista: VistaClasificacion | null = null;
    let aviso: string | null = null;
    try {
      const r = await accionClasificar({ transcripcion: e.transcripcion, averias: e.averias, hora: escenarioDemo(e.escenario).llamada.hora });
      if (r.ok) vista = r.dato;
      else if (delEscenario(e.transcripcion)) { vista = inst.clasificacion; aviso = `${r.error} Se usa la respuesta guardada.`; }
      else setError(r.error);
    } catch {
      if (delEscenario(e.transcripcion)) { vista = inst.clasificacion; aviso = "Sin conexión con el servidor: se usa la respuesta guardada del modelo."; }
      else setError("Sin conexión con el servidor. Vuelve a probar o usa el aviso del escenario.");
    }
    if (vista) setEstado((x) => ({ ...x, clasificacion: vista, respuestas: {}, aviso }));
    setOcupado(null);
    return Boolean(vista);
  }, [inst, delEscenario]);

  const personasDe = (e: EstadoDemo): Respuesta => {
    const c = e.clasificacion;
    if (!c) return null;
    const r = e.respuestas.personas_dentro ?? c.prioridad.dicho;
    return r === "si" || r === "no" ? r : null;
  };

  const registrar = useCallback(async () => {
    const e = ref.current;
    const c = e.clasificacion;
    if (!c?.registrable) return false;
    setOcupado("registrar");
    setError(null);
    const hora = esc.reloj[1]!.hora;
    const horaVista = esc.reloj[2]!.hora;
    let vista: VistaRegistro | null = null;
    let aviso: string | null = null;
    const elementoElegido = e.respuestas.elemento && c.preguntas.some((p) => p.campo === "elemento") ? e.respuestas.elemento : c.registrable.elemento;
    try {
      const r = await accionRegistrar({
        sesion: e.sesion, ...c.registrable, elemento: elementoElegido, personas_dentro: personasDe(e) ?? "no_dicho",
        hora, horaVista, averias: e.averias, alta: e.alta ?? altaPorDefecto(escenarioDemo(e.escenario).perfil),
      });
      if (r.ok) vista = r.dato;
      else if (delEscenario(e.transcripcion)) { vista = inst.registro; aviso = `${r.error} Registro mostrado con la respuesta guardada.`; }
      else setError(r.error);
    } catch {
      if (delEscenario(e.transcripcion)) { vista = inst.registro; aviso = "Sin conexión con el servidor: registro mostrado con la respuesta guardada."; }
      else setError("Sin conexión con el servidor: no se ha registrado nada. Vuelve a probar.");
    }
    if (vista) {
      const v = vista;
      setEstado((x) => ({ ...x, registro: v, averias: [...x.averias.filter((a) => a.averia.id !== v.demo.averia.id), v.demo], reloj: hora, aviso }));
    }
    setOcupado(null);
    return Boolean(vista);
  }, [esc, inst, delEscenario]);

  const clasificarCierre = useCallback(async () => {
    const e = ref.current;
    setOcupado("cierre");
    setError(null);
    let vista: VistaClasificacion | null = null;
    let aviso: string | null = null;
    try {
      const r = await accionClasificar({ transcripcion: esc.cierre.texto, averias: e.averias });
      if (r.ok) vista = r.dato;
      else { vista = inst.cierreClasificacion; aviso = `${r.error} Se usa la respuesta guardada.`; }
    } catch {
      vista = inst.cierreClasificacion;
      aviso = "Sin conexión con el servidor: se usa la respuesta guardada del modelo.";
    }
    // La respuesta guardada apunta a la avería de la instantánea: se traduce a la de esta sesión.
    if (vista.cierre && !e.averias.some((a) => a.averia.id === vista!.cierre!.averia_id) && e.registro) {
      vista = { ...vista, cierre: { ...vista.cierre, averia_id: e.registro.demo.averia.id } };
    }
    setEstado((x) => ({ ...x, cierreClasificacion: vista, aviso }));
    setOcupado(null);
    return true;
  }, [esc, inst]);

  const cerrar = useCallback(async () => {
    const e = ref.current;
    const id = e.cierreClasificacion?.cierre?.averia_id;
    const demo = e.averias.find((a) => a.averia.id === id);
    if (!demo) { setError("No hay ninguna avería abierta que cerrar con este aviso."); return false; }
    setOcupado("cerrar");
    setError(null);
    const hora = esc.cierre.hora;
    let vista: VistaCierre | null = null;
    let aviso: string | null = null;
    try {
      const r = await accionCerrar({ sesion: e.sesion, demo, hora });
      if (r.ok) vista = r.dato;
      else { vista = { ...inst.cierre, id: demo.averia.id, avisados: demo.avisos.length }; aviso = `${r.error} Cierre mostrado con la respuesta guardada.`; }
    } catch {
      vista = { ...inst.cierre, id: demo.averia.id, avisados: demo.avisos.length };
      aviso = "Sin conexión con el servidor: cierre mostrado con la respuesta guardada.";
    }
    const v = vista;
    setEstado((x) => ({ ...x, cierre: v, averias: x.averias.map((a) => (a.averia.id === v.id ? { ...a, cerrada: hora } : a)), reloj: hora, aviso }));
    setOcupado(null);
    return true;
  }, [esc, inst]);

  const valor = useMemo<Demo>(() => {
    const c = estado.clasificacion;
    const personas = personasDe(estado);
    const pendientes = c ? c.preguntas.filter((p) => !(p.campo in estado.respuestas)) : [];
    const bloquea = c ? c.preguntas.some((p) => p.opciones.find((o) => o.valor === estado.respuestas[p.campo])?.bloquea) : false;
    return {
      ...estado, grande, cambiarGrande, lineas, instantaneas, ocupado, error, personas,
      puedeRegistrar: Boolean(c?.registrable) && pendientes.length === 0 && !bloquea && !estado.registro,
      registrada: Boolean(estado.registro),
      cerrada: Boolean(estado.cierre),
      cambiarOscuro, elegirEscenario, cambiarTranscripcion, ponerReloj, clasificar, responder, registrar, clasificarCierre, cerrar, guardarAlta, reiniciar,
    };
  }, [estado, grande, cambiarGrande, lineas, instantaneas, ocupado, error, cambiarOscuro, elegirEscenario, cambiarTranscripcion, ponerReloj, clasificar, responder, registrar, clasificarCierre, cerrar, guardarAlta, reiniciar]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo(): Demo {
  const d = useContext(Ctx);
  if (!d) throw new Error("useDemo fuera de DemoProvider");
  return d;
}

/** ¿Ha llegado ya el reloj de la demo a esta hora? */
export const yaEs = (reloj: string, h: string) => minutos(reloj) >= minutos(h);
