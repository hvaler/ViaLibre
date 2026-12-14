import type { Metadata } from "next";
import { AppViajera } from "@/components/viajera/AppViajera";
import { opcionesAlta } from "@/lib/servidor/vistas";

export const metadata: Metadata = { title: "Vía Libre · Vía libre" };

/** Pantalla 7: «Vía libre» cuando el operador confirma el cierre. */
export default function PaginaViaLibre() {
  return <AppViajera pantalla="via-libre" opciones={opcionesAlta()} />;
}
