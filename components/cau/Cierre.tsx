"use client";

import Link from "next/link";
import type { Escenario } from "@/lib/tipos";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";

/** Paso 4 · averías abiertas a las 11:20 y llamada de cierre. */
export function Cierre({ e, siguiente }: { e: Pick<Escenario, "averia" | "historial" | "elementos">; siguiente: string }) {
  const { cerrada, cerrar } = useDemo();
  const c = e.averia.cierre;
  return (
    <main id="contenido" className="main w1160">
      <h1 className="h1">Averías abiertas · {c.hora}</h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
        <section className="card" aria-labelledby="ci-t" style={{ flex: "2 1 560px", padding: 28, display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="circ" style={{ width: 48, height: 48 }}>
              <Icono nombre="telefono" tam={24} />
            </div>
            <div>
              <div className="muted fuerte">
                {c.hora} · {c.quien}
              </div>
              <h2 id="ci-t" style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>
                «{c.frase}»
              </h2>
            </div>
          </div>
          <div aria-live="polite">
            {!cerrada ? (
              <div className="propuesta">
                <div>
                  <div className="muted fuerte">Propuesta</div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{c.propuesta}</div>
                  <div className="muted">{c.detalle}</div>
                </div>
                <button className="btn btn-p" type="button" onClick={cerrar}>
                  Confirmar cierre
                </button>
              </div>
            ) : (
              <div className="cerrada fade">
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <Icono nombre="hecho" tam={30} grosor={2.4} color="#44846B" style={{ flex: "none" }} />
                  <p style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{c.mensaje}</p>
                </div>
                <Link className="btn btn-p" href={siguiente}>
                  Ver lo que recibe la viajera
                  <Icono nombre="flecha" grosor={2.2} />
                </Link>
              </div>
            )}
          </div>
        </section>
        <aside className="card" aria-labelledby="nv-t" style={{ flex: "1 1 300px", padding: 28, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="muted fuerte">{e.historial.etiqueta}</div>
          <div id="nv-t" style={{ fontSize: 64, lineHeight: 1, fontWeight: 700, letterSpacing: "-.02em" }}>
            {e.historial.valor}
          </div>
          <p style={{ margin: 0, fontSize: 18 }}>{e.historial.texto}</p>
          <p className="muted" style={{ margin: 0 }}>
            {e.historial.fuente}
          </p>
        </aside>
      </div>

      <section className="card" aria-labelledby="ab-t">
        <h2 id="ab-t" style={{ margin: 0, padding: "24px 24px 8px", fontSize: 20 }}>
          {e.elementos.titulo}
        </h2>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {e.elementos.lista.map((el) => {
            const resuelta = el.esLaDeLaDemo && cerrada;
            const enServicio = el.estado === "servicio";
            return (
              <li className="frow" key={el.nombre}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{el.nombre}</div>
                  <div className="muted">{resuelta && el.detalleCerrada ? el.detalleCerrada : el.detalle}</div>
                </div>
                {resuelta || enServicio ? (
                  <span className="pill-ok">
                    <Icono nombre="check" tam={18} grosor={3} color="#44846B" />
                    {resuelta ? `Cerrada · ${c.hora}` : el.etiqueta}
                  </span>
                ) : (
                  <span className="pill-err">
                    <Icono nombre="alerta" tam={18} grosor={2.4} />
                    {el.etiqueta}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <p className="muted" style={{ margin: 0 }}>
        La IA propone. Las reglas priorizan. Tú confirmas.
      </p>
    </main>
  );
}
