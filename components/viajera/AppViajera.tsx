"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { accionViajera } from "@/app/acciones";
import { escenarioDemo } from "@/lib/demo/escenarios";
import { altaPorDefecto, NECESIDADES, type Alta as TAlta, type Necesidad, type OpcionesAlta, type VistaViajera } from "@/lib/demo/vista";
import { CANALES, CLAVE_ASISTENCIAS, CLAVE_RUTAS, leerLista, NOTA_CANAL, personasAyudadas, rutasHabituales, type Canal, type RutaHabitual } from "@/lib/demo/rutas";
import { PIE_DEMO } from "../Atribucion";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";
import { Camino } from "./Camino";
import { InterruptorGrande, MarcoMovil } from "./MarcoMovil";
import { Respuestas } from "./Respuestas";
import { Reportar } from "./Reportar";
import { RutaLibre } from "./RutaLibre";
import { ViaLibre } from "./ViaLibre";

const aHHMM = (h: string) => h.padStart(5, "0");
const deHHMM = (h: string) => h.replace(/^0(\d):/, "$1:");

/** Lo que ve la viajera, calculado en el servidor con su alta y la sesión de demo; sin red, la instantánea. */
function useVistaViajera(): { vista: VistaViajera | null; cargando: boolean; aviso: string | null } {
  const { alta, averias, reloj, escenario, instantaneas, registro, cierre } = useDemo();
  const [vista, setVista] = useState<VistaViajera | null>(null);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const clave = useMemo(() => JSON.stringify([alta, averias.map((a) => [a.averia.id, a.cerrada, a.avisos.length]), reloj]), [alta, averias, reloj]);

  useEffect(() => {
    if (!alta) return;
    let vivo = true;
    setCargando(true);
    const guardada = (motivo: string) => {
      const inst = instantaneas[escenario].viajera;
      const e = escenarioDemo(escenario);
      const v = cierre ? inst.cerrada : registro ? inst.avisada : inst.antes;
      const mismaAlta = alta.origen === "37012" && alta.destino === "18000" && alta.sale === "7:55" && alta.perfil === e.perfil;
      setVista(v);
      setAviso(`${motivo} Se muestra la respuesta guardada${mismaAlta ? "" : " del trayecto de la demo (Parla → Atocha, 7:55)"}.`);
    };
    accionViajera({ alta, averias, reloj })
      .then((r) => {
        if (!vivo) return;
        if (r.ok) { setVista(r.dato); setAviso(null); } else guardada(r.error);
      })
      .catch(() => vivo && guardada("Sin conexión con el servidor."))
      .finally(() => vivo && setCargando(false));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  return { vista: alta ? vista : null, cargando, aviso };
}

function Origen({ vista, aviso }: { vista: VistaViajera; aviso: string | null }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <span className="tag">
        <Icono nombre="persona" tam={18} />
        Usuarios ficticios
      </span>
      {aviso ? <span className="sup">Respuesta guardada</span> : <span className="tag">Calculado en directo</span>}
      {aviso && <span className="muted" style={{ flexBasis: "100%" }}>{aviso}</span>}
      {!aviso && vista.origen !== "directo" && <span className="sup">Respuesta guardada</span>}
    </div>
  );
}

const ETIQUETA_NECESIDAD: Record<Necesidad, string> = {
  "sin escalones": "Necesito acceso sin escalones",
  "evito escaleras": "Evito escaleras",
  "avisos por voz": "Avisos por voz",
  "avisos visuales": "Avisos visuales",
  "lectura fácil": "Lectura fácil",
};

/** Pantalla 5 (primera vez) · alta con consentimiento: necesidad, trayecto, tren y hora de salida de casa. */
function Alta({ opciones }: { opciones: OpcionesAlta }) {
  const { escenario, guardarAlta } = useDemo();
  const e = escenarioDemo(escenario);
  const [necesidades, setNecesidades] = useState<Necesidad[]>([e.perfil]);
  const perfil: TAlta["perfil"] | null = necesidades.includes("sin escalones") ? "sin escalones" : necesidades.includes("evito escaleras") ? "evito escaleras" : null;
  const marcar = (x: Necesidad, si: boolean) => setNecesidades((n) => (si ? [...n.filter((y) => y !== x), x] : n.filter((y) => y !== x)));
  const [origen, setOrigen] = useState("37012");
  const [destino, setDestino] = useState("18000");
  const trenes = opciones.trenes[`${origen}-${destino}`] ?? [];
  const [tren, setTren] = useState("7:55");
  const [casa, setCasa] = useState("7:45");
  const [acepto, setAcepto] = useState(false);
  const [canal, setCanal] = useState<Canal>("app");
  const elegido = trenes.find((t) => t.sale === tren) ?? trenes[0];
  const nombre = (s: string) => [...opciones.estaciones, ...opciones.destinos].find((x) => x.stop_id === s)?.nombre ?? s;

  const guardar = () => {
    if (!elegido || !acepto || !perfil) return;
    guardarAlta({ perfil, necesidades: NECESIDADES.filter((x) => necesidades.includes(x)), origen, destino, linea: elegido.linea, sale: elegido.sale, sale_de_casa: casa, canal, consentimiento: true });
  };

  return (
    <MarcoMovil titulo="Cercanías · Vía Libre" pie={PIE_DEMO}>
      <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.2 }}>Avísame si mi camino cambia</h1>
      <p style={{ margin: 0 }}>Guarda tu trayecto. Si se para un ascensor de tu camino, te avisamos antes de salir de casa y te damos otro camino.</p>
      <span className="tag" style={{ alignSelf: "flex-start" }}>
        <Icono nombre="persona" tam={18} />
        Usuarios ficticios · solo en esta pestaña
      </span>
      <InterruptorGrande />
      <form className="card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }} onSubmit={(ev) => { ev.preventDefault(); guardar(); }}>
        <fieldset className="campo">
          <legend>Qué necesitas</legend>
          <p id="alta-nec" className="muted" style={{ margin: "4px 0 0" }}>
            Marca todo lo que necesites. Para avisarte, marca «sin escalones» o «evito escaleras».
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }} aria-describedby="alta-nec">
            {NECESIDADES.map((x) => (
              <label key={x} className="opcion">
                <input type="checkbox" name="necesidades" value={x} checked={necesidades.includes(x)} onChange={(ev) => marcar(x, ev.target.checked)} />
                {ETIQUETA_NECESIDAD[x]}
              </label>
            ))}
          </div>
          {!perfil && (
            <p role="status" className="fuerte" style={{ margin: "6px 0 0" }}>
              Marca «Necesito acceso sin escalones» o «Evito escaleras» para que podamos avisarte.
            </p>
          )}
        </fieldset>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="campo">
            <label htmlFor="alta-origen">Desde</label>
            <select id="alta-origen" value={origen} onChange={(ev) => setOrigen(ev.target.value)}>
              {opciones.estaciones.filter((x) => x.stop_id !== destino).map((x) => (
                <option key={x.stop_id} value={x.stop_id}>{x.nombre}</option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="alta-destino">Hasta</label>
            <select id="alta-destino" value={destino} onChange={(ev) => setDestino(ev.target.value)}>
              {opciones.destinos.filter((x) => x.stop_id !== origen).map((x) => (
                <option key={x.stop_id} value={x.stop_id}>{x.nombre}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="campo">
          <label htmlFor="alta-tren">Tu tren</label>
          <select id="alta-tren" value={elegido?.sale ?? ""} onChange={(ev) => setTren(ev.target.value)} aria-describedby="alta-tren-n">
            {trenes.map((t) => (
              <option key={`${t.linea}-${t.sale}`} value={t.sale}>
                {t.linea} · sale {t.sale} · llega {t.llega}{t.accesible ? " · accesible" : " · no consta como accesible"}
              </option>
            ))}
          </select>
          <span id="alta-tren-n" className="muted">Trenes de esta mañana entre {nombre(origen)} y {nombre(destino)}, del horario oficial de Renfe (GTFS).</span>
        </div>
        <div className="campo">
          <label htmlFor="alta-casa">Sales de casa a las</label>
          <input id="alta-casa" type="time" value={aHHMM(casa)} onChange={(ev) => ev.target.value && setCasa(deHHMM(ev.target.value))} />
        </div>
        <fieldset className="campo">
          <legend>¿Por dónde quieres el aviso?</legend>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
            {(Object.keys(CANALES) as Canal[]).map((c) => (
              <label key={c} className="opcion">
                <input type="radio" name="canal" value={c} checked={canal === c} onChange={() => setCanal(c)} aria-describedby="alta-canal-n" />
                {CANALES[c]}
              </label>
            ))}
          </div>
          <p id="alta-canal-n" className="muted" style={{ margin: "4px 0 0" }}>{NOTA_CANAL}</p>
        </fieldset>
        <label className="opcion" style={{ alignItems: "flex-start", fontWeight: 400 }}>
          <input type="checkbox" checked={acepto} onChange={(ev) => setAcepto(ev.target.checked)} style={{ marginTop: 2 }} />
          <span>
            Solo guardamos lo que eliges, tu trayecto y la hora, y solo para avisarte. Puedes borrarlo cuando quieras. En la demo se guarda solo en esta pestaña.
          </span>
        </label>
        <button className="btn btn-p" type="submit" disabled={!acepto || !elegido || !perfil}>
          Guardar mi trayecto
        </button>
      </form>
    </MarcoMovil>
  );
}

function Cargando({ texto }: { texto: string }) {
  return (
    <MarcoMovil titulo="Cercanías · Vía Libre" pie={PIE_DEMO}>
      <p className="card" role="status" style={{ margin: 0, padding: 16 }}>{texto}</p>
    </MarcoMovil>
  );
}

/** Para el CAU y el jurado (enlace «Ver el esquema accesible» de Atocha en 3D): ver la pantalla 6 con el trayecto de demo. */
function VerConMarta() {
  const { guardarAlta, escenario } = useDemo();
  return (
    <button className="btn btn-s" type="button" onClick={() => guardarAlta(altaPorDefecto(escenarioDemo(escenario).perfil))}>
      Ver con el trayecto de Marta (usuaria ficticia)
    </button>
  );
}

/** «Mis rutas habituales»: los trayectos guardados de la demo, con origen, destino, hora y canal. */
function MisRutas({ opciones }: { opciones: OpcionesAlta }) {
  const { alta, averias } = useDemo();
  const nombre = (s: string) => [...opciones.estaciones, ...opciones.destinos].find((x) => x.stop_id === s)?.nombre ?? s;
  const [extra, setExtra] = useState<RutaHabitual[]>([]);
  const [asistencias, setAsistencias] = useState(0);
  useEffect(() => {
    setExtra(leerLista<RutaHabitual>(CLAVE_RUTAS));
    const leer = () => setAsistencias(leerLista<string>(CLAVE_ASISTENCIAS).length);
    leer();
    window.addEventListener("vl-ayuda", leer);
    return () => window.removeEventListener("vl-ayuda", leer);
  }, []);
  const rutas = [...rutasHabituales([alta], nombre), ...extra];
  const n = personasAyudadas(averias, asistencias);
  return (
    <>
    <p className="card fuerte" style={{ margin: 0, padding: "12px 16px", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <span>Hoy Vía Libre ha ayudado a {n} {n === 1 ? "persona" : "personas"}</span>
      <span className="sup">simulado</span>
    </p>
    {rutas.length > 0 && <section className="card" aria-labelledby="mis-rutas-t" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <h2 id="mis-rutas-t" style={{ margin: 0, fontSize: 20 }}>Mis rutas habituales</h2>
        <span className="tag"><Icono nombre="persona" tam={18} />Usuarios ficticios</span>
      </div>
      <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
        {rutas.map((r, i) => (
          <li key={i}>
            <span className="fuerte">{r.origen} → {r.destino}</span> · {r.linea} de las {r.hora} · Aviso: {r.canal}
          </li>
        ))}
      </ul>
    </section>}
    </>
  );
}

function Borrar() {
  const { guardarAlta } = useDemo();
  return (
    <button className="btn btn-s" type="button" onClick={() => guardarAlta(null)}>
      Cambiar o borrar mi trayecto
    </button>
  );
}

/** Pantallas 5–7 de la viajera, enganchadas a la lógica real. */
export function AppViajera({ pantalla, opciones, estacionesRuta, elementos }: { pantalla: "respuestas" | "camino" | "via-libre"; opciones: OpcionesAlta; estacionesRuta?: { stop_id: string; nombre: string }[]; elementos?: Record<string, string[]> }) {
  const { alta, escenario, registro } = useDemo();
  const { vista, cargando, aviso } = useVistaViajera();
  const e = escenarioDemo(escenario);

  if (!alta) {
    if (pantalla === "respuestas") return <Alta key={escenario} opciones={opciones} />;
    return (
      <MarcoMovil titulo="Cercanías · Vía Libre" pie={PIE_DEMO}>
        <p style={{ margin: 0, fontSize: 20 }}>Primero, guarda tu trayecto.</p>
        <Link className="btn btn-p" href="/">Guardar mi trayecto</Link>
        {pantalla === "camino" && <VerConMarta />}
      </MarcoMovil>
    );
  }
  if (!vista) return <Cargando texto={cargando ? "Calculando tu camino con el horario de hoy…" : "Preparando tu trayecto…"} />;
  const cab = <Origen vista={vista} aviso={aviso} />;

  if (pantalla === "via-libre" || (pantalla === "respuestas" && vista.estado === "via_libre")) {
    if (!vista.viajera.viaLibre.titulo) {
      return (
        <MarcoMovil titulo="Cercanías · Vía Libre" pie={PIE_DEMO}>
          {cab}
          <p style={{ margin: 0, fontSize: 20 }}>Todavía no hay ninguna avería cerrada de tu camino.</p>
          <Link className="btn btn-p" href="/cau?paso=4">Ir al cierre en el centro de control</Link>
        </MarcoMovil>
      );
    }
    return <ViaLibre v={vista.viajera.viaLibre} pie={PIE_DEMO} resultados="/cau/resultados" inicio="/cau" cabecera={cab} />;
  }

  if (pantalla === "camino") {
    return <Camino vista={vista} volver="/" siguiente="/cau?paso=4" textoSiguiente={`Seguir la demo: el centro de control a las ${e.cierre.hora}`} pie={PIE_DEMO} cabecera={cab} extra={estacionesRuta && alta ? <><RutaLibre estaciones={estacionesRuta} origenInicial={alta.origen} destinoInicial={alta.destino} />{elementos && <Reportar estaciones={estacionesRuta} elementos={elementos} estacionInicial={alta.destino} />}</> : null} />;
  }

  if (vista.estado === "sin_avisos") {
    const t = vista.viajera.trayecto;
    return (
      <MarcoMovil titulo="Cercanías · Vía Libre" pie={PIE_DEMO}>
        {cab}
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.2 }}>
          {t.origen} → {t.destino}
        </h1>
        <p className="muted fuerte" style={{ margin: 0 }}>
          {t.linea} de las {t.sale} · sales a las {t.saleDeCasa}
        </p>
        <section className="card borde-ok" style={{ padding: 18, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <Icono nombre="hecho" tam={30} grosor={2.4} color="#44846B" style={{ flex: "none" }} />
          <div>
            <h2 style={{ margin: 0, fontSize: 22 }}>Sin avisos para tu trayecto</h2>
            <p style={{ margin: "4px 0 0" }}>
              {vista.proximo ? `Hay una avería en tu camino: te avisaremos a las ${vista.proximo}, antes de salir de casa.` : "Si se para un ascensor de tu camino, te avisamos antes de salir de casa."}
            </p>
          </div>
        </section>
        {!registro && (
          <Link className="btn btn-p" href="/cau">
            Seguir la demo: el aviso al centro de control
          </Link>
        )}
        <MisRutas opciones={opciones} />
        <Borrar />
      </MarcoMovil>
    );
  }

  return <Respuestas v={vista.viajera} pie={PIE_DEMO} siguiente="/camino" cabecera={cab} pieExtra={<><MisRutas opciones={opciones} /><Borrar /></>} facilInicial={Boolean(alta?.necesidades?.includes("lectura fácil"))} />;
}
