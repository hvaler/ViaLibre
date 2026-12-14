import type { Metadata } from "next";
import { TresPersonas } from "@/components/tres/TresPersonas";
import { escenario } from "@/datos/demo/escenario";
import { AVERIA_TRES, MEGAFONIA, vistaTresPersonas } from "@/lib/servidor/tresPersonas";

export const metadata: Metadata = { title: "Vía Libre · Una avería, tres personas" };

/** La avería del escenario A (ASCEN-03-C de Atocha, 7:41) para Marta, Luis y Ana, con su plan real. */
export default function PaginaTresPersonas() {
  return (
    <TresPersonas
      tarjetas={vistaTresPersonas()}
      megafonia={MEGAFONIA}
      pie={escenario.pie}
      averia={`El ${AVERIA_TRES.elemento} de Atocha (andén de la vía 6) está fuera de servicio desde las ${AVERIA_TRES.hora}.`}
    />
  );
}
