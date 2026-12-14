import type { Metadata } from "next";
import { Respuestas } from "@/components/viajera/Respuestas";
import { escenario } from "@/datos/demo/escenario";

export const metadata: Metadata = { title: "Vía Libre · Las tres respuestas" };

/** Pantalla 5 de la viajera (móvil primero). */
export default function PaginaRespuestas() {
  return <Respuestas e={escenario} siguiente="/camino" />;
}
