# Rutas para generar la presentación

## 1. Claude Design

- Proyecto «Presentación Vía Libre», distinto del de la maqueta, con `diseno/` cargado (logos, colores y
  `datos-clave.md`).
- Prompts por versión en `prompts/PRESENTACION.md`: P0 (12:15, esqueleto), P1 (13:15, con M1), P2 (15:30, con
  cifras de M2), P3 (16:45, congelada) y P4 (17:30, ajuste fino tras el ensayo).
- Exportar en PDF. Si Claude Design no deja fijar 2304 × 960, exportar en HTML y pasar por la ruta 2.

## 2. HTML → PDF con Chrome (Claude Code)

Estructura mínima de `presentacion/index.html`:

```html
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Vía Libre · Hackathon Renfe Digital 2026</title>
<style>
  @page { size: 2304px 960px; margin: 0; }
  html, body { margin: 0; }
  .diapo { width: 2304px; height: 960px; box-sizing: border-box; padding: 96px 128px;
           page-break-after: always; overflow: hidden; position: relative;
           font-family: system-ui, "Segoe UI", Roboto, sans-serif; color: #0D0F12; background: #FFFFFF; }
  .diapo h1 { font-size: 112px; line-height: 1.05; margin: 0; }
  .diapo p  { font-size: 48px; line-height: 1.3; }
  .fuente   { position: absolute; left: 128px; bottom: 48px; font-size: 24px; color: #40474E; }
  .portada  { background: #5B064B; color: #FFFFFF; }
</style>
</head>
<body>
  <section class="diapo portada"><h1>Vía Libre</h1><p>…</p></section>
  <section class="diapo"><h1>…</h1><p class="fuente">Fuente: …</p></section>
</body>
</html>
```

- Las imágenes y los SVG van en archivos locales (`presentacion/img/`), sin depender de la red.
- Los diagramas de `docs/diagramas/*.svg` se pueden reutilizar tal cual con `<img src="../docs/diagramas/…">`.
- Capturas de la app: con la herramienta de capturas del navegador (Playwright), a 2304 × 960 o recortadas.
- Para revisarla en pantalla: abrir el HTML en el navegador. Cada `<section>` es una diapositiva.

## 3. Gamma (conector oficial)

- Herramienta `generate` con `format: "presentation"`, `textMode: "generate"` y `textOptions.language: "es-es"`.
  Si se quiere exportar, `exportAs: "pdf"`.
- Dimensiones disponibles: 16x9, 4x3, fluid, letter, a4, pageless, 1x1, 4x5 y 9x16. **No hay 2,4:1**, así que no
  sirve para la entrega oficial.
- Marca: `get_themes` no tiene un tema de Renfe. Se describe en `additionalInstructions` (morado `#5B064B`, fondo
  claro, sin fotos de stock de personas en silla de ruedas, tono sobrio).
- Gasta créditos de la cuenta de Gamma: solo si el equipo lo pide.
