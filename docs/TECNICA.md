# Vía Libre · Documentación técnica

> Estado a 14/12 13:35 · modalidad M3 · construido (web, reglas, API, modelo) / simulado (IRIS, usuarios) / propuesta (escala)

![Pila técnica y carpetas](diagramas/pila.svg)

## Pila (versiones de `package.json`)

| Pieza | Versión | Para qué |
|---|---|---|
| Next.js (App Router) | 16.5.1 | Páginas, API REST (`app/api/`) y Server Actions (`app/acciones.ts`), en Vercel |
| React | 19.3.1 | Pantallas del CAU y de la viajera |
| TypeScript (estricto, `noUncheckedIndexedAccess`) | 7.0 | Todo el código |
| zod | 4.6 | Validación de entradas, fuentes externas y salida del modelo |
| Leaflet | 1.9.4 | Mapa de la viajera, con teselas de OpenStreetMap |
| Vitest | 5.1 | Pruebas |
| fflate | 0.8 | Descomprimir el GTFS al compilar |
| Groq | `openai/gpt-oss-120b` | Clasificación de la llamada por `fetch` desde el servidor (sin SDK), salida estructurada estricta |

Gestor: pnpm 12. Node 20.9 o posterior. Notebook M2: Python 3 con pandas, openpyxl y matplotlib.

## Carpetas

```
app/                 páginas (/, /camino, /via-libre, /cau, /cau/resultados, /cau/escala)
  api/               API REST propia (ver API.md)
  acciones.ts        Server Actions: lo único que llaman las pantallas
components/          una pieza por pantalla (cau/, viajera/) y el estado de la demo (Demo.tsx)
lib/
  reglas/            funciones puras con pruebas: el código que decide
  fuentes/           adaptadores de GTFS, GTFS-RT y CRTM (caché, tiempo máx., zod, copia fechada)
  modelo/            clasificación con Groq y respuestas guardadas
  servidor/          IRIS · simulado, servicios de la API, vistas de pantalla, cabeceras y límites
  demo/              tipos compartidos y los tres escenarios
datos/               copias fechadas de las fuentes, modelo de estaciones (estaciones.json) y demo/
datos-publicos/      agregados del notebook M2 (lo único publicable de los datos de Renfe no abiertos)
analisis/            notebook M2 y su página de resultados
docs/                esta documentación y diagramas/ (SVG generados con diagramas/generar.py)
```

## Cómo ejecutarlo

```bash
pnpm install
cp .env.example .env.local    # nombres de las variables; los valores no van nunca a git
pnpm dev                      # http://localhost:3000/cau y http://localhost:3000/
pnpm test                     # pruebas
pnpm build                    # prebuild: pnpm datos (descarga GTFS y CRTM y guarda copias fechadas)
pnpm a11y [URL]               # axe-core: 7 rutas × móvil/escritorio × claro/oscuro + escenario A
pnpm capturas [URL]           # PNG del escenario A en presentacion/capturas/{escritorio,movil}
pnpm atocha3d [URL]           # /atocha-3d sin peticiones externas, axe y capturas en .cache/
# Si cambian las clases de public/atocha-3d/index.html, regenerar estilos.css una vez:
# npx tailwindcss@3.4.17 -i in.css --content public/atocha-3d/index.html -o public/atocha-3d/estilos.css --minify
```

| Variable | Dónde vive | Sin ella |
|---|---|---|
| `GROQ_API_KEY` | Vercel (Production y Preview) y `.env.local` | La clasificación usa la respuesta guardada y lo dice |
| `VL_CLAVE_OPERADOR` | Vercel (Production) y `.env.local` | Registrar y cerrar en la API responden 503 |
| `GROQ_MODEL` (opcional) | Igual | `openai/gpt-oss-120b` |

## Pruebas

`pnpm test`, última ejecución el 14/12 a las 13:30: **62 pruebas en 7 archivos, todas pasan**. No llaman a Groq: usan
las respuestas guardadas de `datos/demo/`.

| Archivo | Qué cubre |
|---|---|
| `lib/reglas/pulso.test.ts` | Pulso: 3 viajeros distintos validan, IRIS gana sin duplicados, sin IRIS no se avisa |
| `lib/reglas/reglas.test.ts` | Horario del GTFS real del 14/12, estación, elemento, duplicados, efecto, prioridad (mínimo Alto, hora punta y repetición en 7 días → Crítico), datos con hora de cada alternativa, plan de Marta (Sol + C-3 de las 8:32, llega a las 8:37, +14 min), viajeros afectados, cierre |
| `lib/reglas/esquema.test.ts` | Esquema de niveles de Atocha y Sol, camino sin escaleras, aviso por cambio de plan |
| `lib/modelo/clasificar.test.ts` | Clave solo en la cabecera, esquema estricto, `GROQ_MODEL`, respuesta guardada si falla, 10 s máx., transcripción delimitada como dato |
| `lib/fuentes/fuentes.test.ts` | Copias locales con su esquema, CRTM de Atocha con su fecha, avisos del GTFS-RT con estación y enlace, copia local si el feed no responde |
| `lib/servidor/http.test.ts` | Cuerpo con tope, IP del proxy, límite de peticiones, clave del operador |
| `lib/servidor/servicios.test.ts` | Cierre con la copia de la sesión de demo, sesión reservada de la API |

## Modo demo

En `/cau`, el selector «Escenario» carga uno de los tres de `datos/demo/escenarios.json`:

| Escenario | Llamada | Qué enseña |
|---|---|---|
| A · Atocha, 7:38 | Ascensor ASCEN-03-C, vía 6 | Aviso a Marta a las 7:41 y plan por Sol (llega a las 8:37) |
| B · Sol también falla | Ascensor 3 de Sol, 7:50 (Atocha sigue averiada) | «Tu plan cambia»: baja en Villaverde Bajo (8:14) y pide asistencia |
| C · Escalera ESCM-37 | Escalera de las vías 5 y 6, 7:35 | Solo avisa a quien «evita escaleras»: sale en ascensor, a su hora |

El reloj es simulado («Avanzar»). El modelo responde en directo; si fallan la red o la API, cada paso usa la
instantánea del escenario calculada con la respuesta guardada y muestra «Respuesta guardada».

Origen de los datos: Renfe Operadora (CC BY 4.0) · [Powered by CRTM](https://www.crtm.es) · © OpenStreetMap (ODbL).
