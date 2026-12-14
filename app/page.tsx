import type { Metadata } from "next";
import { AppViajera } from "@/components/viajera/AppViajera";
import { opcionesAlta } from "@/lib/servidor/vistas";

export const metadata: Metadata = { title: "Vía Libre · Las tres respuestas" };

/** Pantalla 5 de la viajera (móvil primero): alta con consentimiento y, con aviso, las tres respuestas. */
export default function PaginaRespuestas() {
  return <AppViajera pantalla="respuestas" opciones={opcionesAlta()} />;
}
