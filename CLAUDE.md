# Vía Libre · instrucciones para Claude Code

Repositorio público (MIT) del Hackathon Renfe Digital 2026, creado el 14/12/2026. Idioma: es-ES.

## Reglas

1. **El modelo propone, el código comprueba y la persona decide.** La lógica va en `lib/reglas/`, en funciones puras
   con pruebas (Vitest). Nada se registra, avisa ni cierra sin confirmación del operador.
2. **Lo que se ve sale de las APIs.** Cada fuente externa tiene un adaptador en `lib/fuentes/` con caché, tiempo
   máximo de espera, validación del esquema (zod) y copia local fechada en `datos/`. No se suponen campos: se
   inspeccionan. En el GTFS de Renfe, cabeceras y valores traen espacios: recortar.
3. **Secretos:** `GROQ_API_KEY`, `VL_CLAVE_OPERADOR` y demás claves solo en variables de entorno. Nunca en el código, en el cliente
   ni en git. `.env*` en `.gitignore` desde el primer commit.
4. **Datos de Renfe no abiertos** (Excel de incidencias, inventario de ascensores): nunca en el repositorio. Solo
   agregados en `datos-publicos/`.
5. **Simulado y supuesto, a la vista** en la interfaz: «IRIS · simulado», «Usuarios ficticios», «Supuesto: sin plano
   oficial».
6. **Accesibilidad WCAG 2.2 AA** en todo: contraste, teclado, lector de pantalla, 44 px y nunca solo color.
7. **Atribuciones:** «Origen de los datos: Renfe Operadora» (CC BY 4.0), «Powered by CRTM» con enlace y
   «© OpenStreetMap (ODbL)».
8. Un commit por avance, con la modalidad en el mensaje (`M1: …`, `M2: …`, `M3: …`). El historial demuestra que todo
   se hizo el 14/12.
9. Arquitectura y seguridad: `docs/ARQUITECTURA.md`. Si se cambia algo, se actualiza ese documento.

## Pila

Next.js (App Router), TypeScript estricto, pnpm, Vitest, zod, Leaflet y Vercel. Modelo: Groq con `openai/gpt-oss-120b`
y salida estructurada (`response_format` `json_schema`, `strict`). Notebook M2: Python 3 con pandas, openpyxl y matplotlib.
