import type { Metadata } from "next";
import { Camino } from "@/components/viajera/Camino";
import { escenario } from "@/datos/demo/escenario";

export const metadata: Metadata = { title: "Vía Libre · Tu nuevo camino" };

export default function PaginaCamino() {
  return <Camino e={escenario} volver="/" siguiente="/cau?paso=4" />;
}
