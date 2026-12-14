# Vía Libre · Seguridad

> Estado a 14/12 12:55 · modalidad M3 · construido / simulado (IRIS) / propuesta (SSO del CAU)

![Fronteras de confianza](diagramas/fronteras.svg)

## Secretos

| Variable | Dónde vive | Quién la usa |
|---|---|---|
| `GROQ_API_KEY` | Variables de entorno de Vercel (Production y Preview) y `.env.local` | `lib/modelo/` en el servidor |
| `VL_CLAVE_OPERADOR` | Variables de entorno de Vercel (Production) y `.env.local` | `operador()` en `lib/servidor/http.ts`; las Server Actions la añaden en el servidor |

- `.env*` está en `.gitignore` desde el primer commit (solo `.env.example`, sin valores, entra en git).
- Las pantallas llaman a Server Actions; nunca a la API con la clave. Antes de cada despliegue se busca el prefijo de las claves de Groq,
  `GROQ_API_KEY` y `VL_CLAVE_OPERADOR` en `.next/static` (el código del cliente): el 14/12 no aparecen.

## Entradas no fiables

- **Texto de la llamada:** máximo 2.000 caracteres, va entre `<transcripcion>` y `</transcripcion>` como dato, nunca
  como orden. La salida del modelo es JSON con esquema estricto (`json_schema`, `strict`) y se valida otra vez con
  zod.
- **El modelo no ejecuta nada:** propone campos. Las reglas los comprueban con el horario y el inventario, y solo la
  persona registra, avisa o cierra.
- **Fuentes externas** (GTFS, GTFS-RT, CRTM): esquema zod, tiempo máximo, tope al descomprimir y copia fechada.
- **Estado de la demo** que manda la pestaña (alta, averías, copia del cierre): validado con zod en cada acción.

## Límites

| Punto de entrada | Límite |
|---|---|
| `POST /api/llamadas/clasificar` y la acción de clasificar | 10 por minuto e IP (la del proxy de Vercel, no la primera de `x-forwarded-for`) |
| `POST /api/averias` y `/cerrar` | 30 por minuto e IP, clave del operador (401 sin ella, 503 si el servidor no la tiene) |
| Resto de acciones | 60 por minuto e IP |
| Cuerpo de las peticiones | Tope por `Content-Length` y al leer el flujo (413) |
| Llamada a Groq | 10 s; si falla, respuesta guardada |

Cabeceras: CSP (`default-src 'self'`, teselas de OSM, `frame-ancestors 'none'`; en la API `default-src 'none'`),
`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY` y `Permissions-Policy` sin cámara, micrófono ni
ubicación.

## Amenazas (STRIDE abreviado)

| Amenaza | Mitigación | Estado |
|---|---|---|
| Suplantación: alguien registra o cierra averías por la API | Bearer `VL_CLAVE_OPERADOR` comparado en tiempo constante; `confirmado: true` obligatorio | Construido |
| Suplantación: alguien usa las pantallas de la demo | Las Server Actions son públicas; solo actúan sobre su propia sesión de demo (nunca la sesión `api`) y la copia del cierre solo vale en demo | Construido · límite conocido |
| Suplantación de la llamada | Centralita del CAU con número identificado y SSO corporativo para el operador | Propuesta |
| Manipulación: inyección de instrucciones en la llamada | Transcripción como dato, esquema estricto, zod y reglas | Construido |
| Repudio: ¿quién confirmó? | Se guarda qué propuso el modelo, qué comprobó el código y qué confirmó la persona | Construido en la demo; registro persistente: propuesta |
| Divulgación de claves | Solo en variables de entorno del servidor; comprobado en `.next/static` | Construido |
| Divulgación de datos de Renfe no abiertos | Excel e inventario fuera de git; solo agregados en `datos-publicos/` | Construido |
| Denegación de servicio (coste del modelo) | Límite por IP, tope de cuerpo y de texto, respuestas guardadas | Construido |
| Elevación: una demo cierra averías de otra | IRIS · simulado separa por sesión; cerrar en otra sesión da 404 | Construido |
