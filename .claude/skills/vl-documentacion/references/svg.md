# Diagramas SVG de Vía Libre

## Plantilla

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 560" role="img"
     aria-labelledby="t d" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif">
  <title id="t">Arquitectura de Vía Libre</title>
  <desc id="d">El personal de estación llama al CAU; el clasificador propone campos; las reglas comprueban;
    el operador confirma; el núcleo avisa a la app del viajero y publica el aviso GTFS-RT.</desc>
  <defs>
    <marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#40474E"/>
    </marker>
  </defs>
  <rect width="1200" height="560" fill="#FFFFFF"/>
  <!-- Zona (grupo) -->
  <rect x="24" y="24" width="360" height="200" rx="12" fill="#F1F2F8" stroke="#E5ECF1"/>
  <text x="44" y="56" font-size="18" font-weight="700" fill="#0D0F12">CAU · escritorio</text>
  <!-- Caja -->
  <rect x="44" y="76" width="320" height="64" rx="8" fill="#FFFFFF" stroke="#81005E" stroke-width="2"/>
  <text x="60" y="104" font-size="16" font-weight="600" fill="#0D0F12">Clasificador IA</text>
  <text x="60" y="126" font-size="14" fill="#40474E">Claude · salida estructurada</text>
  <!-- Flecha -->
  <path d="M364 108 H460" stroke="#40474E" stroke-width="2" fill="none" marker-end="url(#flecha)"/>
</svg>
```

- `viewBox` siempre; sin `width`/`height` fijos, para que escale en GitHub y en el PDF.
- `role="img"`, `<title>` y `<desc>`: el `<desc>` cuenta el diagrama en una o dos frases, para el lector de pantalla
  (el reto es de accesibilidad: el jurado puede mirarlo).
- Sin `<image>`, `<foreignObject>`, `<script>`, fuentes web ni `href` externos: el SVG debe verse sin red.
- Texto como `<text>`, nunca como trazos; tamaño mínimo 13 px en un viewBox de 1200 de ancho.
- Un diagrama, una idea. Si no cabe en 1200 × 700, son dos diagramas.

## Paleta (marca Renfe autorizada)

| Uso | Color | Texto encima |
|---|---|---|
| Morado principal (cabeceras, foco) | `#5B064B` | blanco |
| Morado medio (bordes de componente propio) | `#81005E` | blanco |
| Magenta (resaltado puntual) | `#9F0074` | blanco |
| Lila claro (fondo de zona) | `#EFE6EE` | `#0D0F12` |
| Texto principal | `#0D0F12` | — |
| Texto secundario / flechas | `#40474E` | — |
| Fondo de zona neutra | `#F1F2F8` | `#0D0F12` |
| Borde suave | `#E5ECF1` | — |
| Verde «vía libre» | `#44846B` | **solo borde o icono, nunca con texto encima** |
| Carmesí (avería, alerta) | `#D62D61` | blanco solo en 18 px o negrita |
| Azul (información, datos externos) | `#1C537F` | blanco |
| Línea C-4 / C-5 / C-10 | colores de línea | **C-5 `#FECB00` y C-10 `#BCCF00` solo con texto oscuro** |

## Convenciones de estado (nunca solo con color)

- **Construido:** borde continuo `#81005E` de 2 px.
- **Simulado:** borde discontinuo (`stroke-dasharray="6 4"`) y la palabra «simulado» en el texto.
- **Propuesta:** borde de puntos (`stroke-dasharray="2 4"`), fondo `#F1F2F8` y la palabra «propuesta».
- **Externo** (Renfe, CRTM, OSM): cilindro o caja con borde `#1C537F` y la licencia en texto pequeño.
- Leyenda abajo a la derecha siempre que se use más de un estado.

## Tipos de diagrama

- **Arquitectura:** zonas (Estación, CAU, Núcleo, Viajero, Externos) de izquierda a derecha, siguiendo el
  recorrido de la avería.
- **Secuencia:** columnas verticales por actor (Personal de estación, Operador CAU, Vía Libre, App de Marta) con la
  hora real en cada mensaje (7:38, 7:41, 7:42…).
- **Fronteras de confianza:** rectángulo discontinuo carmesí alrededor de lo que corre en el servidor; las claves
  solo dentro de esa frontera.
- **Recorrido:** línea de metro horizontal con las estaciones como círculos y el color de la línea; el tramo
  afectado en carmesí y la alternativa en verde (borde) con su texto.
