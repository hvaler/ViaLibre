import { Icono } from "../Icono";

/** Enlace al notebook M2 en GitHub, donde se calcula cada cifra. */
export const URL_ANALISIS = "https://github.com/hvaler/ViaLibre/blob/main/analisis/m2-incidencias.ipynb";

/** Fuente de una cifra, debajo de ella, con el enlace «Ver el análisis». */
export function Fuente({ texto }: { texto: string }) {
  return (
    <p className="fuente">
      Fuente: {texto} · <a href={URL_ANALISIS}>Ver el análisis</a>
    </p>
  );
}

/** Lo que se ve en lugar de una cifra cuando falta su fichero del análisis. */
export function Pendiente({ fichero }: { fichero: string }) {
  return (
    <div className="pendiente" role="status">
      <Icono nombre="reloj" tam={22} grosor={2.2} style={{ flex: "none" }} />
      <div>
        <div className="fuerte">Pendiente del análisis</div>
        <div className="muted">
          Falta <code>datos-publicos/{fichero}</code>. <a href={URL_ANALISIS}>Ver el análisis</a>
        </div>
      </div>
    </div>
  );
}
