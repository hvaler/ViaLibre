import type { Metadata } from "next";
import { Escala } from "@/components/Escala";
import { escenario } from "@/datos/demo/escenario";

export const metadata: Metadata = { title: "Vía Libre · Cómo escala" };

export default function PaginaEscala() {
  return <Escala e={escenario} />;
}
