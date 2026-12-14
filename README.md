# Vía Libre

**Que una avería no decida quién puede viajar.**

Hackathon Renfe Digital 2026 · Reto 03, Accesibilidad e inclusión · Equipo 4 · 14/12/2026 · Modalidad [M1 / M2 /
M3: se fija a las 17:45].

> **[Vía Libre en Vercel](https://via-libre-one.vercel.app)** (CAU: [/cau](https://via-libre-one.vercel.app/cau) ·
> viajera: [/](https://via-libre-one.vercel.app/)) · [Notebook M2](analisis/m2-incidencias.ipynb) ·
> Código: [github.com/hvaler/ViaLibre](https://github.com/hvaler/ViaLibre)

## El problema

Cuando se avería un ascensor de Cercanías, quien no puede usar escaleras se entera al llegar. En noviembre de 2026,
una avería de ascensor tardó de mediana **11,8 horas** en resolverse (692 averías de elevadores en un mes). Renfe ya
publica avisos de ascensores en su feed en tiempo real, pero en texto libre, por estación y sin decir qué hacer.

## La solución

1. **Comunica.** El personal de estación llama al CAU, como hoy.
2. **Tipifica.** La IA transcribe la llamada y propone los campos; el código los comprueba con el horario, el
   inventario y la tipología de Renfe; si algo no está claro, pregunta.
3. **Confirma.** El operador confirma y la avería queda registrada (IRIS, simulado).
4. **Avisa.** Solo a quien llega a ese andén, 15 minutos antes de salir de casa, con qué hacer: otro ascensor, otra
   posición en el tren u otra estación accesible.
5. **Cierra.** Cuando la estación confirma la reparación, «Vía libre».

## Arquitectura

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
| Horarios y trenes accesibles (GTFS de Renfe del 14/12), avisos y retrasos de hoy (GTFS-RT), andenes y accesibilidad (CRTM), códigos ASCEN, cifras de noviembre, la respuesta del modelo (en directo) | IRIS («IRIS · simulado», en memoria), el CAU, las llamadas (texto de demo, sin micrófono), los usuarios y trayectos («Usuarios ficticios»), la regla de prioridad, el reloj de la demo | Qué ascensor une cada nivel y el esquema de cada estación («Supuesto: sin plano oficial») |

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
