# Vía Libre · API

> Estado a 14/12 13:35 · modalidad M3 · construido · IRIS simulado · base: https://via-libre-one.vercel.app

Los ejemplos son respuestas reales de producción del 14/12 (recortadas). Las pantallas no llaman a esta API con la
clave del operador: lo hacen las Server Actions desde el servidor.

| Método · ruta | Qué devuelve | Autorización |
|---|---|---|
| `POST /api/llamadas/clasificar` | Campos del modelo, comprobaciones, efecto, prioridad y preguntas. No registra | Ninguna · 10 por minuto e IP |
| `POST /api/averias` | Registra la avería confirmada en IRIS · simulado y programa los avisos (409 si ya hay una abierta del mismo elemento) | `Authorization: Bearer <VL_CLAVE_OPERADOR>` |
| `POST /api/averias/{id}/cerrar` | Cierra la avería y prepara «Vía libre» para quien recibió el aviso | Ídem |
| `GET /api/averias` | Averías con su estado (`abierta`, `requiere_revision`, `cerrada`) | Ninguna |
| `GET /api/avisos` | Avisos de Vía Libre y avisos oficiales de Renfe (GTFS-RT) | Ninguna |
| `GET /api/trayectos/{id}/plan` | Plan alternativo y «¿Llegaré?» de un trayecto ficticio (`marta`, `getafe`, `villaverde`, `aranjuez`, `sol`) | Ninguna |
| `GET /api/estaciones/{stop_id}/accesibilidad` | GTFS, CRTM, andenes con o sin camino sin escalones y avisos | Ninguna |
| `GET /api/gtfsrt/alerts.json` | Averías confirmadas como GTFS-RT Service Alerts estructuradas | Ninguna |

## Ejemplos

```bash
curl -s -X POST https://via-libre-one.vercel.app/api/llamadas/clasificar \
  -H 'content-type: application/json' \
  -d '{"transcripcion":"Llamo de Atocha Cercanías. El ascensor 3, el del andén de la vía 6, se ha quedado parado."}'
```

```json
{
  "campos": { "tipo_llamada": "apertura", "estacion": "Atocha Cercanías", "elemento": "ascensor 3", "anden": "vía 6",
              "subcategoria": "Ascensor", "estado": "parado", "personas_dentro": "no_dicho" },
  "origen": "modelo",
  "modelo": "openai/gpt-oss-120b",
  "registrado": false,
  "nota": "Propuesta: nada se registra, se avisa ni se cierra sin la confirmación del operador.",
  "propuesta": { "tipo": "apertura", "stop_id": "18000", "elemento": "ASCEN-03-C", "duplicada_de": null },
  "comprobaciones": [
    { "campo": "estacion", "estado": "ok", "mensaje": "Madrid-Atocha Cercanías (18000), en el horario.", "valor": "18000" },
    { "campo": "anden", "estado": "ok", "mensaje": "ASCEN-03-C da al andén de la vía 6. Supuesto: sin plano oficial.", "supuesto": true }
  ]
}
```

Sin la clave del operador:

```bash
curl -s -X POST https://via-libre-one.vercel.app/api/averias -H 'content-type: application/json' -d '{}'
# 401 {"error": "Hace falta la clave del operador del CAU."}
```

`GET /api/trayectos/marta/plan` (recortado):

```json
{
  "trayecto": { "id": "marta", "nombre": "Marta (ficticia)", "origen": "37012", "destino": "18000", "linea": "C-4",
                "sale": "7:55", "sale_de_casa": "7:45", "perfil": "sin escalones", "ficticio": true },
  "plan": { "tramos": [ { "linea": "C-4", "desde": "Parla", "sale": "7:55", "hasta": "Madrid-Atocha Cercanías",
                          "llega": "8:23", "accesible": true, "via_llegada": 6 } ] }
}
```

## GTFS-RT estructurado

`GET /api/gtfsrt/alerts.json` publica cada avería confirmada como una Service Alert de GTFS-RT, en lugar de texto
libre. Con IRIS vacío (como en producción a las 12:48 del 14/12), devuelve:

```json
{ "header": { "gtfsRealtimeVersion": "2.0", "incrementality": "FULL_DATASET", "timestamp": "1797248897" }, "entity": [] }
```

Con una avería abierta, cada entidad usa los nombres de campo del feed de Renfe: `effect: "ACCESSIBILITY_ISSUE"`,
`cause: "TECHNICAL_PROBLEM"`, `informedEntity: [{ agencyId, stopId }]`, `activePeriod` con `start` (y `end` al
cerrarse), y `headerText` / `descriptionText` en español con el elemento (ASCEN o ESCM) y los andenes sin acceso sin
escalones. Así la vería cualquier app de movilidad sin desarrollar nada más (**propuesta**: que Renfe la publique).
