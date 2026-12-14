import type { Analisis, FilaEstacion } from "@/app/cau/resultados/esquemas";
import type { Escenario } from "@/lib/tipos";
import { MarcoCau } from "../cau/MarcoCau";
import { Icono } from "../Icono";
import { Rico } from "../Rico";
import { EsquemaSolucion } from "./EsquemaSolucion";
import { Fuente, Pendiente } from "./Fuente";

/** Estaciones del trayecto de la demo en el gráfico (stop_id del GTFS de Renfe → nombre corto). */
const ESTACIONES_DEMO = [
  { stop_id: "18000", nombre: "Atocha" },
  { stop_id: "18101", nombre: "Sol" },
  { stop_id: "37012", nombre: "Parla" },
];
const SERIES = [
  { clave: "Ascensor", nombre: "Ascensor", corto: "Ascensor", color: "var(--b1)" },
  { clave: "Escaleras mecánicas", nombre: "Escaleras mecánicas", corto: "Escaleras", color: "var(--b2)" },
] as const;
const OTRAS = [
  { clave: "Rampa móvil", texto: (n: number) => (n === 1 ? "1 avería de rampa" : `${n} averías de rampa`) },
  { clave: "Plataforma", texto: (n: number) => (n === 1 ? "1 de plataforma" : `${n} de plataforma`) },
  { clave: "Montaambulancia", texto: (n: number) => (n === 1 ? "1 de montaambulancias" : `${n} de montaambulancias`) },
] as const;

const num = (n: number, dec = 0) => n.toLocaleString("es-ES", { maximumFractionDigits: dec, minimumFractionDigits: 0 });
const fechaHora = (iso: string) => {
  const [f, h] = iso.split("T");
  const [, m, d] = (f ?? "").split("-");
  return `${Number(d)}/${Number(m)}, ${(h ?? "").slice(0, 5)}`;
};
const diaMes = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)}/${Number(m)}`;
};

function Grafico({ filas }: { filas: FilaEstacion[] }) {
  const datos = ESTACIONES_DEMO.map((s) => ({ ...s, fila: filas.find((f) => f.stop_id === s.stop_id) })).filter(
    (s): s is typeof s & { fila: FilaEstacion } => !!s.fila,
  );
  if (datos.length === 0) return <Pendiente fichero="ascensores-por-estacion.csv" />;
  const maximo = Math.max(1, ...datos.flatMap((d) => SERIES.map((s) => d.fila[s.clave])));
  // La barra más larga ocupa el 70 % para dejar sitio a su etiqueta.
  const ancho = (n: number) => `${((n / maximo) * 70).toFixed(1)}%`;
  const resumen = datos.map((d) => `${d.nombre}: ${SERIES.map((s) => `${d.fila[s.clave]} de ${s.corto.toLowerCase()}`).join(" y ")}`).join(". ");
  const notas = datos.flatMap((d) =>
    OTRAS.filter((o) => d.fila[o.clave] > 0).map((o) => `${d.nombre} tuvo además ${o.texto(d.fila[o.clave])}.`),
  );
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 20px" }} aria-hidden="true">
        {SERIES.map((s) => (
          <span className="bl" key={s.clave}>
            <span style={{ width: 18, height: 18, borderRadius: 4, background: s.color }} />
            {s.nombre}
          </span>
        ))}
      </div>
      <div role="img" aria-label={`${resumen}.`} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {datos.map((d) => (
          <div className="brow" key={d.stop_id}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{d.nombre}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {SERIES.map((s) => (
                <div className="bl" key={s.clave}>
                  <div className="barra" style={{ width: ancho(d.fila[s.clave]), background: s.color }} />
                  <span>
                    {s.corto} · {d.fila[s.clave]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {notas.length > 0 && (
        <p className="muted" style={{ margin: 0 }}>
          {notas.join(" ")}
        </p>
      )}
      <Fuente texto="incidencias de Renfe, 1–30/11, por estación (ascensores-por-estacion.csv)" />
    </>
  );
}

/** Pantalla 8 · resultados. Las cifras salen de `datos-publicos/` (notebook M2); los textos fijos, del escenario. */
export function Resultados({ e, a }: { e: Escenario; a: Analisis }) {
  const r = e.resultados;
  const s = a.resumen;
  const p = a.prioridad?.cifras_pitch;
  const cp = a.prioridad?.critica_piloto;
  const av = a.avisos;
  const comprobamos = r.hoy.find((h) => h.icono === "escudo");

  return (
    <MarcoCau pie={e.pie}>
      <main id="contenido" className="main w1200">
        <div>
          <div className="muted fuerte">{r.periodo}</div>
          <h1 className="h1 h1-xl">Los resultados</h1>
          {s && (
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Análisis del notebook M2, generado el {fechaHora(s.generado)}.
            </p>
          )}
        </div>

        <h2 style={{ margin: "8px 0 0", fontSize: 26 }}>Cercanías · toda España · noviembre de 2026</h2>
        <div className="kpis">
          {s ? (
            <>
              <section className="card kpi fade">
                <div className="kn">
                  {num(s.elevadores.total)}
                </div>
                <p style={{ margin: 0, fontSize: 18 }}>
                  averías de elevadores en noviembre: <strong>{num(s.elevadores.por_subcategoria["Ascensor"] ?? 0)} de ascensor</strong> y{" "}
                  <strong>{num(s.elevadores.por_subcategoria["Escaleras mecánicas"] ?? 0)} de escaleras</strong>
                </p>
                <Fuente texto={`incidencias de Cercanías de Renfe, noviembre de 2026; ${num(s.incidencias_total)} en total`} />
              </section>
              <section className="card kpi fade">
                <div className="kn">
                  {num(s.duracion_real.ascensor.mediana_h, 1)} h
                </div>
                <p style={{ margin: 0, fontSize: 18 }}>de mediana para reparar un ascensor</p>
                <Fuente texto={`duración real (resuelta − creada) de ${num(s.duracion_real.ascensor.n)} averías de ascensor, sin canceladas`} />
              </section>

              <section className="card kpi fade">
                <div className="kn">
                  {num(Math.round(s.duracion_negocio_cero.pct_0_segundos))} %
                </div>
                <p style={{ margin: 0, fontSize: 18 }}>de incidencias con duración 0 s que duraron horas</p>
                <Fuente
                  texto={`${num(s.duracion_negocio_cero.con_0_segundos)} de ${num(s.duracion_negocio_cero.incidencias)} marcan «Duración del negocio» = 0 s; su duración real tiene una mediana de ${num(s.duracion_negocio_cero.real_mediana_h, 1)} h`}
                />
              </section>
            </>
          ) : (
            <section className="card kpi">
              <Pendiente fichero="resumen.json" />
            </section>
          )}
        </div>

        <h2 style={{ margin: "8px 0 0", fontSize: 26 }}>Piloto · Cercanías Madrid</h2>
        {cp && (
          <div className="kpis">
            <section className="card kpi fade">
              <div className="kn">{num(cp.sin_acceso)}</div>
              <p style={{ margin: 0, fontSize: 18 }}>averías que dejaron un andén sin acceso sin escalones</p>
              <Fuente texto="ascensor, plataforma y rampa; sin canceladas (prioridad.json)" />
            </section>
            <section className="card kpi fade">
              <div className="kn">{num(cp.registradas_moderado)}</div>
              <p style={{ margin: 0, fontSize: 18 }}>se registraron como moderadas</p>
              <Fuente texto="prioridad registrada en el Excel de incidencias de Renfe" />
            </section>
            <section className="card kpi fade">
              <div className="kn">{num(cp.criticas)}</div>
              <p style={{ margin: 0, fontSize: 18 }}>serían críticas con la regla de Vía Libre</p>
              <Fuente texto={`${num(cp.en_hora_punta)} en hora punta y ${num(cp.repetidas_7_dias)} repetidas en 7 días (prioridad.json)`} />
            </section>
            {s && (
                <section className="card kpi fade">
                  <div className="kn">
                    {num(Math.round(s.caso_marta.duracion_real_dias))} días
                  </div>
                  <p style={{ margin: 0, fontSize: 18 }}>
                    parado el {s.caso_marta.ci} de Atocha ({diaMes(s.caso_marta.creado)} → {diaMes(s.caso_marta.resuelto)})
                  </p>
                  <Fuente texto={`incidencia ${s.caso_marta.numero}`} />
                </section>
            )}
          </div>
        )}
        <section className="card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 12 }}>
          {cp ? (
            <>
              <p style={{ margin: 0, fontSize: 24, lineHeight: 1.35, fontWeight: 700 }}>
                De {num(cp.sin_acceso)} averías que dejaron un andén sin acceso, {num(cp.registradas_moderado)} se registraron como moderadas. Con la
                regla de Vía Libre todas son al menos altas, y {num(cp.criticas)} son críticas.
              </p>
              <p style={{ margin: 0 }}>
                {num(cp.en_hora_punta)} empezaron en hora punta de día laborable y {num(cp.repetidas_7_dias)} se repitieron en el mismo equipo en
                menos de 7 días (algunas cumplen las dos cosas).
              </p>
              <span className="sup" style={{ alignSelf: "flex-start" }}>
                Regla simulada
              </span>
              <Fuente texto={`${cp.filtro} (prioridad.json)`} />
            </>
          ) : p ? (
            <>
              <p style={{ margin: 0, fontSize: 24, lineHeight: 1.35, fontWeight: 700 }}>
                De {num(p.averias_sin_escalones_madrid)} averías que dejaron un andén sin acceso, {num(p.registradas_moderado)} se registraron como
                moderadas; con la regla de Vía Libre, {num(p.alto_con_regla_via_libre)} son altas.
              </p>
              <span className="sup" style={{ alignSelf: "flex-start" }}>
                Regla simulada
              </span>
              <Fuente texto={p.definicion} />
            </>
          ) : (
            <Pendiente fichero="prioridad.json" />
          )}
        </section>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <section className="card" aria-labelledby="gr-t" style={{ flex: "3 1 560px", minWidth: 0, padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <h2 id="gr-t" style={{ margin: 0, fontSize: 22 }}>
                {r.barras.titulo}
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                {r.barras.subtitulo}
              </p>
            </div>
            {a.estaciones ? <Grafico filas={a.estaciones} /> : <Pendiente fichero="ascensores-por-estacion.csv" />}
          </section>

          <section className="card" aria-labelledby="hoy-t" style={{ flex: "2 1 340px", minWidth: 0, padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 id="hoy-t" style={{ margin: 0, fontSize: 22 }}>
              Hoy
            </h2>
            {av ? (
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Icono nombre="info" tam={26} grosor={2.2} className="info-ico" style={{ flex: "none", marginTop: 2 }} />
                <div>
                  <p style={{ margin: 0, fontSize: 18 }}>
                    <strong>
                      {fechaHora(av.fecha_feed)} · {num(av.avisos_ascensores_escaleras)} avisos
                    </strong>{" "}
                    de ascensores y escaleras en el feed en tiempo real de Renfe, en texto libre: {num(av.sin_estacion)} sin estación y{" "}
                    {num(av.formatos_distintos)} formatos distintos.
                  </p>
                  <Fuente texto={`GTFS-RT de Renfe (alerts.json), ${av.origen}`} />
                </div>
              </div>
            ) : (
              <Pendiente fichero="avisos-hoy.json" />
            )}
            {comprobamos && (
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Icono nombre="escudoOk" tam={26} grosor={2.2} className="ok-ico" style={{ flex: "none", marginTop: 2 }} />
                <p style={{ margin: 0, fontSize: 18 }}>
                  <Rico texto={comprobamos.texto} />
                </p>
              </div>
            )}
          </section>
        </div>

        <section className="card" aria-labelledby="fl-t" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          <h2 id="fl-t" style={{ margin: 0, fontSize: 22 }}>
            Esquema de la solución
          </h2>
          <EsquemaSolucion />
        </section>

        <p className="fuerte" style={{ margin: 0 }}>
          Datos: Renfe (<a href="https://creativecommons.org/licenses/by/4.0/deed.es">CC BY 4.0</a>) ·{" "}
          <a href="https://www.crtm.es">Powered by CRTM</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap (ODbL)</a>
        </p>
      </main>
    </MarcoCau>
  );
}
