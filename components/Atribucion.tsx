/** Pie de la demo con las atribuciones de los datos (Renfe CC BY 4.0, CRTM con enlace, OpenStreetMap ODbL). */
export const PIE_DEMO = "Demostración con usuarios ficticios · Pulso, IRIS y centro de control simulados";

export function Atribucion() {
  return (
    <>
      Origen de los datos: Renfe Operadora (CC BY 4.0) · <a href="https://www.crtm.es">Powered by CRTM</a> ·{" "}
      <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap (ODbL)</a>
    </>
  );
}
