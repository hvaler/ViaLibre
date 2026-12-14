# Vía Libre · Accesibilidad

> Estado a 14/12 13:50 · modalidad M3 · construido · referencia WCAG 2.2 AA (EN 301 549)

## Medición automática con axe-core

**7 rutas · 0 fallos graves · 14/12/2026, 13:43** (producción, `https://via-libre-one.vercel.app`).

**Actualización Fase 2 · 14/12/2026, 16:30:** 96 mediciones · 0 fallos graves (build de producción en local). Se
añaden un tercer tema, «grande» (interruptor «Texto grande y contraste alto» activado), y tres estados: formulario de
asistencia abierto, acuse de la solicitud y ruta sin escalones calculada en `/camino`.

`pnpm a11y` recorre con Playwright y axe-core (`@axe-core/playwright`, reglas WCAG 2.0, 2.1 y 2.2, niveles A y AA)
las rutas `/`, `/camino`, `/via-libre`, `/tres-personas`, `/cau`, `/cau/resultados` y `/cau/escala`. Lo hace en
móvil (390 × 844) y escritorio (1440 × 900), en modo claro y oscuro. Primero mide cada ruta sin estado. Después
recorre el escenario A completo y mide las pantallas con contenido: clasificación, afectados, aviso, nuevo camino,
cierre y vía libre. Son 52 mediciones. El script termina con error si hay algún fallo `serious` o `critical`.

| Ruta | Estado | Mediciones (2 tamaños × 2 temas) | Fallos graves | Fallos menores |
|---|---|---|---|---|
| `/` | sin estado (alta) y con aviso | 8 | 0 | 0 |
| `/camino` | sin estado y con el plan de Marta | 8 | 0 | 0 |
| `/via-libre` | sin estado y tras el cierre | 8 | 0 | 0 |
| `/tres-personas` | — | 4 | 0 | 0 |
| `/cau` | pasos 1, 2, 3 y 4 | 16 | 0 | 0 |
| `/cau/resultados` | — | 4 | 0 | 0 |
| `/cau/escala` | — | 4 | 0 | 0 |

**Lo que se corrigió:** la primera pasada dio 4 fallos graves (uno por combinación) en `/camino`:
`nested-interactive`. El contenedor del mapa tenía `role="img"`, pero dentro están los botones de zoom y los enlaces
de atribución de Leaflet. Ahora es una región con nombre («Mapa del camino. …»). La misma información está en la
lista de pasos.

**Excepciones y límites:**

- axe comprueba de forma automática una parte de WCAG. El teclado, el orden del foco, los textos alternativos con
  sentido y la lectura fácil se revisaron a mano con Playwright (ver la tabla de abajo).
- Las teselas de OpenStreetMap son imágenes de terceros: no se puede garantizar su contraste. Por eso el plan nunca
  depende solo del mapa.
- La voz depende del sistema: el idioma es-ES lo da el sistema operativo y puede no estar instalado.
- iPhone no vibra desde la web: no existe `navigator.vibrate`. La pantalla lo dice en texto y el aviso se ve igual.

## Movimiento y voz

- Con `prefers-reduced-motion` no hay animaciones: la regla CSS es global (incluido Leaflet), y el mapa desactiva
  zoom animado, fundidos e inercia. Se comprobó con `document.getAnimations()` = 0 en `/cau`, `/`, `/camino`,
  `/via-libre` y `/cau/resultados`. La transcripción de la llamada aparece entera, sin escribirse palabra a palabra.
- «Escuchar» (Luis, `/tres-personas`) se puede parar («Parar») y repetir («Escuchar» repite el paso actual).
  «Siguiente paso» y «Paso anterior» leen el paso nuevo.
- Si el navegador no tiene síntesis de voz, la pantalla dice «Este navegador no puede leer en voz alta. Los pasos
  están escritos aquí, uno a uno.» y el botón queda como «Escuchar (no disponible)». Sin vibración dice «Este
  navegador no puede hacer vibrar el móvil (en iPhone, la web no puede). El aviso se ve en pantalla.» Las dos cosas
  se comprobaron con Playwright, quitando `speechSynthesis` y `navigator.vibrate`.

## Criterios WCAG 2.2

| Criterio WCAG 2.2 | Qué hace Vía Libre | Cómo se comprobó |
|---|---|---|
| 1.1.1 Contenido no textual | El mapa tiene descripción y la lista de pasos dice lo mismo; el esquema de niveles es un SVG con `role="img"`, `<title>`, `<desc>` y una lista numerada debajo | Revisión del código y lectura del árbol de accesibilidad con Playwright |
| 1.3.1 Información y relaciones | Tablas con `th scope`, pestañas con `role="tab"`/`tabpanel`, formularios con `fieldset` y `label` | Revisión del código y del árbol de accesibilidad |
| 1.4.1 Uso del color | Nunca solo color: averiado = carmesí + ✗ + «averiado»; funciona = ✓ + «funciona»; tu camino = borde verde + «tu camino»; dudas con icono y «Por confirmar» | Capturas del 14/12 en las tres pantallas de la viajera y el CAU |
| 1.4.3 Contraste (mínimo) | Texto 4,5:1 o más; el verde `#44846B` nunca lleva texto encima; diagramas validados | `validar_svg.py` (7/7 diagramas) y contrastes de marca calculados |
| 1.4.4 y 1.4.10 Cambio de tamaño y reajuste | Móvil primero a 390 px sin desplazamiento horizontal | `scrollWidth` = ancho de la ventana a 390 px (Playwright, 14/12) |
| 2.1.1 Teclado | Todo el CAU y la app se usan con teclado; las pestañas se mueven con las flechas | Recorrido con teclado |
| 2.4.1 Evitar bloques | Enlace «Saltar al contenido» en todas las páginas | Revisión del código |
| 2.4.7 y 2.4.11 Foco visible y no tapado | Contorno de foco visible; la barra fija inferior no tapa el contenido | Revisión visual |
| 2.5.8 Tamaño del objetivo | 44 px o más, también el zoom del mapa | Revisión del CSS |
| 3.3.1 y 3.3.2 Errores y etiquetas | Errores con texto («Sin conexión con el servidor: se usa la respuesta guardada»); el botón de registro bloqueado dice por qué | Prueba con la red cortada (Playwright) |
| 4.1.3 Mensajes de estado | Avisos y resultados en regiones `aria-live` | Revisión del código |

## Más allá de WCAG

- **Lectura fácil:** las tres respuestas («Qué pasa», «Qué hacer», «¿Llegaré?») con frases cortas y la acción
  primero, en la línea de UNE 153101 EX; interruptor «Lectura fácil» con la tipografía Atkinson Hyperlegible.
- **Leer en voz alta:** síntesis de voz del navegador (solo salida, es-ES), con las horas dichas como se dicen («8 y
  37»).
- **Una avería, tres personas (`/tres-personas`):** para discapacidad visual, el plan en tres pasos con «Escuchar» y
  «Siguiente paso» (síntesis de voz, solo salida; «La app no conoce tu posición dentro de la estación: avanzas tú»);
  para discapacidad auditiva, aviso visual con icono de vibración (`navigator.vibrate` si existe) y el texto de la
  megafonía. Botones de 44 px o más, foco visible y orden de tabulación comprobados con Playwright a 390 px el 14/12.
- **Transparencia:** cada alternativa dice qué datos usa y de cuándo; lo no confirmado dice «sin confirmar», con icono
  y texto, y el viaje no se da por accesible.
- **Movimiento reducido** (`prefers-reduced-motion`) y modo oscuro.
- **Texto grande y contraste alto:** interruptor junto a «Lectura fácil»: letra base de 20 px, solo texto #0D0F12
  sobre blanco y bordes de 2 px. Se recuerda en el navegador. `pnpm a11y` lo mide también activado.
- **Pedir asistencia a Renfe Atendo (simulado):** formulario con `<label>` en cada campo, botones de 44 px, errores
  con ✗ y texto, foco en el título al abrir y vuelta al botón al cerrar (comprobado con Playwright el 14/12).
- **Personal del CAU:** una pregunta cada vez y con su motivo; nada se registra sin su confirmación.
