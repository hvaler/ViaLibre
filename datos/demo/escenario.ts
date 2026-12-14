/**
 * Carga del escenario de la demo. Es el único sitio del que las pantallas sacan sus datos: M3 sustituirá este
 * fichero por los adaptadores de `lib/fuentes/` sin tocar los componentes.
 */
import { Escenario } from "@/lib/tipos";
import datos from "./escenario-a.json";

/** Valida el JSON al cargarlo: si falta un campo o tiene otro tipo, el build falla en lugar de pintar huecos. */
export const escenario: Escenario = Escenario.parse(datos);
