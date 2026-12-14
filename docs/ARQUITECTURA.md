# Vía Libre · Arquitectura, seguridad y usabilidad

> Estado a 14/12 13:35 · modalidad M3 · construido / simulado (IRIS, CAU, usuarios) / propuesta (escala, SSO).
> Preparado el 13/12/2026 y revisado el 14/12 con lo construido. Lo que no está construido se marca **«Propuesta»**.
> Más detalle: [TECNICA](TECNICA.md) · [FUNCIONAL](FUNCIONAL.md) · [SEGURIDAD](SEGURIDAD.md) ·
> [PRIVACIDAD](PRIVACIDAD.md) · [ACCESIBILIDAD](ACCESIBILIDAD.md) · [DATOS](DATOS.md) · [API](API.md).

## 1. Qué resuelve, en una línea

La llamada con la que el personal de estación comunica la avería de un ascensor se convierte, con confirmación
humana, en **un aviso estructurado y a tiempo** para quien no puede usar escaleras, con **qué hacer** (otro ascensor,
otra posición en el tren u otra estación) y con **cierre** cuando el ascensor vuelve a funcionar.

## 2. Principio de diseño

**El modelo propone, el código comprueba y la persona decide.**

- La IA solo estructura texto: transcripción → campos.
- Todo lo que puede comprobarse con datos se comprueba con código determinista: estación, código del ascensor,
  tipología, duplicados, prioridad y alternativa.
- Nada se registra, se avisa ni se cierra sin la confirmación del operador del CAU.

## 3. Lo que ya existe hoy (comprobado el 13/12/2026)

Renfe **ya publica** averías de ascensores en su feed oficial de avisos en tiempo real (GTFS-RT,
`gtfsrt.renfe.com/alerts.json`). El 13/12 a las 13:03 había **31 avisos de ascensores o escaleras** en toda España.
De ellos, 6 eran del núcleo de Madrid y **2 de Nuevos Ministerios**.

Problemas de esos avisos:

| Hoy | Consecuencia | Vía Libre |
|---|---|---|
| Texto libre, con un formato distinto en cada núcleo («ASC 01, VIA 1 SENTIDO ATOCHA Nº 133167») | Una app no puede saber qué andén ni qué ascensor está afectado | Campos estructurados: estación, código ASCEN, tramo, andén y sentido |
| Algunos avisos no indican la estación (`stopId` vacío) | No llegan a quien viaja a esa estación | Siempre `stop_id` del GTFS, comprobado |
| Aviso por estación, no por persona | Lo ve quien lo busca, cuando ya está en la estación | Aviso personal, 8 min antes de salir de casa (o en cuanto se registra, si ya es más tarde), solo si afecta a su andén |
| No dice qué hacer | La persona se queda sin alternativa | Itinerario alternativo, tren accesible o estación accesible más cercana |
| Cierre sin aviso | Nadie sabe que vuelve a funcionar | «Vía libre» al confirmarse la reparación |

Además, **las dos fuentes oficiales de accesibilidad no siempre coinciden**. Comparando el CRTM (grado de
accesibilidad de 111 estaciones de Cercanías Madrid) con el GTFS de Renfe (`wheelchair_boarding`), en **35
estaciones no coinciden**:
- 22 son «no accesible» en el CRTM y «accesible» en el GTFS;
- 13 son al revés.

Otras 25 son «parcial» en el CRTM y «accesible» en el GTFS (Pitis, entre ellas). Vía Libre usa siempre el valor más
prudente y lo muestra.

## 4. Vista general

![Arquitectura de Vía Libre](diagramas/arquitectura.svg)

| Componente | Dónde | Estado |
|---|---|---|
| Pantallas del CAU y de la viajera | `app/`, `components/` | Construido |
| Server Actions (lo único que llaman las pantallas) | `app/acciones.ts` | Construido |
| Clasificador (Groq, salida estructurada estricta) | `lib/modelo/` | Construido |
| Reglas deterministas | `lib/reglas/` | Construido, con pruebas |
| Adaptadores de fuentes | `lib/fuentes/` | Construido |
| API propia y GTFS-RT estructurado | `app/api/` | Construido |
| IRIS | `lib/servidor/contexto.ts` (memoria) | Simulado |
| Llamada de voz | Texto de demo, sin micrófono | Simulado |
| Personas usuarias y trayectos | `datos/demo/trayectos.json` | Simulado (ficticios) |
| Apps de movilidad que leen el GTFS-RT | — | Propuesta |
| SSO del CAU, trayectos en el dispositivo | — | Propuesta |

Secuencia de una avería (escenario A), de la llamada al cierre:

![Secuencia de la avería](diagramas/secuencia-averia.svg)

## 5. APIs externas (datos reales)

| Fuente | Qué aporta | Acceso | Licencia y atribución | Uso en Vía Libre |
|---|---|---|---|---|
| **GTFS estático de Renfe** (data.renfe.com, CKAN) | Paradas, líneas, horarios, `wheelchair_boarding`, `wheelchair_accessible` | Zip público; API CKAN `package_search` | CC BY 4.0 · «Origen de los datos: Renfe Operadora» | Estaciones, tren accesible, alternativas |
| **GTFS-RT de Renfe** (`gtfsrt.renfe.com`) | `alerts`, `trip_updates` y `vehicle_positions` en JSON | Público, sin clave | Renfe (confirmar licencia) | Avisos reales de ascensores hoy y retrasos para ajustar la hora del aviso |
| **CRTM M5_Red** (ArcGIS FeatureServer) | Accesos, vestíbulos y andenes con nivel, sentido y accesibilidad; grado de accesibilidad por estación | REST `…/M5_Red/FeatureServer/{0..3}/query` | Licencia CRTM: uso comercial permitido; «Powered by CRTM» con enlace; conservar la fecha; sin sugerir respaldo | Modelo de estación (`estaciones.json`) |
| **Inventario de ascensores** (PDF de Renfe) | Códigos `ASCEN-xx` por estación | Facilitado al equipo | Uso en el hackathon; no se publica | Comprobar el código dictado |
| **Incidencias de noviembre** (Excel de Renfe) | 4.090 incidencias reales con tipología y prioridad | Facilitado al equipo | Uso en el hackathon; solo se publican agregados | M2: duración real, prioridad, duplicados |
| **OpenStreetMap** (teselas) | Mapa exterior | Teselas públicas (uso moderado) | ODbL · «© OpenStreetMap (ODbL)» | Mapa del escenario B; agrupación de vías en andenes y número de ascensores del modelo de estaciones v1 |
| **Valhalla** (opcional) | Ruta a pie con perfil de silla de ruedas | Servidor público de demostración | ODbL (datos OSM) | Ruta a pie a la estación alternativa (escenario de reserva) |
| **API de Groq** (`openai/gpt-oss-120b`) | Transcripción → campos | Clave en el servidor | — | Clasificación |
| **Web Speech API** | Texto → voz en es-ES (solo salida) | Navegador | — | «Leer en voz alta» |

**Reglas de consumo:**
- Toda API externa pasa por un **adaptador** con caché, tiempo máximo de espera y copia local de respaldo fechada.
  Si falla, la pantalla lo dice («Datos del 13/12, 13:03») en lugar de inventar.
- **Nunca se suponen campos:** cada adaptador valida el esquema que recibe.
- En el GTFS de Renfe, las cabeceras y los valores traen espacios de relleno: se recortan.

## 6. API propia de Vía Libre

| Método y ruta | Qué hace | Quién la usa | Estado el 14/12 |
|---|---|---|---|
| `POST /api/llamadas/clasificar` | Transcripción → campos propuestos + comprobaciones + preguntas | CAU | M3 |
| `POST /api/averias` | Registra la avería confirmada (IRIS simulado) y calcula afectados | CAU | M3 |
| `POST /api/averias/{id}/cerrar` | Cierre confirmado → avisos «Vía libre» | CAU | M3 |
| `GET /api/averias` | Averías con su estado (requiere revisión a las 24 h) | CAU, panel | M3 |
| `GET /api/avisos` | Avisos de Vía Libre y avisos oficiales de Renfe (GTFS-RT) de Parla, Atocha y Sol | App viajera, CAU | M3 |
| `GET /api/trayectos/{id}/plan` | Plan alternativo y «¿Llegaré?» del trayecto guardado | App viajera | M3 |
| `GET /api/estaciones/{stop_id}/accesibilidad` | Grado CRTM, `wheelchair_boarding` GTFS, andenes con o sin camino sin escalones y avisos | App, terceros | M3 |
| `GET /api/gtfsrt/alerts.json` | Las averías confirmadas en **GTFS-RT Service Alerts estructurado** (`ACCESSIBILITY_ISSUE`, estación, elemento, inicio y fin) | Cualquier app de movilidad | M3 |

El último punto es la apuesta de escala. Si Renfe publica sus averías así, las ven Renfe Cercanías, Google Maps,
Moovit o Citymapper sin desarrollar nada más. Hoy esas apps reciben texto libre.

## 7. Modelo de datos

- **Estación** (`datos/estaciones.json`): niveles, accesos, vestíbulos y andenes del CRTM, más los ascensores del
  inventario con su tramo.
  - La asignación ascensor ↔ tramo es **supuesta** (`"supuesto": true`), salvo cuando la confirma un aviso real del
    GTFS-RT («con acceso a vía 6»).
  - Se exporta a **`levels.txt` y `pathways.txt`** (estándar GTFS; `pathway_mode=5` = ascensor). El GTFS de Renfe aún
    no incluye esos ficheros: Vía Libre los propone (**Propuesta**).
- **Avería:**
  - campos: `id`, `stop_id`, `ci_afectado` (ASCEN-xx), `tramo`, `estado` (abierta, requiere_revision o cerrada),
    `prioridad`, `origen` (llamada), `confirmada_por` y las horas;
  - cada llamada adicional se **suma** a la avería abierta: no se crea un duplicado.
- **Trayecto guardado:** origen, destino, tren o franja, hora de salida de casa y la necesidad («acceso sin
  escalones»). **No se guarda la discapacidad, ni el nombre, ni el teléfono.**
- **Aviso:** trayecto, avería, hora programada, hora enviada, contenido en lectura fácil y estado.

## 8. Reglas deterministas (`lib/reglas/`)

| Función | Regla |
|---|---|
| `comprobarAveria` | La estación existe en el GTFS; el `ASCEN` existe en el inventario de esa estación; la tipología es de Renfe; no hay avería abierta del mismo ascensor; los campos con confianza baja pasan a «por confirmar» |
| `prioridad` | **Simulada** (Renfe autorizó simularla), en `lib/reglas/averias.ts`: **2 - Alto** como mínimo si deja sin acceso sin escalones (ascensor, plataforma o rampa), hay personas dentro o riesgo; **1 - Crítico** si además empieza en hora punta de día laborable (6:00–9:59 o 17:00–19:59) o el mismo equipo (estación + código) tuvo otra avería en los 7 días anteriores (en ese caso, también aviso a mantenimiento); **3 - Moderado** en el resto. El motivo se ve en pantalla («Andén sin acceso → Alto · hora punta → Crítico»). En noviembre, 76 de las 124 averías sin acceso de Cercanías Madrid habrían sido críticas (`datos-publicos/prioridad.json`) |
| `itinerarioAccesible` | Búsqueda en anchura (BFS) en el grafo de la estación sin el ascensor averiado → pasos en texto |
| `efecto` | Qué andenes se quedan sin camino sin escalones calle ↔ andén con los ascensores que funcionan |
| `planAlternativo` | (1) Camino dentro de la estación; (2) otro tren que llegue al mismo destino por otro andén con ascensor, con transbordo ≥ 5 min en una estación del modelo sin avería abierta ni aviso oficial y **tren accesible** según el GTFS (Marta: sigue hasta Sol y vuelve en la C-3 de las 8:32, que entra por la vía 7; el C-4 de las 8:29 se descarta: 2 min); (3) estación accesible más cercana de la misma línea (GTFS `wheelchair_boarding`); siempre «Pedir asistencia» |
| `llegare` | Hora de llegada del plan frente a la del tren habitual, con el retraso de `trip_updates` (Marta: 8:37, +14 min) |
| `viajerosAfectados` | Solo los trayectos que llegan, salen o transbordan en el andén afectado, con su perfil («sin escalones» o «evito escaleras»); aviso a la hora de salida − 8 min; uno por avería y trayecto |
| `estadoAveria` | Más de 24 h sin cambios → «requiere revisión» |
| `estadoReporte` (`reporte.ts`) | **Pulso · simulado**: un reporte de viajera queda «Pulso · reportada por viajeros · pendiente de confirmar» hasta 3 reportes del mismo elemento (`UMBRAL_PULSO`) o la confirmación del personal en IRIS («Pulso · verificada»). Nunca cambia una ruta a «accesible» |
| `proximosTrenes` (`lib/servidor/vistas.ts`) | Los 4 siguientes trenes de origen a destino (misma línea y sentido) desde la hora del reloj de la demo, del GTFS real, con `wheelchair_accessible`. Desde Parla a las 7:50, el primero accesible es la C-4 de las 7:55 (prueba) |
| `personasAyudadas`, `anadirReciente` (`lib/demo/rutas.ts`) | Contador **simulado**: trayectos avisados distintos de la sesión + asistencias simuladas enviadas. Recientes: últimas 5 búsquedas, sin repetir |
| `comprobarSolicitud` (`asistencia.ts`) | **Renfe Atendo · simulado**: la solicitud de asistencia necesita estación, tipo de ayuda (cuatro), punto de encuentro (tres), tren y hora H:MM. El acuse nunca promete la asistencia: «Te confirmaremos si hay personal disponible» |
| `agruparPulso`, `fusionarFuentes`, `sePuedeAvisar` (`pulso.ts`) | **Pulso · simulado**: con 3 viajeros distintos o más, la incidencia se valida y la alternativa se prepara sin enviarla. Si la misma avería (estación + código) está en Pulso y en IRIS, gana IRIS y no se duplica. El aviso solo sale con la confirmación de IRIS |

## 9. Seguridad

| Riesgo | Medida |
|---|---|
| Fuga de la clave de la API | `GROQ_API_KEY` y `VL_CLAVE_OPERADOR` solo en variables de entorno de Vercel y en `.env.local` (fuera de git). Llamadas solo desde el servidor. `.gitignore` con `.env*` antes del primer commit |
| Inyección de instrucciones en la transcripción | La transcripción se trata como **dato**, entre delimitadores y sin capacidad de acción. La salida del modelo se valida con un esquema (zod) y contra el inventario. El modelo no puede registrar, avisar ni cerrar: solo propone |
| Abuso del endpoint de clasificación (coste) | Límite por IP (la que pone el proxy de Vercel, no la primera de `x-forwarded-for`; al llenarse se descartan las IP más antiguas, nunca todas), longitud máxima de la transcripción, cuerpo leído con tope (413 por `Content-Length` o en cuanto el flujo lo supera) y modo demo con respuestas guardadas |
| Datos de terceros | El Excel y el inventario **no se suben** al repositorio público. Solo se publican agregados |
| Dependencias | Pocas dependencias, versiones fijadas en `pnpm-lock.yaml` y `pnpm audit` antes de entregar |
| Cabeceras web | CSP en todas las páginas (`default-src 'self'`, teselas de OSM, `frame-ancestors 'none'`; scripts en línea permitidos porque Next los necesita sin nonce) y `default-src 'none'` en la API; `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` |
| Registrar y cerrar sin permiso | `POST /api/averias` y `/cerrar` exigen `Authorization: Bearer <clave del operador>`, comprobada en el servidor contra `VL_CLAVE_OPERADOR` (comparación de tiempo constante). Sin la variable configurada, registrar y cerrar quedan desactivados (503), nunca abiertos. `confirmado: true` es la confirmación del operador, no la autorización. Las pantallas no llevan la clave al navegador: la usan desde código de servidor. En producción, el SSO del CAU sustituiría a la clave compartida (fila siguiente) |
| Suplantación de llamadas (producción) | **Propuesta:** la llamada entra por la centralita del CAU (número identificado). Solo el personal autenticado con SSO corporativo puede confirmar |
| Trazabilidad | Cada decisión deja rastro: qué propuso el modelo, qué comprobó el código y qué confirmó la persona (registro sin datos personales) |

## 10. Privacidad (RGPD)

- Saber que alguien «necesita acceso sin escalones» puede considerarse **dato de salud** (art. 9 RGPD). Por eso:
  - **consentimiento explícito** y separado al activar Vía Libre;
  - **minimización:** se guarda la necesidad, no la discapacidad; ni nombre ni teléfono en Vía Libre (la app ya
    identifica al usuario);
  - **en producción, los trayectos en el dispositivo:** el servidor publica averías y la app decide si afectan
    (**Propuesta**; en la demo, el cruce se hace en el servidor con trayectos ficticios);
  - borrado con un toque y caducidad de los avisos;
  - **canal del aviso:** «En la app» o «Por WhatsApp · simulado». No se pide ni se guarda ningún número: el esquema
    del alta descarta cualquier campo que no sea suyo (prueba en `lib/demo/rutas.test.ts`). En la app real haría
    falta el número y un consentimiento propio (**Propuesta**).
- En la demo, todos los usuarios son ficticios y se dice en pantalla.
- La llamada se transcribe y no se guarda el audio.

## 11. Usabilidad y accesibilidad

**Viajera (móvil, dentro de la app Renfe Cercanías):**
- **WCAG 2.2 AA** (la referencia de la norma europea EN 301 549): contraste ≥ 4,5:1, objetivos táctiles ≥ 44 px,
  foco visible, orden de lectura lógico y etiquetas para lector de pantalla.
- **Nunca solo color:** cada estado lleva texto e icono. Contrastes de marca calculados (ver el bloque de marca).
- **Lectura fácil:** frases cortas, una idea por línea, la acción primero («Viaja en la cabeza del tren»), en la
  línea de la norma UNE 153101 EX.
- **Leer en voz alta** (Web Speech API), compatible con VoiceOver y TalkBack.
- Movimiento reducido (`prefers-reduced-motion`), modo oscuro y texto ampliable al 200 % sin cortar contenido.
- **Texto grande y contraste alto:** interruptor junto a «Lectura fácil» (letra base de 20 px, solo texto #0D0F12
  sobre blanco, bordes de 2 px; anula el modo oscuro). Se recuerda en `localStorage` (`vl-grande`, con try/catch).
- **Pedir asistencia:** formulario con `<label>` en cada campo, errores con ✗ y texto, foco en el título al abrir y
  vuelta al botón al cerrar.
- El aviso llega **antes de salir** (8 min antes, o en cuanto se registra si ya es más tarde). La pantalla principal se entiende en un segundo: «Tu llegada tiene un
  cambio».

**Operador del CAU (escritorio):**
- Se puede usar entero con teclado.
- Una sola pregunta cada vez, con el motivo («No lo ha dicho. Si hay alguien dentro, la prioridad sube a Crítico»).
- El botón de registro está bloqueado y dice por qué.
- Se puede deshacer. La persona siempre ve qué propone la IA y qué ha comprobado el código.

**Personal de estación:** no cambia nada. Sigue llamando por teléfono.

## 12. Fiabilidad de la demo

- **Modo demo** con tres escenarios (A: Atocha, `ASCEN-03-C`, 7:38; B: Sol también falla, 7:50; C: escalera
  `ESCM-37`, 7:35). Carga una transcripción, una respuesta del modelo guardada y un reloj simulado.
- **Sin voz en directo** (decisión del equipo, 13/12): la llamada es una transcripción de demo.
- Si fallan la red o la API, sigue funcionando y lo dice («Respuesta guardada»).
- Copias locales fechadas del GTFS, del CRTM y del GTFS-RT.

## 13. Cómo escalaría a toda la red (**Propuesta**, no construido)

En un día, Vía Libre usa ficheros JSON. Para toda la red de Renfe, el plan es este:

1. **Geofabrik** (extracto de España) → **osm2pgsql** → **PostgreSQL + PostGIS** (estaciones, niveles, ascensores).
2. Diferencias de OSM con **PyOsmium**; CRTM M5_Red y el GTFS de Renfe (más `levels.txt` y `pathways.txt` propios) a
   la misma base.
3. Rutas sin escalones con **pgRouting / Valhalla**; API de Vía Libre; servicios internos .NET (**OsmSharp**) si
   Renfe usa .NET; GTFS-RT estructurado para todas las apps.

| Herramienta | Para qué serviría | Por qué no se usa el 14/12 |
|---|---|---|
| **Geofabrik** | Descargar el extracto de OpenStreetMap de España, actualizado a diario | Cientos de MB; en un día basta con las 5 estaciones |
| **osm2pgsql** | Cargar ese extracto en PostGIS con las etiquetas de interior (`level`, `highway=elevator`, `door`) | Requiere un servidor PostgreSQL |
| **PostgreSQL + PostGIS** | Una sola base geoespacial para estaciones, niveles, ascensores y averías, con consultas por distancia | Para 5 estaciones, un JSON basta |
| **PyOsmium** | Aplicar los cambios de OSM sin recargar todo y extraer solo las estaciones | Igual que lo anterior |
| **OsmSharp** | Leer datos OSM desde servicios .NET, si los sistemas de Renfe (por ejemplo, la integración con IRIS) están en .NET | Hay que confirmar la tecnología interna de Renfe |
| **pgRouting / Valhalla** | Calcular rutas a pie sin escalones dentro y fuera de la estación | Valhalla público se puede probar; el interior aún no está cartografiado en OSM |
| **Overpass API** | Consultas rápidas a OSM para prototipar | Caído el 13/12 en las 4 instancias probadas |

Además, Vía Libre podría **devolver datos a OpenStreetMap** (ascensores y niveles de las estaciones) para que los
mejore la comunidad. Eso exige revisar la licencia ODbL y la política de Renfe.

## 14. Qué es real, simulado o supuesto

| Pieza | Estado |
|---|---|
| Horarios, estaciones y trenes accesibles | **Real** (GTFS de Renfe) |
| Avisos de ascensores de hoy | **Real** (GTFS-RT de Renfe, copia fechada) |
| Accesos, vestíbulos y andenes de las 5 estaciones | **Real** (CRTM, datos del 29/05/2026) |
| Códigos ASCEN | **Real** (inventario de Renfe) |
| Duración, prioridad y duplicados de noviembre | **Real** (Excel de Renfe, M2) |
| Asignación ascensor ↔ tramo | **Supuesto** (sin plano oficial), salvo lo confirmado por avisos reales |
| IRIS, CAU y Pulso | **Simulado** |
| Solicitud a Renfe Atendo y aviso por WhatsApp | **Simulado** (no se envía nada; no se pide teléfono) |
| Reportes de incidencia de la viajera, «Avisar al personal de la estación» y el contador «Hoy Vía Libre ha ayudado a N personas» | **Simulado** |
| Próximos trenes y «Llamar al 112» | **Real** (GTFS de Renfe; enlace `tel:112`) |
| Modelo 3D de Atocha (geometría, entreplanta, rampa) | **Supuesto** (plano del equipo, sin plano oficial) |
| Viajeros y trayectos | **Ficticios** |
| Regla de prioridad | **Simulada** (Renfe lo autorizó) |

## 15. La web (M1, construida el 14/12)

Maqueta navegable publicada en **https://via-libre-one.vercel.app** (Vercel, producción). Es la base sobre la que M3
engancha la lógica real.

| Ruta | Pantallas | Quién |
|---|---|---|
| `/cau` (`?paso=1…4`) | 1 Llamada · 2 Clasificación · 3 Viajeros afectados · 4 Averías abiertas y cierre, como pasos de una misma vista, con reloj de demo (7:38 → 7:41 → 7:42 → 11:20) | Operador del CAU (escritorio) |
| `/cau/resultados` | 8 Resultados (cifras del notebook M2) | Jurado, desde la cabecera |
| `/cau/escala` | 9 Cómo escala | Jurado, desde la cabecera |
| `/` · `/camino` · `/via-libre` | 5 Las tres respuestas · 6 Tu nuevo camino (mapa) · 7 Vía libre | Viajera (móvil primero) |

**Pila:** Next.js 16 (App Router), React 19, TypeScript estricto, pnpm, zod 4 y Leaflet 1.9 con teselas de
OpenStreetMap. Sin servidor propio todavía: `/cau` se genera en cada petición (lee `?paso`) y el resto es estático.

**Organización:**
- `datos/demo/escenario-a.json`: **todos** los datos de pantalla (llamada, campos y comprobaciones, viajeros,
  averías, plan de Marta con los trazados del GTFS, horas y cifras). Se valida al cargar
  (`datos/demo/escenario.ts`): si falta un campo, el build falla.
- `lib/tipos.ts`: esquemas zod y tipos (`Averia`, `Comprobacion`, `Trayecto`, `Plan`, `Aviso`, `Escenario`…).
- `components/`: una pieza por pantalla (`cau/`, `viajera/`, `Resultados`, `Escala`). **No llevan datos escritos
  dentro**: los reciben por props. M3 solo cambia de dónde sale el `Escenario` (`lib/fuentes/`, `lib/reglas/`,
  `app/api/`) sin tocar las pantallas.
- `components/Demo.tsx`: estado de la demo (respuesta del operador, registro, cierre y modo oscuro), guardado en la
  pestaña del navegador. Nada sale del navegador.

**Seguridad de la maqueta:** no usa claves ni APIs propias. Cabeceras `X-Content-Type-Options`, `Referrer-Policy` y
`X-Frame-Options: DENY`; desde M3, también la CSP de la sección 9. `.vercelignore` deja fuera del despliegue
`diseno/`, `datos-privados/`, `analisis/` y el resto del material interno.

**Accesibilidad:** enlace «Saltar al contenido», foco visible, objetivos de 44 px (también el zoom del mapa), estados
con texto e icono, pestañas con flechas del teclado, transcripción anunciada al lector de pantalla cuando termina,
`prefers-reduced-motion`, modo oscuro y «Lectura fácil» con Atkinson Hyperlegible. El mapa tiene una descripción y
la lista de pasos dice lo mismo en texto.

**Banda «Maqueta · datos de demostración»:** estuvo fija arriba en M1. En M3 se quitó: cada pantalla lleva sus
etiquetas («IRIS · simulado», «Usuarios ficticios», «Supuesto: sin plano oficial», «Respuesta guardada») donde
aplican, y el pie lo resume con las atribuciones.

## 16. La lógica real (M3, 14/12)

Detalle de cada función, fuente y endpoint en [`lib/README.md`](../lib/README.md).

- **`lib/reglas/`**: funciones puras con pruebas (Vitest, `pnpm test`), con el GTFS real del lunes 14/12. Incluye las
  pruebas del recorrido (Marta: Sol + C-3 de las 8:32, llegada 8:37 por la vía 7, +14 min; duplicado; vía 8 sin aviso;
  cierre «el 3 ya funciona»).
- **`lib/modelo/`**: Groq (`openai/gpt-oss-120b`, configurable con `GROQ_MODEL`) por `fetch` desde el servidor, salida
  estructurada estricta y zod; 10 s máx.; si falla, respuesta guardada de `datos/demo/` o reglas, y se dice.
- **`lib/fuentes/`**: `pnpm datos` (antes de `next build`) descarga el GTFS y el CRTM (capas 0–3) y guarda copias
  fechadas en `datos/`; el GTFS-RT se lee en vivo con copia de reserva. El zip del GTFS se guarda en `.cache/gtfs`
  (privada, fuera de git) y el descomprimido tiene un tope.
- **Modelo de estaciones**: `datos/estaciones.json` (v1: CRTM + OpenStreetMap + inventario), validado con zod al
  cargar; los andenes son de dos vías (`vias`) y el andén de llegada se busca por la vía.
- **IRIS · simulado**: registro en memoria de la instancia; se vacía al reiniciar. Los trayectos son de usuarios
  ficticios.
- **Seguridad**: clave solo en el servidor; 10 clasificaciones por minuto e IP; transcripción de 2.000 caracteres como
  máximo y delimitada como dato; registro y cierre exigen `confirmado: true`.

## 17. La aplicación enganchada (M3b, 14/12)

Las pantallas de M1 no cambian de diseño: solo de dónde salen sus datos.

```
Navegador (pantallas)                 Servidor (Next.js en Vercel)
─────────────────────                 ───────────────────────────────────────────────
DemoProvider (sessionStorage) ──►  app/acciones.ts  ("use server", zod, límite por IP)
  escenario, reloj simulado,          ├─ accionClasificar ─► clasificar() ─► Groq (GROQ_API_KEY)
  averías y avisos de la sesión,      ├─ accionRegistrar  ─► POST /api/averias          ┐ + Authorization:
  alta de la viajera                  ├─ accionCerrar     ─► POST /api/averias/…/cerrar ┘   Bearer VL_CLAVE_OPERADOR
                                      ├─ accionViajera    ─► lib/servidor/vistas.ts ─► lib/reglas/
                                      ├─ accionRuta       ─► rutaSinEscalones() ─► planAlternativo + proximosTrenes (Fase 2)
                                      └─ accionReportar   ─► EntradaReporte (zod) ─► estadoReporte (Pulso · simulado)
```

- **Ninguna clave sale del navegador.** Registrar y cerrar los llaman Server Actions (`app/acciones.ts`): el servidor
  añade `Authorization: Bearer <VL_CLAVE_OPERADOR>` y llama al manejador de la ruta en el mismo proceso. Antes de cada
  despliegue se comprueba que ni el prefijo de las claves de Groq ni `GROQ_API_KEY` ni `VL_CLAVE_OPERADOR` aparecen en `.next/static`.
  **Límite conocido:** una Server Action es un punto de entrada público, así que la clave del operador protege la API
  REST, no las pantallas de la demo. Para acotarlo, las acciones nunca usan la sesión de la API («api»): solo
  registran y cierran averías de su propia sesión de demo, y la copia del cierre solo se acepta en sesiones de demo.
  En producción haría falta inicio de sesión del operador (propuesta).
- **Servidor sin estado.** La sesión de demo (escenario, reloj, averías, avisos y alta) vive en la pestaña. «IRIS ·
  simulado» guarda cada avería con su `sesion`, así que dos demos a la vez no chocan. Si el cierre llega a otra
  instancia que no tiene la avería, la pestaña envía su copia (avería y avisos, máx. 50) y se restaura.
- **Modo demo:** tres escenarios en `datos/demo/escenarios.json` («A · Atocha, 7:38», «B · Sol también falla», «C ·
  Escalera ESCM-37») con su llamada, reloj simulado (botón «Avanzar»), llamada de cierre y perfil de la viajera. El
  modelo responde en directo. Si fallan la red o la API, cada paso usa la **instantánea** del escenario, calculada en
  el servidor con las respuestas guardadas del modelo (`datos/demo/respuestas-modelo.json`), y lo dice («Respuesta
  guardada»).
- **Clasificación (pantalla 2):** filas con su comprobación (ok, supuesto, duda, error), efecto y prioridad por regla.
- **Transparencia del plan:** cada alternativa lista los datos que usa y de cuándo («Ascensor de la vía 7 · en servicio ·
  confirmado en IRIS · 7:41»; trenes «accesible según el horario oficial de Renfe»). Lo no confirmado dice «sin
  confirmar» y el viaje no se da por accesible.
  Las dudas son preguntas; «Registrar en IRIS · simulado» no se activa hasta responderlas. En el cierre, si el modelo
  duda («¿se refiere a ASCEN-03-C?»), la persona lo confirma antes de «Confirmar cierre».
- **Avisos:** la regla del andén (`viajerosAfectados`) y la del cambio de plan (`avisosPorCambioDePlan`: si tu plan
  cambiaba de tren en una estación que ahora tiene una avería, recibes el plan nuevo).
- **Viajera (pantallas 5–7):** alta con consentimiento (perfil, trayecto, tren del GTFS y hora de salir de casa;
  precargada con Parla → Atocha, C-4 de las 7:55, sale a las 7:45), bandeja con las tres respuestas en lectura fácil,
  plan en el mapa con sus pasos, «Leer en voz alta» (síntesis de voz del navegador, solo salida) y «Vía libre» al
  cerrar.
- **«Dentro de la estación» (pantalla 6):** esquema de niveles generado de `datos/estaciones.json` para cualquier
  estación (`lib/reglas/esquema.ts`): calle → vestíbulo → andenes, cada ascensor o escalera como conector; averiado en
  carmesí con ✗ y «averiado», el que funciona con ✓ y «funciona», tu camino con borde verde y el texto «tu camino»,
  marcas de llegada, y la misma información como lista numerada. SVG accesible (`role="img"`, `<title>`, `<desc>`),
  sin planos ni imágenes de terceros, con la etiqueta «Esquema supuesto: sin plano oficial».
- **Atocha en 3D (`/atocha-3d`, vista para el CAU y el jurado, nunca en el flujo de Marta):** modelo 3D hecho por el
  equipo el 14/12, servido como página estática en `public/atocha-3d/` (reescritura `/atocha-3d` →
  `/atocha-3d/index.html` en `next.config.ts`). three.js r128 y OrbitControls (paquete npm `three@0.128.0`, MIT) y el
  CSS de Tailwind (generado una vez, `estilos.css`) se sirven desde el proyecto: **ninguna petición a CDN** (la CSP
  tampoco lo permitiría). Los datos salen de `public/atocha-3d/estaciones.json`, que `pnpm datos` genera en el build
  desde `datos/estaciones.json` v1 y el escenario A (`lib/fuentes/atocha3d.ts`, con prueba): niveles del CRTM (calle 0,
  vestíbulo −1, andenes −3), cinco andenes de dos vías, ascensores `ASCEN-01-C`…`05-C` y `ASCEN-15-C`. El estado sale de
  `GET /api/averias`; si falla o no hay averías abiertas de Atocha, el del escenario A (`ASCEN-03-C` averiado, en
  carmesí con ✗ y «averiado»), y la página dice de dónde sale. Ruta por defecto: la de Marta (vía 7 → `ASCEN-04-C` →
  vestíbulo → `ASCEN-15-C` → calle). «Reportar incidencia» crea un aviso de **Pulso (simulado) sin confirmar**, que no
  cambia rutas ni se registra: se revisa y registra en IRIS desde el CAU. Las averías confirmadas se cierran solo en el
  CAU. El lienzo lleva `aria-hidden`; la alternativa accesible es la pestaña «Dentro de la estación» (`/camino#dentro`).
  La entreplanta Metro L1 / Alta Velocidad y la rampa Oeste del plano del equipo no están en el modelo del CRTM: se
  dibujan como supuesto y la rampa no entra en el cálculo de rutas. `pnpm atocha3d [URL]` comprueba que no hay
  peticiones externas y pasa axe.

### Fase 2 (14/12, tarde)

Todo en la pestaña o en funciones puras; ninguna pieza nueva guarda datos en el servidor.

- **Pedir asistencia a Renfe Atendo (simulado):** `components/viajera/PedirAsistencia.tsx` en las pantallas 5 y 6 y en
  «Si Sol también falla». Estación, tren y hora salen del trayecto guardado (en «Si … también falla», la estación de la
  pestaña). Reglas y textos en `lib/reglas/asistencia.ts`, con prueba. No llama a ninguna API.
- **Canal del aviso y «Mis rutas habituales»:** campo `canal` (`app` | `whatsapp`, opcional) en el esquema `Alta`.
  La lista sale de `rutasHabituales()` (`lib/demo/rutas.ts`) con el trayecto guardado en la pestaña (la demo guarda
  uno por pestaña). El canal no cambia cómo se calcula ni se muestra el aviso.
- **Texto grande y contraste alto:** estado `grande` en `DemoProvider`, aparte de la sesión de demo para que no se
  pierda al cambiar de escenario; clase `.ph.grande` en `app/globals.css`. `pnpm a11y` mide un tercer tema
  («grande»).
- **Rutas sin escalones a cualquier estación del piloto:** `accionRuta` (Server Action, zod y límite de 60 por
  minuto e IP) llama a `rutaSinEscalones(origen, destino, reloj, averías)` en `lib/servidor/vistas.ts`: primer tren
  **directo** desde la hora del reloj de la demo y `planAlternativo` con las averías abiertas de la sesión. Las
  estaciones (`opcionesRuta()`) son las de `datos/estaciones.json` y las paradas de la C-3 y la C-4 del horario.
  Sin tren directo o con plan «solo asistencia»: «No hay ruta sin escalones: pide asistencia.». **Límite conocido:** no
  busca trayectos con transbordo (propuesta). Prueba en `lib/servidor/ruta.test.ts`.

### Viajera (14/12, 16:30–17:00)

- **Próximos trenes:** `proximosTrenes(origen, destino, reloj)` en `lib/servidor/vistas.ts`, devuelto dentro de la
  respuesta de `accionRuta` (`VistaRuta.proximos`). Cada tren lleva hora, línea, destino del viaje y «tren
  accesible» / «tren no accesible» / «accesibilidad sin dato» con icono y texto. Fuente al pie: «Horario GTFS de Renfe
  (CC BY 4.0)». Solo en el resultado de una ruta en `/camino`.
- **SOS:** `components/viajera/Sos.tsx` en la cabecera de `MarcoMovil` (todas las pantallas de la viajera). Diálogo
  nativo `<dialog>` con `showModal()`: el resto de la página queda inerte (foco atrapado) y Escape cierra. Opciones:
  «Llamar al 112» (`tel:112`, real), «Avisar al personal de la estación · simulado» (solo un mensaje en pantalla) y el
  formulario de Renfe Atendo (sin precargar dentro del diálogo). No llama a ninguna API.
- **Inicio de la viajera:** contador «Hoy Vía Libre ha ayudado a N personas · simulado» (`personasAyudadas` con las
  averías de la sesión y las asistencias enviadas). «Mis rutas habituales» suma el alta y las rutas añadidas con
  «Añadir a mis rutas habituales». «Recientes»: últimas 5 búsquedas de «Otra ruta sin escalones». Rutas, recientes y
  asistencias viven en `localStorage` (`vl-rutas`, `vl-recientes`, `vl-asistencias`), leídas y escritas con
  try/catch (`leerLista`, `guardarLista`); son de usuarios ficticios y nunca van al servidor.
- **Reportar incidencia (Pulso · simulado):** `components/viajera/Reportar.tsx` en `/camino`. Estación (las de
  `datos/estaciones.json`), qué falla («Ascensor», «Escalera mecánica», «Tornos o paso sin escalones», «Acceso a la
  calle», «Otros»), cuál (`elementosReporte()`: ascensores, escaleras y tramos sin escalones del modelo) y texto. La
  Server Action `accionReportar` valida con zod (`EntradaReporte` en `lib/reglas/reporte.ts`: texto de 280
  caracteres como máximo; los campos que no son del esquema, como un teléfono, se descartan), aplica el límite de 60
  por minuto e IP y devuelve el estado con `estadoReporte(previos + 1, confirmadaIris)`. **No guarda nada en el
  servidor ni toca el plan:** lo no confirmado nunca cambia una ruta a «accesible». **Límite conocido:** los 3
  reportes del umbral se cuentan en la pestaña (`previos`), no entre viajeros distintos; en producción haría falta
  agregarlos en el servidor (propuesta, como Pulso en la sección 8).
- **No construido en este tramo:** trenes moviéndose sobre los `shapes` del mapa («posición según horario ·
  simulado») y el selector de estaciones en 3D (Sol, Nuevos Ministerios).

### Fase 2 · ruta interior (rama `fase-2-ruta-interior`, solo en preview)

- **`/tu-viaje`** (`app/tu-viaje/page.tsx`): página dinámica; valida `?origen`, `?destino` (estaciones de
  `opcionesRuta()`) y `?hora` con zod y, si no valen, usa el caso de Marta. `vistaTuViaje` (`lib/servidor/tuViaje.ts`)
  toma el primer tren directo desde la hora, llama a `planAlternativo` con la avería del escenario A abierta (ASCEN-03-C,
  7:38–11:20, IRIS · simulado consultado a las 7:41) y devuelve tramos, próximos trenes por tramo (`proximosTrenes`),
  paso por estaciones y, para cada estación del modelo, el plano (niveles, ascensores con su estado, escaleras, A, B,
  ruta y trenes del GTFS). `next.config.ts` incluye `datos/` en el despliegue de la ruta.
- **Reglas** (`lib/reglas/viaje.ts`, puras y con pruebas): `veredictoRecorrido` (no accesible manda sobre sin confirmar;
  sin trenes no hay «sin escalones»), `rutaInterior` (búsqueda en anchura solo por ascensores que funcionan y tramos
  `sin_escalones`; las escaleras nunca cuentan) y `estadoEstacion`.
- **3D** (`components/viajera/RutaEstacion.tsx`): carga `/atocha-3d/vendor/three.min.js` y `OrbitControls.js` (mismo
  origen, CSP `'self'`), construye la escena solo desde el plano (posiciones esquemáticas) y pinta a demanda (cuando
  cambia la cámara, las opciones o los trenes, y solo si el lienzo está en pantalla). El lienzo va con `aria-hidden`; el
  contenedor tiene `role="img"` con un resumen y la lista numerada es la alternativa.
- **Límites:** Parla y el resto de paradas sin niveles en `estaciones.json` no tienen plano; la vía de cada tren del
  plano es la del andén A o B (supuesta) y la animación es simulada. La preview está protegida por Vercel; las capturas y
  el vídeo se hacen con el token OIDC de desarrollo (`vercel env run`), enviado solo a la URL de la preview.

## 18. Decisiones y alternativas descartadas

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Server Actions con la clave en el servidor | Llamar a la API desde el navegador con la clave | La clave acabaría en el código del cliente |
| Servidor sin estado; la sesión de demo en la pestaña | Base de datos para la demo | Vercel reparte las peticiones entre instancias; una demo de un día no justifica una base |
| Esquema de niveles generado del modelo de estaciones | Planos o imágenes de las estaciones | No hay plano oficial abierto; así sirve para cualquier estación y se marca como supuesto |
| Reglas deterministas para comprobar, priorizar y avisar | Que el modelo decida la prioridad o a quién avisar | Lo que se puede comprobar con datos se comprueba con código y con pruebas |
| Transcripción de demo | Voz en directo | Fiabilidad de la demo (decisión del 13/12); la voz no cambia el resto del flujo |

