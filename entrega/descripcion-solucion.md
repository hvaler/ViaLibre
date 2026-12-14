Modalidad: M3

**Vía Libre · Renfe ya sabe qué pasa. Ahora, Marta también.**

Marta es persona usuaria de silla de ruedas. Coge la C-4 en Parla a las 7:55 para trabajar en Atocha. A las 7:38 se para el ascensor de su andén. Renfe ya lo sabe; Marta no, y si baja en Atocha no puede salir del andén. En noviembre de 2026, el camino sin escalones se cerró 369 veces en Cercanías, y un ascensor tardó de mediana 11,8 horas en repararse (incidencias de Renfe).

**Qué hace.** Dentro de la app de Cercanías, Vía Libre complementa Pulso (viajeros) e IRIS (personal): cruza la avería con los trayectos guardados y avisa solo a quien le afecta, antes de salir de casa, con tres respuestas: qué pasa, qué hacer y si llegará. A Marta, a las 7:41: «No bajes en Atocha. Sigue hasta Sol y vuelve en la C-3 de las 8:32. Llegas a las 8:37». Comprueba estación, ascensor y tren accesible con el horario oficial. Al repararse: «Vía libre».

**Cada persona, su aviso.** El mismo dato llega como camino sin escalones (discapacidad motriz), voz paso a paso (discapacidad visual) o texto de la megafonía con vibración (discapacidad auditiva), además de lectura fácil y texto grande. Cada persona elige lo que necesita, no su discapacidad.

**Para Renfe.** Con reglas de hora punta y de averías repetidas, 76 de las 122 averías de Madrid registradas como «moderadas» pasan a críticas. Publica avisos estructurados en el formato oficial GTFS-RT. Sin obra: con los datos que Renfe ya tiene.

**Qué es real, simulado y supuesto.** Real: horario GTFS y avisos GTFS-RT de Renfe, andenes del CRTM y OpenStreetMap, incidencias e inventario de Renfe. Simulado: Pulso, IRIS, Renfe Atendo y las personas usuarias. Supuesto: qué ascensor da a cada andén.

**Cómo está hecho.** Next.js en Vercel con API propia. Las reglas priorizan y una persona confirma: nada se avisa sin confirmar, y lo no confirmado nunca se presenta como accesible. Claves solo en el servidor. Solo se guarda lo que la persona elige, su trayecto y la hora. 80 pruebas automáticas y 0 fallos graves de accesibilidad medidos con axe. Código abierto (MIT).

**Petición.** Tres meses y tres estaciones (Atocha, Sol y Nuevos Ministerios, 31 ascensores) con personas usuarias reales.

**Enlaces**
- Aplicación (M3): https://via-libre-one.vercel.app
- Código: https://github.com/hvaler/ViaLibre

Datos: Renfe Operadora (CC BY 4.0) · Powered by CRTM · © OpenStreetMap (ODbL).
