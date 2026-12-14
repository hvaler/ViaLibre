# Vía Libre · Datos

> Estado a 14/12 13:35 · modalidad M2 y M3 · construido / simulado (trayectos, IRIS)

![Fuentes de datos y licencias](diagramas/fuentes.svg)

## Fuentes

| Fuente | URL | Licencia | Fecha | Campos usados | Problemas encontrados |
|---|---|---|---|---|---|
| GTFS de Renfe Cercanías | data.renfe.com (zip `fomento_transit`) | CC BY 4.0 | Descargado el 14/12 (`datos/horario-madrid-2026-12-14.json`) | `stops` (`wheelchair_boarding`), `trips` (`wheelchair_accessible`), `stop_times`, `calendar` | Cabeceras y valores con espacios de relleno: se recortan |
| GTFS-RT de Renfe | `gtfsrt.renfe.com` (`alerts.json`, `trip_updates.json`) | Renfe Operadora | En directo, con copias fechadas (`datos/gtfsrt-*-2026-12-14-*.json`) | Avisos de ascensores y escaleras, retrasos | Avisos en texto libre y con formatos distintos; algunos sin `stopId` |
| CRTM M5_Red, capas 0–3 | ArcGIS FeatureServer del CRTM | Licencia CRTM · «Powered by CRTM» | Datos del 29/05/2026, descargados el 14/12 | Grado de accesibilidad, accesos, vestíbulos y andenes con nivel | No siempre coincide con el GTFS (ver abajo) |
| OpenStreetMap | Teselas de openstreetmap.org | ODbL | En directo | Mapa; agrupación de vías en andenes del modelo de estaciones v1 | Sin interiores de estación cartografiados |
| Modelo de estaciones | `datos/estaciones.json` (v1) | Propio, a partir de las anteriores | 14/12 | Niveles, andenes con `vias`, ascensores y escaleras como conectores | Qué ascensor une cada nivel es **supuesto** (sin plano oficial) |
| Trayectos y escenarios | `datos/demo/` | Propio | 14/12 | Cinco trayectos de usuarios ficticios; tres escenarios; respuestas guardadas del modelo; reportes de Pulso (`pulso.json`, 4 viajeros ficticios) | Ficticios, y así se indica |

**Vía Libre comprueba todo el viaje** (estación, ascensor y tren) antes de recomendar nada. Cuando el CRTM y el GTFS
no coinciden sobre una estación, usa el valor más prudente y lo muestra. En las 111 estaciones de Cercanías Madrid
comparadas (`datos-publicos/fuentes-comparadas.csv`): coinciden 47, no coinciden 35, «parcial» en el CRTM y
«accesible» en el GTFS 25, «parcial» y «no accesible» 2, sin dato en el GTFS 2.

## Datos de Renfe no abiertos

| Dato | Qué es | Dónde está | Qué se publica |
|---|---|---|---|
| Excel de incidencias de Cercanías | Las incidencias de noviembre de 2026, facilitadas por Renfe al equipo | `datos-privados/` (fuera de git) | Agregados en `datos-publicos/` |
| Inventario de ascensores | PDF de Renfe con los códigos ASCEN por estación | `datos-privados/` (fuera de git) | Recuentos por estación y los códigos de las 5 estaciones de la demo |

No se publican porque Renfe los facilitó para el hackathon, no como datos abiertos.

## Cifras y sus filtros

Todas salen del notebook `analisis/m2-incidencias.ipynb` (`datos-publicos/resumen.json` y `prioridad.json`, generados el
14/12 a las 13:01). Ninguna está escrita a mano.

| Cifra | Valor | Fuente y filtro |
|---|---|---|
| Incidencias de noviembre | 4.089 | Excel de incidencias de Renfe, todas las filas |
| De elevadores | 692 (375 de ascensor, 308 de escaleras mecánicas) | Categoría «Instalación Cercanías - Elevadores» |
| De elevadores en Madrid | 312 | Ídem, núcleo de Madrid |
| Mediana de una avería de ascensor | **11,8 h** (n = 362; p75 34,7 h) | `Resuelto − Creado`, con `Estado != 'Cancelado'` y `Resuelto` no vacío, subcategoría «Ascensor» |
| Mediana de una avería de escalera mecánica | 5,9 h (n = 303) | Ídem, subcategoría «Escaleras mecánicas» |
| Prioridad «Alto» | 244 de 4.089 | Campo de prioridad del Excel |
| Piloto Madrid: averías sin acceso sin escalones | 124, de ellas 122 registradas como moderadas | Ascensor, plataforma y rampa; estaciones de Cercanías Madrid; sin canceladas (`prioridad.json`, `critica_piloto`) |
| Piloto Madrid: críticas con la regla de Vía Libre | **76** (54 en hora punta, 42 repetidas en 7 días) | Ídem; hora punta: laborable de 6:00 a 9:59 o de 17:00 a 19:59 (`Creado`); repetida: misma `Ubicación` y `CI afectado` en los 7 días anteriores |
| «Duración del negocio» igual a 0 s | 57,1 % (2.336) | Ídem: por eso se usa `Resuelto − Creado` |
| Posibles duplicados | 65 (4 de elevadores) | Misma estación y elemento en menos de 2 h |
| El ASCEN-03-C de Atocha, en noviembre | 8 días parado (5/11 → 13/11, INC0111063) | Incidencia del Excel |
| Plan de Marta | Llega a las 8:37 (+14 min) | GTFS de Renfe del lunes 14/12, C-4 de las 7:55 y C-3 de las 8:32 |

## Atribuciones

Origen de los datos: **Renfe Operadora** (CC BY 4.0) · **Powered by [CRTM](https://www.crtm.es)** · ©
[OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
