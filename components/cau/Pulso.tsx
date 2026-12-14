"use client";

import datos from "@/datos/demo/pulso.json";
import { agruparPulso, fusionarFuentes, UMBRAL_PULSO, type ReportePulso } from "@/lib/reglas/pulso";
import { useDemo } from "../Demo";
import { Icono } from "../Icono";

const REPORTES = datos.reportes as ReportePulso[];

/** Pantalla 1 · primer origen de la avería: Pulso (viajeros, simulado). Prepara la alternativa; no avisa sin IRIS. */
export function Pulso() {
  const { escenario, averias } = useDemo();
  const pulso = escenario === "A" ? agruparPulso(REPORTES) : [];
  const abiertas = averias.filter((a) => !a.cerrada).map((a) => a.averia);
  const fusion = fusionarFuentes(pulso, abiertas).filter((f) => f.viajeros > 0);

  return (
    <section className="card fade" aria-labelledby="pu-t" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 16px" }}>
        <div className="circ" style={{ width: 48, height: 48 }}>
          <Icono nombre="persona" tam={24} />
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="muted fuerte">Primer origen · viajeros en la app</div>
          <h2 id="pu-t" style={{ margin: 0, fontSize: 22 }}>
            {fusion.length ? `Pulso · ${fusion[0]!.viajeros} viajeros` : "Pulso · sin reportes"}
          </h2>
        </div>
        <span className="sup">Pulso · simulado</span>
      </div>
      {fusion.length ? (
        fusion.map((f) => (
          <div key={`${f.stop_id}-${f.elemento}`} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <p style={{ margin: 0, fontSize: 18 }}>
              {f.viajeros} viajeros marcan que el <strong>{f.elemento}</strong> de Atocha no funciona
              {pulso[0] ? ` (desde las ${pulso[0].primera})` : ""}.
            </p>
            <p style={{ margin: 0, display: "flex", gap: 8, alignItems: "flex-start" }}>
              <Icono nombre={f.confirmada ? "escudoOk" : "reloj"} tam={20} color={f.confirmada ? "#44846B" : undefined} style={{ flex: "none", marginTop: 2 }} />
              {f.confirmada
                ? "Confirmada en IRIS: cuenta una sola vez y ya se puede avisar."
                : f.alternativa === "preparada"
                  ? `Validada (${UMBRAL_PULSO} viajeros o más): la alternativa está preparada, pero no se envía hasta que el personal la confirme en IRIS.`
                  : "Aún no validada: hacen falta más viajeros."}
            </p>
          </div>
        ))
      ) : (
        <p style={{ margin: 0 }}>Ningún viajero ha marcado esta avería en la app.</p>
      )}
    </section>
  );
}
