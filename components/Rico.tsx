import type { Texto } from "@/lib/tipos";
import { Linea } from "./Linea";

/** Pinta un texto en trozos: negritas y distintivos de línea. */
export function Rico({ texto }: { texto: Texto }) {
  return (
    <>
      {texto.map((tr, i) =>
        tr.linea ? <Linea key={i} id={tr.linea} /> : tr.fuerte ? <strong key={i}>{tr.t}</strong> : <span key={i}>{tr.t}</span>,
      )}
    </>
  );
}

/** El mismo texto, plano (para lectores de pantalla, voz o comparaciones). */
export function plano(texto: Texto): string {
  return texto.map((tr) => tr.t ?? tr.linea ?? "").join("");
}
