import type { Metadata } from "next";
import { AppViajera } from "@/components/viajera/AppViajera";
import { elementosReporte, opcionesAlta, opcionesRuta } from "@/lib/servidor/vistas";

export const metadata: Metadata = { title: "Vía Libre · Tu nuevo camino" };

/** Pantalla 6: el plan de `planAlternativo` en el mapa, los pasos y el esquema de niveles de las estaciones. */
export default function PaginaCamino() {
  return <AppViajera pantalla="camino" opciones={opcionesAlta()} estacionesRuta={opcionesRuta()} elementos={elementosReporte()} />;
}
