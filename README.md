# Vía Libre

**Que una avería no decida quién puede viajar.**

Hackathon Renfe Digital 2026 · Reto 03, Accesibilidad e inclusión · Equipo 4 · 14/12/2026 · Modalidad [M1 / M2 /
M3: se fija a las 17:45].

> **[Maqueta M1 en Vercel](https://via-libre-one.vercel.app)** (CAU: [/cau](https://via-libre-one.vercel.app/cau) ·
> viajera: [/](https://via-libre-one.vercel.app/)) · [Notebook M2](analisis/m2-incidencias.ipynb) ·
> Código: [github.com/hvaler/ViaLibre](https://github.com/hvaler/ViaLibre)

## El problema

Cuando se avería un ascensor de Cercanías, quien no puede usar escaleras se entera al llegar. En noviembre de 2026,
una avería de ascensor tardó de mediana **11,8 horas** en resolverse (692 averías de elevadores en un mes). Renfe ya
publica avisos de ascensores en su feed en tiempo real, pero en texto libre, por estación y sin decir qué hacer.

## La solución

1. **Comunica.** El personal de estación llama al CAU, como hoy.
2. **Tipifica.** La IA transcribe la llamada y propone los campos; el código los comprueba con el horario, el
   inventario y la tipología de Renfe; si algo no está claro, pregunta.
3. **Confirma.** El operador confirma y la avería queda registrada (IRIS, simulado).
4. **Avisa.** Solo a quien llega a ese andén, 15 minutos antes de salir de casa, con qué hacer: otro ascensor, otra
   posición en el tren u otra estación accesible.
5. **Cierra.** Cuando la estación confirma la reparación, «Vía libre».

## Arquitectura

Resumen: el modelo propone, el código comprueba y la persona decide. Detalle, seguridad, privacidad y
accesibilidad en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Cómo ejecutarlo

Maqueta M1 (Node 20.9 o posterior y pnpm):

```bash
pnpm install
pnpm dev          # http://localhost:3000/cau (CAU) y http://localhost:3000/ (viajera)
pnpm build        # compilación de producción, con comprobación de tipos
```

La maqueta no necesita variables de entorno: lee sus datos de `datos/demo/escenario-a.json`. Los logotipos de Renfe
(`public/marca/`) no están en el repositorio; sin ellos la maqueta funciona y muestra el texto alternativo.
[Se completa con `pnpm test` y las variables de `.env.example` cuando llegue M3.]

## Qué es real, simulado o supuesto

| Real | Simulado | Supuesto |
|---|---|---|
| Horarios y trenes accesibles (GTFS de Renfe), avisos de hoy (GTFS-RT), andenes y accesibilidad (CRTM), códigos ASCEN, cifras de noviembre | IRIS, CAU, usuarios y trayectos, regla de prioridad | Qué ascensor une cada tramo (sin plano oficial) |

## Datos y atribución

- Origen de los datos: **Renfe Operadora** (data.renfe.com, CC BY 4.0; GTFS-RT de Renfe).
- **Powered by [CRTM](https://www.crtm.es/)**: red de estaciones M5_Red, datos del 29/05/2026.
- Mapas: © colaboradores de OpenStreetMap (ODbL).
- El Excel de incidencias y el inventario de ascensores los facilitó Renfe para el hackathon: **no se publican**;
  solo cifras agregadas.

## Licencia

Código bajo licencia **MIT** (ver `LICENSE`). Las marcas y logotipos de Renfe **no** están cubiertos por esta
licencia: se usan con autorización de la organización del hackathon. Los datos conservan su propia licencia.

## Equipo

[Nombres, solo si todos lo autorizan.]
