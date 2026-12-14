# Análisis M2 · Incidencias de elevadores, horarios y avisos

`m2-incidencias.ipynb` responde con datos a tres preguntas del one-pager:

1. **¿Cuánto dura una avería que deja un andén sin acceso?** Duración real (`Resuelto` − `Creado`) frente a «Duración
   del negocio», por ascensor y escaleras.
2. **¿Cómo se registra hoy?** Categorías, prioridad real frente a una regla simulada, duplicados, repetición por
   elemento, tipificación a partir del texto y formato de los avisos públicos (GTFS-RT).
3. **¿Llega Marta a tiempo con Vía Libre?** Trenes C-4 Parla → Atocha del lunes 14/12 y alternativa por Sol con tren
   accesible.

`resultados.html` es la página de resultados: autocontenida, generada por el propio notebook (ninguna cifra escrita a
mano), con cuatro gráficos accesibles (cada uno con su tabla), el esquema de la solución y la atribución.

## Cómo ejecutarlo

Requisitos: Python 3.10 o superior.

```sh
python -m venv .venv
.venv/Scripts/python -m pip install pandas openpyxl matplotlib pypdf requests nbconvert ipykernel   # Windows
# en Linux o macOS: .venv/bin/python -m pip install …
.venv/Scripts/python -m ipykernel install --sys-prefix --name vialibre

export RUTA_INCIDENCIAS=/ruta/al/excel-de-incidencias-noviembre-2026.xlsx
export RUTA_INVENTARIO=/ruta/al/inventario-ascensores.pdf
export RUTA_GTFS=/ruta/a/fomento_transit.zip   # https://ssl.renfe.com/ftransit/Fichero_CER_FOMENTO/fomento_transit.zip

.venv/Scripts/python -m nbconvert --to notebook --execute analisis/m2-incidencias.ipynb \
  --output-dir datos-privados --output m2-incidencias-ejecutado.ipynb --ExecutePreprocessor.kernel_name=vialibre
```

- La copia ejecutada va a `datos-privados/` (fuera de git), porque sus salidas muestran filas del Excel. El notebook del
  repositorio se guarda **sin salidas**.
- Escribe `datos-publicos/*` (agregados), `analisis/resultados.html` y copias fechadas de las fuentes abiertas en
  `datos/` (CRTM y GTFS-RT).
- **Tipificación con IA (opcional):** solo si la organización lo autoriza. Exporta `VL_IA_AUTORIZADA=1` y
  `GROQ_API_KEY`, e instala `groq`. Usa `openai/gpt-oss-120b` con salida estructurada (`json_schema`) y envía solo «Descripción
  breve» y «Descripción». Sin esas dos variables, no se llama a la API y el notebook lo dice.

## De dónde sale cada dato

| Fuente | Qué aporta | Acceso | En el repositorio |
|---|---|---|---|
| Excel de incidencias de Cercanías, noviembre de 2026 | 4.089 incidencias con categoría, prioridad, fechas, elemento y estación | Facilitado por Renfe al equipo para el hackathon | **No.** Solo agregados en `datos-publicos/` |
| Inventario de ascensores (PDF) | 31 ascensores del piloto: Atocha 13, Nuevos Ministerios 12, Sol 6 | Facilitado por Renfe al equipo para el hackathon | **No.** Solo recuentos |
| GTFS de Renfe Cercanías | Horarios del lunes 14/12, `wheelchair_accessible`, `wheelchair_boarding` | data.renfe.com · CC BY 4.0 · «Origen de los datos: Renfe Operadora» | No (zip de 16 MB); se descarga |
| GTFS-RT de Renfe (`alerts.json`) | Avisos de ascensores y escaleras de hoy | `gtfsrt.renfe.com`, público | Copia fechada en `datos/` |
| CRTM `M5_Red`, capa 0 | Grado de accesibilidad de 111 estaciones de Cercanías Madrid (datos del 29/05/2026) | ArcGIS FeatureServer · Powered by CRTM | Copia fechada en `datos/` |

## Qué exporta (`datos-publicos/`)

| Fichero | Contenido |
|---|---|
| `resumen.json` | Totales, duraciones, «0 segundos», caso `INC0111063`, Atocha/Sol/Parla, duplicados, inventario |
| `ascensores-por-estacion.csv` | Averías de elevadores por estación de Madrid y subcategoría, con `stop_id` y grado CRTM |
| `prioridad.json` | Regla simulada (texto y patrones), matriz de confusión, reproducción de las cifras del equipo y **cifras para el pitch** |
| `trayecto-marta.json` | Cada C-4 Parla → Atocha de 7:30 a 8:30, alternativa por Sol y minutos de más; trenes accesibles por línea |
| `tipificacion.json` | Acierto de la tipificación por palabras clave (y con el modelo de Groq, si se ejecutó) |
| `fuentes-comparadas.csv` | CRTM frente a GTFS por estación (datos abiertos) |
| `avisos-hoy.json` | Medidas de los avisos de ascensores y escaleras del GTFS-RT y sus textos (públicos) |

## Límites

- **El registro empieza con la llamada.** La avería pudo empezar antes de que alguien la comunicara.
- **«Resuelto» es el cierre del ticket**, no la hora exacta en que el ascensor volvió a funcionar.
- **La asignación de ascensores a andenes es supuesta:** ni el inventario ni el Excel dicen qué tramo cubre cada uno.
- **Madrid** se identifica cruzando «Ubicación» con los nombres del CRTM (normalizados, con dos equivalencias escritas
  a mano). El notebook enseña las ubicaciones que no casan.
- **La prioridad de Vía Libre es una regla simulada** de palabras clave, no el criterio de Renfe.
- **Duplicados:** mismo «CI afectado» y «Ubicación» con menos de 2 horas. Muchos «CI afectado» son números de equipo y
  no códigos `ASCEN`/`ESCM`.
- **Formato de los avisos:** se agrupan por plantillas de texto reconocibles; es una medida aproximada.
- El GTFS y el GTFS-RT cambian cada día: las cifras de los apartados 8 a 10 son las del día de la ejecución.

## Atribución

Datos: Renfe (CC BY 4.0) · Origen de los datos: Renfe Operadora · [Powered by CRTM](https://www.crtm.es/) · © OpenStreetMap (ODbL).
