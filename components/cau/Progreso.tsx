import { Icono } from "../Icono";

export type EstadoEtapa = "hecha" | "ahora" | "pendiente";
const etapas = ["Llamada", "Clasificada", "Registrada", "Avisados", "Resuelta"];

/** Línea de progreso de la avería: cada etapa lleva número o marca y texto, nunca solo color. */
export function Progreso({ estados }: { estados: EstadoEtapa[] }) {
  return (
    <ol className="pasos" aria-label="Progreso de la avería">
      {etapas.map((e, i) => {
        const est = estados[i] ?? "pendiente";
        return (
          <li key={e} style={{ display: "contents" }}>
            {i > 0 && (
              <span className="sep" aria-hidden="true">
                →
              </span>
            )}
            <span className={`step${est === "hecha" ? " done" : est === "ahora" ? " now" : ""}`} aria-current={est === "ahora" ? "step" : undefined}>
              <span className="dot">{est === "hecha" ? <Icono nombre="check" tam={16} grosor={3} /> : i + 1}</span>
              {e}
              {est === "hecha" && <span className="sr"> (hecho)</span>}
              {est === "ahora" && <span className="sr"> (ahora)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
