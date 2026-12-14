# Vía Libre · Accesibilidad

> Estado a 14/12 13:35 · modalidad M3 · construido · referencia WCAG 2.2 AA (EN 301 549)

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
- **Personal del CAU:** una pregunta cada vez y con su motivo; nada se registra sin su confirmación.
