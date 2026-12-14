# `lib/` · la lógica de Vía Libre

**El modelo propone, las reglas deciden y la persona confirma.** Nada se registra, se avisa ni se cierra sin la
confirmación del operador (`confirmado: true` en la API).

| Carpeta | Qué hay | Red o disco |
|---|---|---|
| `reglas/` | Funciones puras con pruebas (Vitest) | No |
| `modelo/` | Clasificación de la llamada con Groq (`fetch`, salida estructurada estricta) | Red (solo servidor) |
| `fuentes/` | Adaptadores de GTFS, GTFS-RT, CRTM y datos propios, con caché, tiempo máximo, zod y copia fechada en `datos/` | Red y disco |
| `servidor/` | Flujos de la API, IRIS simulado (en memoria), respuestas con cabeceras y límite de peticiones | — |
| `dominio.ts` | Tipos de M3 (zod). En `tipos.ts` se exportan como `dominio` | — |

## Reglas (`lib/reglas/`)

| Función | Regla |
|---|---|
| `cargarHorario(gtfs, fecha)` | Del GTFS de Renfe se quedan los viajes del núcleo de Madrid (`route_id` «10T…») con servicio ese día (`calendar.txt`), con `wheelchair_accessible` y sus horas; las paradas que tocan, con `wheelchair_boarding`; y el orden de paradas de cada ruta. Recorta los espacios de cabeceras y valores. |
| `buscarEstacion(texto, paradas)` | Nombre normalizado (sin tildes, minúsculas), palabra a palabra, sin «estación», «cercanías» ni «madrid». Un candidato: `ok`; varios: `duda` con opciones; ninguno: `error`. |
| `buscarElemento(elementos, texto)` | Tipo («ascensor», «escalera») y número: «el ascensor 3» en Atocha → `ASCEN-03-C`. Acepta el código escrito y «el 3» si solo hay uno con ese número. |
| `comprobarAveria(campos, horario, inventario, abiertas)` | Devuelve `{campo, estado: ok\|duda\|error, mensaje, opciones?}` de estación, código en el inventario, tipología, andén (supuesto), duplicado abierto (`error`: la llamada se suma, no crea otra), personas dentro (si no se dice, se pregunta) y confianza del modelo por debajo de 0,6 (`duda`). |
| `efecto(averia, estaciones, otras?)` | Camino sin escalones de la calle (o del vestíbulo si no hay calle) a cada andén con los ascensores que funcionan. Solo se atribuyen a la avería los andenes que antes sí tenían camino. Una escalera no cambia el camino sin escalones. |
| `prioridad(campos, efecto)` | Regla de M2 (simulada): **Alto** si hay personas atrapadas, riesgo («humo», «chispas», «herido»…) o un andén sin acceso; si no, **Moderado**. |
| `planAlternativo(trayecto, averias, horario, estaciones, avisosOficiales)` | En este orden: (1) camino dentro de la estación; (2) otro tren que llegue al mismo destino por otro andén con ascensor, con transbordo en una estación del modelo sin avería abierta ni aviso oficial, al menos 5 min para cambiar y tren accesible según el GTFS; (3) la estación accesible más cercana de la misma línea. Siempre «Pedir asistencia». Devuelve pasos en texto, hora de llegada, trenes y descartes con su motivo. Los avisos oficiales cuentan como avería. Si el tren habitual no consta como accesible, lo dice: «Según el horario oficial, este tren no consta como accesible». |
| `llegare(plan, trenHabitual, retrasos)` | Hora de llegada del plan (más el retraso de `trip_updates` del último tren) frente a la del tren habitual: minutos de más. |
| `viajerosAfectados(averia, trayectos, ahora, yaAvisados)` | Solo quien llega, sale o transborda en un andén afectado. Ascensor: los dos perfiles («sin escalones», «evito escaleras»); escalera: solo «evito escaleras». Aviso a la salida de casa − 8 min o en el momento si ya es más tarde. Uno por avería y trayecto. |
| `estadoAveria(averia, ahora)` | `cerrada` si tiene cierre; `requiere_revision` si lleva más de 24 h sin cambios; si no, `abierta`. |
| `esLlamadaDeCierre(texto)`, `averiaACerrar(...)` | «El 3 ya funciona» es un cierre; se busca la avería abierta de ese elemento en la estación. |
| `avisosPorCambioDePlan(averia, estacion, cambios, ahora, yaAvisados)` | Si el plan de un trayecto cambiaba de tren en la estación de la avería y el plan nuevo es otro, aviso con el plan nuevo (salida de casa − 8 min o en el momento). |
| `esquemaDeEstacion(estacion, averiados, recorrido)`, `caminoEntre(...)` | Esquema de niveles (calle → vestíbulo → andenes) con cada ascensor o escalera como conector, el camino sin escalones con los ascensores que funcionan (nunca escaleras), las marcas de llegada y la lista numerada. |
| `validarModeloEstaciones(json)` | Valida `datos/estaciones.json` (la versión que haya: v0, v1…) y, si no cumple, el error dice la versión, el campo y el motivo. El andén de llegada se busca por su número de vía en `vias`. |

## Modelo (`lib/modelo/clasificar.ts`)

- `POST https://api.groq.com/openai/v1/chat/completions`, modelo `openai/gpt-oss-120b` (o `GROQ_MODEL`), clave en
  `GROQ_API_KEY` (solo servidor; nunca en el código, el cliente ni los registros). `VL_CLAVE_OPERADOR`, igual: la
  comprueba `operador()` en `lib/servidor/http.ts` antes de registrar o cerrar.
- `response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }`: todos los campos
  obligatorios y `additionalProperties: false`; lo que la llamada no dice va como `"no_dicho"`.
- Se valida otra vez con zod. Tiempo máximo: 10 s. Si falla, la respuesta guardada de `datos/demo/` para esa
  transcripción o, si no hay, reglas con confianza baja; la API dice cuál se usó (`origen`, `aviso_modelo`).
- La transcripción va entre `<transcripcion>` y `</transcripcion>` y es un dato, no una orden.

## Fuentes (`lib/fuentes/`)

| Fuente | Cuándo | Copia en `datos/` |
|---|---|---|
| GTFS de Renfe Cercanías (data.renfe.com, CC BY 4.0) | Al compilar (`pnpm datos`, antes de `next build`) | `horario-madrid-AAAA-MM-DD.json` |
| GTFS-RT de Renfe: `alerts.json` y `trip_updates.json` | En vivo (caché 60 s, 5 s máx.) | `gtfsrt-alerts-…`, `gtfsrt-trip-updates-…` |
| CRTM `M5_Red`, capas 0–3 (Powered by CRTM) | Al compilar | `crtm-m5red-AAAA-MM-DD.json` |
| Modelo de estaciones y trayectos ficticios | Al arrancar | `estaciones.json`, `demo/trayectos.json` |

Cada respuesta dice `origen` («en directo» o «copia local») y `fecha`.

## API propia (`app/api/`)

| Ruta | Qué hace |
|---|---|
| `POST /api/llamadas/clasificar` | `{transcripcion}` (máx. 2.000 caracteres, 10 por minuto e IP) → campos del modelo, comprobaciones, efecto, prioridad y preguntas. No registra. |
| `POST /api/averias` | Con `Authorization: Bearer <VL_CLAVE_OPERADOR>` (401 sin ella; 503 si el servidor no la tiene). `{confirmado: true, stop_id, elemento, personas_dentro, estado?, anden?, hora?}` → registra en «IRIS · simulado» y programa los avisos. 409 si ya hay una abierta del mismo elemento. |
| `POST /api/averias/[id]/cerrar` | Con la misma clave del operador. `{confirmado: true, hora?}` → cierra y prepara «Vía libre» para quien recibió el aviso. |
| `GET /api/averias` | Averías con su estado (`abierta`, `requiere_revision`, `cerrada`). |
| `GET /api/avisos` | Avisos de Vía Libre y avisos oficiales de Renfe de Parla, Atocha y Sol («Aviso oficial ya publicado», «Ver aviso oficial»). |
| `GET /api/trayectos/[id]/plan` | Plan alternativo y «¿Llegaré?» del trayecto guardado (`marta`, `getafe`, `villaverde`, `aranjuez`, `sol`). |
| `GET /api/estaciones/[stopId]/accesibilidad` | GTFS, CRTM, modelo (andenes con o sin camino sin escalones) y avisos. |
| `GET /api/gtfsrt/alerts.json` | Las averías confirmadas como GTFS-RT Service Alerts (`ACCESSIBILITY_ISSUE`, estación, elemento, inicio y fin). |

## Pantallas (`lib/servidor/vistas.ts`, `app/acciones.ts`)

- `vistas.ts` convierte lo que devuelven las reglas y la API en lo que pinta cada pantalla (clasificación con
  preguntas, viajeros afectados, las tres respuestas, plan, esquemas y «Vía libre») e `instantanea(escenario)`: el
  escenario entero con las respuestas guardadas, para cuando fallan la red o la API.
- `acciones.ts` (Server Actions): validan con zod, limitan por IP y, para registrar y cerrar, llaman a la API con la
  clave del operador desde el servidor. El navegador nunca ve `GROQ_API_KEY` ni `VL_CLAVE_OPERADOR`.
- `lib/demo/`: tipos que comparten servidor y pantallas, y los tres escenarios de `datos/demo/escenarios.json`.

Simulado y supuesto: IRIS es un registro en memoria («IRIS · simulado»); los trayectos son de usuarios ficticios; la
asignación de ascensores a andenes es un supuesto (sin plano oficial).

Origen de los datos: Renfe Operadora (CC BY 4.0) · [Powered by CRTM](https://www.crtm.es) · © OpenStreetMap (ODbL).
