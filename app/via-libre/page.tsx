import type { Metadata } from "next";
import { ViaLibre } from "@/components/viajera/ViaLibre";
import { escenario } from "@/datos/demo/escenario";

export const metadata: Metadata = { title: "Vía Libre · Vía libre" };

export default function PaginaViaLibre() {
  return <ViaLibre e={escenario} resultados="/cau/resultados" inicio="/cau" />;
}
