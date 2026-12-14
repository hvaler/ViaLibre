---
name: vl-pitch
description: Prepara el pitch de 5 minutos y la presentación de Vía Libre en PDF de 2304 × 960 px (formato obligatorio del Hackathon Renfe Digital). Tiene tres rutas, Claude Design, HTML exportado a PDF con Chrome desde Claude Code y Gamma para borradores, y controla tiempos, guion por persona y cifras con fuente. Úsala siempre que pidan «pitch», «presentación», «diapositivas», «slides», «deck», «PDF de la presentación», «guion de la demo», «ensayo», «cronometrar», «Gamma» o «P0/P1/P2/P3/P4».
---

# Pitch y presentación de Vía Libre

## Lo que no se negocia (Reglas y Preguntas frecuentes de Taikai)

- **Pitch de 5 minutos**: aviso en el minuto 4, corte en el 5. Se ensaya a 4:30 para tener margen.
- **Presentación en PDF de 2304 × 960 px** (2,4:1), entregada a las **18:00**. La descripción de 400 palabras se
  entrega a las 17:45.
- **Sin voz en directo** (no hay micrófono para la demo): la demo usa la transcripción preparada.
- A las **16:45 se congela** el producto: después solo se ensaya.
- Roles: **Silvia abre y cierra**, **Chus cuenta la historia de Marta**, la persona al teclado lleva la demo.

## Guion de 5 minutos (plantilla)

| Tiempo | Quién | Bloque | Diapositiva |
|---|---|---|---|
| 0:00–0:30 | Silvia | Gancho: una persona, una hora y un ascensor parado | 1 portada |
| 0:30–1:20 | Chus | La historia de Marta, con horas reales | 2 Marta |
| 1:20–1:50 | Silvia | «El dato ya existe. Solo falta que llegue a Marta» | 3 hueco |
| 1:50–3:30 | Teclado (y Chus narra) | Demo: llamada → confirmación → aviso → alternativa → cierre | 4 demo (o la URL en vivo) |
| 3:30–4:10 | Silvia | Cifras con fuente (impacto) y por qué es viable en Renfe | 5 cifras, 6 cómo encaja |
| 4:10–4:40 | Silvia | Qué hace falta para el piloto y cierre | 7 cierre |
| 4:40–5:00 | — | Margen | — |

Ajusta los bloques a lo construido (`git log`, URL de Vercel), pero mantén la demo en 1:40 como máximo. Si la demo
en vivo falla, se pasa a la diapositiva 4 con capturas sin decir nada: por eso siempre existe.

Cada diapositiva lleva **una idea** y como mucho 12 palabras de texto en grande; el resto lo dice quien habla. Las
notas del orador van en `presentacion/guion.md`, con el tiempo acumulado al margen.

## Fuentes del contenido (no inventar)

Lee, por este orden: `docs/04-GUION-MAQUETA.md` o `docs/FUNCIONAL.md` (historia y horas), `datos-publicos/*.json`
(cifras de M2: `resumen.json`, `prioridad.json`, `trayecto-marta.json`), `README.md` y la URL desplegada. Cada cifra
de una diapositiva lleva su fuente en pequeño («Excel de incidencias de Renfe · filtro escrito en DATOS.md»). Si una
cifra no está en esos archivos, no va en la diapositiva. Pregunta antes.

Tono: **soluciones, no culpas**. No se dice «Renfe se contradice». Se dice «Vía Libre comprueba que todo el viaje
es accesible (estación, ascensor y tren) antes de recomendar nada».

## Tres rutas para el PDF

Elige según la hora y lo que funcione. Detalle de cada una en `references/rutas.md`.

1. **Claude Design (principal).** Es el proyecto de presentación con la marca cargada. Se pega el prompt P0…P4 de
   `prompts/PRESENTACION.md` y se exporta en PDF. Comprueba siempre el tamaño del PDF exportado con el script.
2. **HTML → PDF con Chrome (respaldo seguro, desde Claude Code).** Se escribe `presentacion/index.html` con una
   `<section class="diapo">` de 2304 × 960 por diapositiva y se ejecuta:
   ```bash
   python -I .claude/skills/vl-pitch/scripts/html_a_pdf.py presentacion/index.html presentacion/via-libre.pdf
   ```
   El script usa Chrome o Edge en modo headless y comprueba el tamaño y el número de páginas.
3. **Gamma (borrador rápido o segunda opinión).** El conector oficial de Gamma no tiene el formato 2304 × 960
   (solo 16x9 y otros). Sirve para generar ideas o una versión para compartir, **no para el PDF oficial**. Si se
   usa, se pasa el guion como texto y la marca en `additionalInstructions`, y no se gastan créditos sin pedirlo.

## Comprobación final (antes de las 18:00)

```bash
python -I .claude/skills/vl-pitch/scripts/html_a_pdf.py --comprobar presentacion/via-libre.pdf
```

- Tamaño 2304 × 960 px (1728 × 720 pt) en todas las páginas.
- Ninguna cifra sin fuente. La URL de la app y la del repo aparecen en la última diapositiva.
- Contraste: texto sobre C-5 (`#FECB00`) o C-10 (`#BCCF00`) siempre oscuro, y nunca texto sobre el verde `#44846B`.
- Ensayo cronometrado: dos pasadas por debajo de 4:45.
- Commit: `Presentación vN: …` y el PDF en `presentacion/`.
