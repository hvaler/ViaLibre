import type { Metadata } from "next";
import { Respuestas } from "@/components/viajera/Respuestas";
import { escenario } from "@/datos/demo/escenario";
import { cargarAnalisis, escenarioConAnalisis } from "./cau/resultados/analisis";

export const metadata: Metadata = { title: "Vía Libre · Las tres respuestas" };

/** Pantalla 5 de la viajera (móvil primero). La llegada («8:37, +14 min») sale de trayecto-marta.json si existe. */
export default function PaginaRespuestas() {
  return <Respuestas e={escenarioConAnalisis(escenario, cargarAnalisis())} siguiente="/camino" />;
}
