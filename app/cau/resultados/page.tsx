import type { Metadata } from "next";
import { Resultados } from "@/components/Resultados";
import { escenario } from "@/datos/demo/escenario";

export const metadata: Metadata = { title: "Vía Libre · Resultados" };

export default function PaginaResultados() {
  return <Resultados e={escenario} />;
}
