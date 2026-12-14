# Vía Libre

**Que una avería no decida quién puede viajar.**

Hackathon Renfe Digital 2026 · Reto 03, Accesibilidad e inclusión · Equipo 4 · 14/12/2026 · Modalidad [M1 / M2 /
M3: se fija a las 17:45].

> **[Vía Libre en Vercel](https://via-libre-one.vercel.app)** (CAU: [/cau](https://via-libre-one.vercel.app/cau) ·
> viajera: [/](https://via-libre-one.vercel.app/)) · [Notebook M2](analisis/m2-incidencias.ipynb) ·
> Código: [github.com/hvaler/ViaLibre](https://github.com/hvaler/ViaLibre)
>
> [Presentación (PDF)](presentacion/via-libre-equipo4.pdf) · [Demo en vídeo](presentacion/demo-via-libre.mp4)
>
> Documentación: [Técnica](docs/TECNICA.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Funcional](docs/FUNCIONAL.md) ·
> [Seguridad](docs/SEGURIDAD.md) · [Privacidad](docs/PRIVACIDAD.md) · [Accesibilidad](docs/ACCESIBILIDAD.md) ·
> [Datos](docs/DATOS.md) · [API](docs/API.md)

## Para quién

- **Personas con discapacidad motriz, visual o auditiva:** quien va en silla de ruedas, quien necesita avisos por
  voz y quien necesita avisos visuales.
- **Quien evita escaleras:** personas mayores, con muletas, con un carrito de bebé o con maletas.
- **El personal de estación y del CAU,** que trabaja como hoy: una llamada y una confirmación. Vía Libre les quita
  trabajo de teclear y de avisar uno a uno.

**Marta** (usuaria ficticia) va en silla de ruedas y coge cada mañana la C-4 de Parla de las 7:55 hasta Atocha.
A las 7:38 se para el ascensor de su andén en Atocha (vía 6), y el jefe de estación llama al CAU.
A las 7:41, todavía en casa, Marta recibe el aviso: 42 minutos antes de descubrirlo en el andén.
Sigue hasta Sol, vuelve en la C-3 y llega a Atocha a las 8:37 por la vía 7 (+14 min), en vez de quedarse atrapada.

## El problema

Cuando se avería un ascensor de Cercanías, quien no puede usar escaleras se entera al llegar. En noviembre de 2026,
una avería de ascensor tardó de mediana **11,8 horas** en resolverse (692 averías de elevadores en un mes). Renfe ya
publica avisos de ascensores en su feed en tiempo real, pero en texto libre, por estación y sin decir qué hacer.

## La solución

1. **Comunica.** Los viajeros lo ven primero (Pulso, simulado: con 3 o más que marcan la avería se prepara la
   alternativa, sin enviarla) y el personal de estación llama al CAU, como hoy. *La persona usuaria no tiene que hacer
   nada.*
2. **Tipifica.** La IA transcribe la llamada y propone los campos; el código los comprueba con el horario, el
   inventario y la tipología de Renfe; si algo no está claro, pregunta. *El aviso sale bien a la primera: la estación,
   el ascensor y el andén correctos.*
3. **Confirma.** El operador confirma y la avería queda registrada (IRIS, simulado). Si también estaba en Pulso,
   gana IRIS y no se duplica. Prioridad por regla: andén sin acceso → Alto; en hora punta o repetida en 7 días →
   Crítico. *Una persona ha revisado lo que le va a llegar: no recibe avisos falsos.*
4. **Avisa.** Solo a quien pasa por ese andén, 8 minutos antes de salir de casa (o en cuanto se registra la avería, si
   ya es más tarde: Marta, a las 7:41 para salir a las 7:45), con qué hacer: otro ascensor, otro tren con su hora de
   llegada u otra estación accesible, y qué datos usa y de cuándo («Ascensor de la vía 7 · en servicio · confirmado en
   IRIS · 7:41»; lo no confirmado dice «sin confirmar»). Por voz paso a paso o con aviso visual y vibración, según lo
   que necesite (`/tres-personas`). *Se entera en casa, no en el andén, y sabe a qué hora llegará.*
5. **Cierra.** Cuando la estación confirma la reparación, «Vía libre». *Sabe que mañana puede volver a su camino de
   siempre.*

**Fase 2 (14/12, tarde)**

- **Pedir asistencia a Renfe Atendo (simulado):** formulario accesible en las pantallas 5 y 6 (estación, tipo de ayuda,
  punto de encuentro, tren y hora precargados). No envía nada a Renfe ni promete la asistencia.
- **Canal del aviso y «Mis rutas habituales»:** en el alta, «En la app» o «Por WhatsApp · simulado» (no se pide ni se
  guarda ningún número) y la lista de trayectos guardados con origen, destino, hora y canal («Usuarios ficticios»).
- **Texto grande y contraste alto:** interruptor junto a «Lectura fácil» (letra de 20 px, texto #0D0F12 sobre blanco,
  bordes de 2 px), recordado en el navegador. `pnpm a11y` lo mide también activado.
- **Rutas sin escalones a cualquier estación del piloto:** en `/camino`, origen y destino entre las estaciones de
  `estaciones.json` y las paradas de la C-3 y la C-4; `planAlternativo` con la hora del reloj de la demo (o «No hay ruta
  sin escalones: pide asistencia»).

**Viajera (14/12, 16:30–17:00)**

- **Inicio:** «Hoy Vía Libre ha ayudado a N personas · simulado» (trayectos avisados en la demo + asistencias
  simuladas), «Mis rutas habituales» con «Añadir» desde el resultado de una ruta y «Recientes» (últimas 5 búsquedas, en
  `localStorage`). Usuarios ficticios.
- **Próximos trenes:** en el resultado de una ruta, los 4 siguientes de esa línea y sentido desde la hora del reloj de
  la demo, del GTFS real de Renfe, con «tren accesible» en icono y texto. Fuente: «Horario GTFS de Renfe (CC BY 4.0)».
- **Reportar incidencia (Pulso · simulado):** en `/camino`, estación, qué falla, cuál (de `estaciones.json`) y texto
  de 280 caracteres como máximo, validado con zod en el servidor. Queda «pendiente de confirmar» hasta 3 reportes o la
  confirmación del personal en IRIS; nunca cambia una ruta a «accesible». Sin datos personales.
- **SOS:** botón fijo en la cabecera de la viajera. Abre un diálogo modal (foco atrapado, Escape cierra) con «Llamar al
  112» (real), «Avisar al personal de la estación · simulado» y «Solicitar asistencia Renfe Atendo».

**Fase 2 · ruta interior (rama `fase-2-ruta-interior`, 14/12 tarde, solo en preview)**

Preview de Vercel (protegida; producción no cambia): https://via-libre-7my88clm3-hugovaler-7692s-projects.vercel.app/tu-viaje

- **Bloque 1 · Panel «Tu viaje» (`/tu-viaje`, móvil primero):** origen, destino y hora (formulario GET, funciona sin
  JavaScript), precargado con Marta: Parla → Atocha, C-4 de las 7:55, aviso a las 7:41, alternativa por Sol en la C-3 de
  las 8:32, llegada a las 8:37 por la vía 7. Tramos con su línea y horas del GTFS real, «tren accesible» (icono + texto)
  solo si `wheelchair_accessible = 1`, próximos 4 trenes de cada tramo, «Paso por estaciones» (inicio, transbordo y
  final con su estado) y «Guardar como ruta habitual», «Pedir asistencia» (Renfe Atendo, simulado) y «SOS». Regla
  `veredictoRecorrido` (`lib/reglas/viaje.ts`, con pruebas): «Todo el recorrido es sin escalones» solo si estaciones,
  ascensores y todos los trenes constan como accesibles; un tren C-5 o un ascensor averiado → «Recorrido no accesible»;
  un dato que falta → «Sin confirmar».
- **Bloque 2 · Ruta dentro de la estación en 3D:** en Sol y Atocha (las estaciones de `datos/estaciones.json`), A ·
  Origen y B · Destino, camino sin escalones en verde por los ascensores (`rutaInterior`), el ASCEN-03-C averiado en
  carmesí con ✗, filtro de plantas con los niveles del CRTM, «Ruta», «Solo ruta», «Cámara 360º» y «Trenes» del horario
  GTFS (animación simulada, con pausa y quietos con movimiento reducido). Debajo, la misma ruta como lista numerada y
  «Recorrido supuesto: sin plano oficial». three.js servido desde el proyecto. Parla no tiene niveles en el piloto: sin plano.
- **Bloque 3 · Calidad y material:** `pnpm test` (93), `pnpm a11y` con `/tu-viaje` (114 mediciones, 0 graves),
  `pnpm build`; capturas `11-tu-viaje.png` y `12-ruta-interior-3d.png` (escritorio y móvil) y vídeo
  `presentacion/demo-fase-2.mp4` (59 s, 1920 × 800, sin audio, con rótulos) grabado contra la preview
  (`scripts/video-tu-viaje.mts`).

## Arquitectura

![Arquitectura de Vía Libre: estación, CAU, servidor, viajera y fuentes externas](docs/diagramas/arquitectura.svg)

**El modelo propone, el código comprueba y la persona decide.** Detalle, seguridad, privacidad y accesibilidad en
[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md); cada función y endpoint en [lib/README.md](lib/README.md).

| Quién | Qué hace | Dónde |
|---|---|---|
| **El modelo** (Groq, `openai/gpt-oss-120b`, salida estructurada estricta) | Lee la transcripción y propone los campos: estación, elemento, andén, estado, personas dentro, si es apertura o cierre. Nada más. | `lib/modelo/` |
| **Las reglas** (funciones puras con pruebas) | Comprueban cada campo con el horario (GTFS), el inventario y el modelo de estaciones; detectan duplicados; calculan qué andenes se quedan sin camino sin escalones, la prioridad, a quién avisar y a qué hora, el plan alternativo con trenes reales y el esquema de la estación. | `lib/reglas/` |
| **La persona** (operador del CAU) | Responde lo que está en duda, registra en IRIS, confirma el cierre. Sin su confirmación no se registra, avisa ni cierra nada. | Pantallas `/cau` |

Las pantallas llaman al servidor con Server Actions (`app/acciones.ts`): las claves (`GROQ_API_KEY`,
`VL_CLAVE_OPERADOR`) viven solo en las variables de entorno del servidor y nunca llegan al navegador.

## Cómo ejecutarlo

Node 20.9 o posterior y pnpm:

```bash
pnpm install
cp .env.example .env.local   # y rellena GROQ_API_KEY y VL_CLAVE_OPERADOR (opcionales, ver abajo)
pnpm dev          # http://localhost:3000/cau (CAU) y http://localhost:3000/ (viajera)
pnpm test         # pruebas de las reglas, el modelo, las fuentes y la API (sin llamar a Groq)
pnpm build        # descarga los datos (pnpm datos) y compila con comprobación de tipos
pnpm a11y         # axe-core en 7 rutas, móvil y escritorio, claro y oscuro (por defecto, contra producción)
pnpm capturas     # capturas del escenario A en presentacion/capturas/ (escritorio y móvil)
pnpm atocha3d     # Atocha en 3D: sin peticiones a CDN externos y axe (escritorio y móvil)
```

- **Sin `GROQ_API_KEY`**, la clasificación usa las respuestas guardadas del modelo (`datos/demo/`) y lo dice
  («Respuesta guardada»).
- **Sin `VL_CLAVE_OPERADOR`**, registrar y cerrar responden 503 y la demo sigue con su copia guardada.
- **Demo:** en `/cau`, elige un escenario («A · Atocha, 7:38», «B · Sol también falla», «C · Escalera ESCM-37»),
  pulsa «Clasificar», responde lo pendiente, registra, mira los viajeros afectados y lo que recibe la viajera, y
  cierra con la llamada de cierre. El reloj es simulado («Avanzar»). Si la red o la API fallan, cada paso sigue con
  la respuesta guardada y lo indica.

Los logotipos de Renfe (`public/marca/`) no están en el repositorio; sin ellos la web funciona y muestra el texto
alternativo.

## Qué es real, simulado o supuesto

| Real | Simulado | Supuesto |
|---|---|---|
| Horarios y trenes accesibles (GTFS de Renfe del 14/12), avisos y retrasos de hoy (GTFS-RT), andenes y accesibilidad (CRTM), códigos ASCEN, cifras de noviembre, la respuesta del modelo (en directo) | Pulso (reportes de viajeros), IRIS («IRIS · simulado», en memoria), el CAU, las llamadas (texto de demo, sin micrófono), los usuarios y trayectos («Usuarios ficticios»), la regla de prioridad, el reloj de la demo | Qué ascensor une cada nivel y el esquema de cada estación («Supuesto: sin plano oficial») |

## Datos y atribución

- Origen de los datos: **Renfe Operadora** (data.renfe.com, CC BY 4.0; GTFS-RT de Renfe).
- **Powered by [CRTM](https://www.crtm.es/)**: red de estaciones M5_Red, datos del 29/05/2026.
- Mapas: © colaboradores de OpenStreetMap (ODbL).
- El Excel de incidencias y el inventario de ascensores los facilitó Renfe para el hackathon: **no se publican**;
  solo cifras agregadas.

## Licencia

Código bajo licencia **MIT** (ver `LICENSE`). Las marcas y logotipos de Renfe **no** están cubiertos por esta
licencia: se usan con autorización de la organización del hackathon. Los datos conservan su propia licencia.

## Equipo

[Nombres, solo si todos lo autorizan.]
