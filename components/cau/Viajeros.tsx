import Link from "next/link";
import type { Escenario } from "@/lib/tipos";
import { Icono } from "../Icono";
import { Linea } from "../Linea";
import { Rico } from "../Rico";
import { EtiquetaOrigen } from "./VistaCau";

const ICONO_AVISO = { avisada: "hecho", programado: "reloj", no: "menos" } as const;

/** Paso 3 · cruce de la avería con los trayectos guardados. */
export function Viajeros({ viajeros, ci, siguiente, origen, aviso }: { viajeros: Escenario["viajeros"]; ci: string; siguiente: string; origen?: string; aviso?: string | null }) {
  return (
    <main id="contenido" className="main w1160">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
        <span className="tag">
          <Icono nombre="persona" tam={18} />
          Usuarios ficticios
        </span>
        {origen && <EtiquetaOrigen origen={origen} aviso={aviso} />}
      </div>
      <div className="rejilla-2">
        <section className="card fade" aria-labelledby="va-t" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="muted fuerte">Viajeros afectados · {ci}</div>
          <h1 id="va-t" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="cifra-xl">{viajeros.afectados}</span>
            <span style={{ fontSize: 24, lineHeight: 1.35 }}>{viajeros.titulo}</span>
          </h1>
        </section>
        <section className="card fade borde-ok" aria-labelledby="an-t" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Icono nombre="casa" tam={36} grosor={2.2} color="#44846B" style={{ flex: "none" }} />
            <h2 id="an-t" style={{ margin: 0, fontSize: 40, lineHeight: 1.1, letterSpacing: "-.01em" }}>
              {viajeros.destacado.titulo}
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 20 }}>
            <Rico texto={viajeros.destacado.texto} />
          </p>
        </section>
      </div>

      <section className="card" aria-labelledby="li-t">
        <h2 id="li-t" style={{ margin: 0, padding: "24px 24px 8px", fontSize: 20 }}>
          {viajeros.lista}
        </h2>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {viajeros.trayectos.map((t) => (
            <li className="row" key={`${t.origen}-${t.linea}`}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="tray">
                  {t.origen} → {t.destino} <Linea id={t.linea} /> {t.sale}
                </div>
                {t.necesita && t.necesita.length > 0 && (
                  <div>
                    <strong>Necesita:</strong> {t.necesita.join(" · ")}
                  </div>
                )}
                {t.necesidad && <div className="muted">{t.necesidad}</div>}
                {t.plan && (
                  <div>
                    <strong>Plan:</strong> {t.plan}
                  </div>
                )}
              </div>
              <div className={t.aviso.estado === "no" ? "st muted" : "st"}>
                <Icono
                  nombre={ICONO_AVISO[t.aviso.estado]}
                  tam={24}
                  grosor={2.4}
                  className={t.aviso.estado === "avisada" ? "ok-ico" : t.aviso.estado === "programado" ? "info-ico" : undefined}
                />
                {t.aviso.texto}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <p className="muted" style={{ margin: 0, display: "flex", gap: 10, alignItems: "flex-start", maxWidth: 640 }}>
          <Icono nombre="candado" tam={22} style={{ flex: "none", marginTop: 1 }} />
          {viajeros.privacidad}
        </p>
        <Link className="btn btn-p" href={siguiente}>
          Ver lo que recibe la viajera
          <Icono nombre="flecha" grosor={2.2} />
        </Link>
      </div>
    </main>
  );
}
