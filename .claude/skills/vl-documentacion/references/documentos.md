# Contenido mínimo de cada documento

Cada documento empieza con una línea de estado: `> Estado a DD/MM HH:MM · modalidad M_ · construido / simulado /
propuesta`. Ninguno pasa de unas 2 páginas: el jurado no lee más.

## TECNICA.md
1. Pila con versiones reales (`package.json`): Next.js, TypeScript, Vitest, zod, Leaflet, SDK de Groq (modelo `openai/gpt-oss-120b`).
2. Carpetas y qué hay en cada una (árbol de 2 niveles).
3. Cómo ejecutarlo: `pnpm install`, `pnpm dev`, `pnpm test`, variables de entorno (nombres, nunca valores).
4. Pruebas: cuántas hay, qué cubren y el resultado de la última ejecución.
5. Modo demo: cómo se lanzan los escenarios.

## ARQUITECTURA.md
1. Qué resuelve en una línea.
2. Principio: «el modelo propone, el código comprueba y la persona decide».
3. Diagrama `arquitectura.svg` y una tabla de componentes con su estado.
4. Diagrama `secuencia-averia.svg`: llamada → clasificación → reglas → confirmación → aviso → cierre.
5. Reglas deterministas (`lib/reglas/`): una fila por función, con su entrada, su salida y la prueba que la cubre.
6. Fuentes externas (`lib/fuentes/`): URL, licencia, caché, tiempo de espera y qué pasa si falla.
7. Decisiones y alternativas descartadas (3–5, con el motivo).

## FUNCIONAL.md
1. Personas: Marta (viajera en silla de ruedas), operador del CAU y personal de estación.
2. Recorrido de Marta con horas reales del GTFS (diagrama `recorrido.svg`).
3. Pantallas: tabla con ruta (`/cau`, `/`, `/camino`…), qué ve cada persona y su estado.
4. Qué pasa si falla también la alternativa (escenario B) y cómo se cierra la avería.
5. Lo que no hace (alcance), dicho claro.

## SEGURIDAD.md
1. Diagrama `fronteras.svg`: navegador / servidor de Vercel / API de Groq / fuentes públicas.
2. Secretos: qué variables hay, dónde viven y que nunca llegan al cliente.
3. Entradas no fiables (texto de la llamada, feeds externos) → validación zod; el modelo no ejecuta acciones.
4. Inyección de instrucciones: la transcripción va como dato y la salida del modelo pasa por las reglas.
5. Límites: tamaño máximo de entrada, tiempo máximo de espera y límite de peticiones, si los hay.
6. Tabla de amenazas (STRIDE abreviado): amenaza · mitigación · estado.

## PRIVACIDAD.md
1. Diagrama `datos-personales.svg`: qué dato personal entra (perfil de movilidad, trayecto habitual), dónde vive y
   cuándo se borra.
2. Minimización: el perfil es «sin escalones» o «evito escaleras», nunca un diagnóstico.
3. En la demo, todos los usuarios son ficticios, y así se indica.
4. RGPD: base legal propuesta (consentimiento), derechos y categoría especial (salud) → por qué evitamos guardarla.

## ACCESIBILIDAD.md
Tabla de criterios WCAG 2.2 AA comprobados, con la columna «cómo se comprobó» (teclado, lector de pantalla,
contraste medido, 44 px, sin depender solo del color, lectura fácil, voz de salida).

## DATOS.md
1. Diagrama `fuentes.svg`.
2. Tabla de fuentes: nombre, URL, licencia, fecha de descarga, campos usados y problemas encontrados.
3. Datos de Renfe no abiertos: qué son, por qué no se publican y qué agregados sí (`datos-publicos/`).
4. Filtros escritos de cada cifra que aparezca en la presentación.
5. Atribuciones.

## API.md
Tabla `método · ruta · qué devuelve · ejemplo`, con un ejemplo real sacado de ejecutar el endpoint (`curl`), no
inventado. Formato de las alertas GTFS-RT estructuradas (`ACCESSIBILITY_ISSUE`).
