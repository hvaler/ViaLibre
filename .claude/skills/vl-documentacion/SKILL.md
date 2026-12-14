---
name: vl-documentacion
description: Genera o actualiza la documentación del repositorio Vía Libre en docs/ (técnica, arquitectura, funcional, seguridad, privacidad, accesibilidad, datos y API), con diagramas SVG propios en docs/diagramas/, a partir del código y los datos que existen de verdad. Úsala siempre que pidan «documenta», «docs», «arquitectura», «diagrama», «seguridad», «README técnico», «cómo funciona», «flujo», «documentación para el jurado», o al cerrar una modalidad (M1, M2, M3), aunque no digan la palabra «documentación».
---

# Documentación de Vía Libre con diagramas SVG

Un jurado del hackathon lee la documentación en pocos minutos y puntúa viabilidad (20) y alineamiento (30). Cada
documento debe responder **qué hay construido de verdad**, cómo se comprueba y qué es supuesto o propuesta. Una
documentación que promete más de lo que hay resta puntos: el jurado abre la URL y el repo.

## Antes de escribir: inventario real (5 min)

1. Lee `CLAUDE.md`, `README.md` y `docs/ARQUITECTURA.md` si existen.
2. Recorre el código: `app/` (rutas y páginas), `app/api/` (endpoints), `lib/reglas/`, `lib/fuentes/`, `datos/`,
   `datos-publicos/`, `analisis/`, pruebas (`*.test.ts`). Anota qué existe y qué no.
3. Ejecuta `pnpm test` (si hay pruebas) y apunta el resultado: «N pruebas, todas pasan» es un dato del documento.
4. Mira `git log --oneline` para saber qué modalidad está cerrada (`M1:`, `M2:`, `M3:`).

Clasifica cada pieza en **Construido** (hay código y funciona), **Simulado** (funciona con datos de demo, p. ej.
IRIS o usuarios) o **Propuesta** (no hay código). Esa etiqueta aparece en el texto y en los diagramas.

## Qué documentos generar

Genera los que falten o estén desfasados; no reescribas uno correcto. Plantillas y contenido mínimo de cada uno en
`references/documentos.md` (léelo antes de redactar).

| Archivo | Para quién | Diagrama SVG |
|---|---|---|
| `docs/TECNICA.md` | quien clona el repo | pila y carpetas (`pila.svg`) |
| `docs/ARQUITECTURA.md` | jurado técnico | vista general (`arquitectura.svg`), secuencia de la avería (`secuencia-averia.svg`) |
| `docs/FUNCIONAL.md` | jurado de negocio, Renfe | recorrido de Marta y del CAU (`recorrido.svg`) |
| `docs/SEGURIDAD.md` | jurado técnico | fronteras de confianza (`fronteras.svg`) |
| `docs/PRIVACIDAD.md` | jurado, legal | flujo de datos personales (`datos-personales.svg`) |
| `docs/ACCESIBILIDAD.md` | reto 03 | — (tabla WCAG 2.2 AA) |
| `docs/DATOS.md` | todos | fuentes y licencias (`fuentes.svg`) |
| `docs/API.md` | integradores | — (tabla de endpoints con ejemplo real) |

`README.md` enlaza todos los documentos y muestra `arquitectura.svg` arriba.

## Diagramas SVG

Se dibujan a mano en SVG (sin Mermaid ni librerías), para que se vean igual en GitHub, en la app y en el PDF. Lee
`references/svg.md` antes de dibujar el primero: tiene la plantilla, la paleta y las reglas de contraste.

Al terminar, valida todos los diagramas:

```bash
python -I scripts/validar_svg.py docs/diagramas
```

El script comprueba que cada SVG es XML válido y tiene `viewBox`, `<title>`, `<desc>` y `role="img"`. También
comprueba que no carga recursos externos y que cada texto tiene un contraste de 4,5:1 o más sobre su relleno. No
entregues un diagrama que falle.

## Reglas de contenido

- **Ninguna cifra sin fuente.** Al lado de cada cifra va su origen («Excel de incidencias de Renfe, filtro: …»,
  «GTFS de Renfe del 14/12», «GTFS-RT del 14/12 a las HH:MM»).
- **Datos no abiertos:** el Excel de incidencias y el inventario de ascensores no se copian; solo se dan agregados.
- **Tono: soluciones, no culpas.** No se escribe «Renfe se contradice». Se escribe «Vía Libre comprueba que todo el
  viaje es accesible (estación, ascensor y tren) antes de recomendar nada».
- **Secretos:** nunca se pega el valor de una clave. Se nombra la variable (`GROQ_API_KEY`) y dónde vive
  (variables de entorno de Vercel).
- Atribuciones al pie de `DATOS.md` y del README: «Origen de los datos: Renfe Operadora (CC BY 4.0)», «Powered by
  CRTM», «© OpenStreetMap (ODbL)».
- Español de España, frases cortas y voz activa. Las tablas sirven para comparar y las listas para los pasos.

## Al terminar

1. `python -I scripts/validar_svg.py docs/diagramas` sin errores.
2. Comprueba que los enlaces relativos del README a `docs/` existen.
3. Haz commit con la modalidad: `M2: documentación técnica y de seguridad` (o la que toque).
4. Resume en 5 líneas qué documentos hay, qué está construido, qué es simulado y qué es propuesta.
