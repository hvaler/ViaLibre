import type { Metadata } from "next";
import { Resultados } from "@/components/resultados/Resultados";
import { escenario } from "@/datos/demo/escenario";
import { cargarAnalisis } from "./analisis";

export const metadata: Metadata = { title: "Vía Libre · Resultados" };

/** Pantalla 8: se compila con los agregados del notebook M2 (`datos-publicos/`), leídos al compilar. */
export default function PaginaResultados() {
  return <Resultados e={escenario} a={cargarAnalisis()} />;
}
