# Vía Libre · Documentación funcional

> Estado a 14/12 13:35 · modalidad M3 · construido (pantallas y reglas) / simulado (IRIS, CAU, usuarios) / propuesta (integración en la app de Renfe)

## Personas

| Persona | Qué necesita | Qué cambia para ella |
|---|---|---|
| **Marta** (usuaria ficticia), en silla de ruedas, C-4 de Parla a Atocha | Saber antes de salir si su camino sin escalones funciona | Recibe en casa qué pasa, qué hacer y a qué hora llegará |
| Personas con discapacidad motriz, visual o auditiva, y quien evita escaleras (mayores, con muletas, carrito o maletas) | Lo mismo, también con escaleras mecánicas | Solo reciben avisos que les afectan |
| **Operador del CAU** | Registrar bien y rápido | Revisa una propuesta comprobada en vez de teclear; responde lo que falte |
| **Personal de estación** | Comunicar la avería | Nada: llama como hoy |

## Recorrido de Marta (escenario A)

![Recorrido de Marta](diagramas/recorrido.svg)

Horas del GTFS de Renfe del lunes 14/12:

1. 7:33–7:37 · Cuatro viajeros marcan en Pulso (simulado) que el ascensor no funciona. Con 3 o más, Vía Libre prepara
   la alternativa, pero no la envía.
2. 7:38 · El jefe de estación de Atocha llama al CAU: el ascensor 3, el de la vía 6, no rearma.
3. 7:41 · El operador responde «no hay nadie dentro» y registra en IRIS · simulado. IRIS gana a Pulso: una sola avería, y ahora sí se avisa.
4. 7:41 · Marta, en casa (sale a las 7:45), recibe: «El ascensor de tu andén en Atocha (vía 6) no funciona. Sigue
   hasta Sol y vuelve en la C-3 de las 8:32. Llegas a las 8:37, 14 minutos más tarde.»
5. 8:37 · Llega a Atocha por la vía 7, cuyo ascensor funciona. Sin Vía Libre se habría enterado a las 8:23 en el
   andén.
6. 11:20 · La estación llama: «El 3 ya funciona». El operador confirma el cierre y Marta recibe «Vía libre».

![Secuencia de la avería](diagramas/secuencia-averia.svg)

## Pantallas

| Ruta | Persona | Qué ve | Estado |
|---|---|---|---|
| `/cau?paso=1` | Operador | Primero Pulso (4 viajeros marcan la avería: alternativa preparada, sin enviar) y después la llamada del jefe de estación; «Los viajeros lo ven primero. El personal lo confirma.» | Construido · Pulso y llamada simulados |
| `/cau?paso=2` | Operador | Campos propuestos con su comprobación, efecto y prioridad por regla con su motivo («Andén sin acceso → Alto · hora punta → Crítico»); preguntas pendientes; «Registrar en IRIS · simulado» bloqueado hasta responderlas | Construido · IRIS simulado |
| `/cau?paso=3` | Operador | Viajeros afectados con lo que necesita cada uno (sin escalones, avisos por voz, avisos visuales, evita escaleras), cuándo se avisa y su plan | Construido · usuarios ficticios |
| `/cau?paso=4` | Operador | Averías abiertas, llamada de cierre y «Confirmar cierre» | Construido |
| `/cau/resultados` · `/cau/escala` | Jurado | Cifras de noviembre (M2) y cómo escala | Construido · escala: propuesta |
| `/tres-personas` | Jurado, Renfe | La misma avería para Marta (discapacidad motriz), Luis (visual: tres pasos por voz con «Escuchar» y «Siguiente paso») y Ana (auditiva: aviso visual con vibración y el texto de la megafonía), cada una con su plan real | Construido · usuarios ficticios |
| `/` | Viajera | Alta con consentimiento y, si hay aviso, las tres respuestas en lectura fácil, con «Leer en voz alta» | Construido |
| `/camino` | Viajera | Plan en el mapa con sus pasos y «Dentro de la estación»: esquema de niveles (supuesto, sin plano oficial) y lista numerada | Construido |
| `/` · `/camino` | Viajera | «Pedir asistencia»: formulario para Renfe Atendo (estación, tipo de ayuda, punto de encuentro, tren y hora) y acuse «Te confirmaremos si hay personal disponible» | Construido · Renfe Atendo simulado |
| `/` | Viajera | En el alta, «¿Por dónde quieres el aviso?» (en la app o por WhatsApp · simulado, sin número) y «Mis rutas habituales» | Construido · usuarios ficticios |
| `/` · `/camino` | Viajera | «Texto grande y contraste alto», junto a «Lectura fácil» | Construido |
| `/camino` | Viajera | «Otra ruta sin escalones»: origen y destino entre estaciones del piloto (C-3 y C-4), con la hora del reloj de la demo; o «No hay ruta sin escalones: pide asistencia» | Construido · solo trenes directos |
| `/via-libre` | Viajera | «Vía libre» cuando se cierra la avería | Construido |

## Si también falla la alternativa (escenario B)

A las 7:50 se para el ascensor 3 de Sol, donde Marta iba a cambiar de tren. Vía Libre no la manda por allí: solo
recomienda un camino si la estación, el ascensor y el tren funcionan. A las 7:52 recibe «Tu plan cambia»: bajar en
Villaverde Bajo (8:14, accesible según el horario oficial) y pedir asistencia. Al cerrar Sol (10:05), recibe «Vía
libre» de Sol y vuelve el plan por Sol mientras Atocha siga abierta.

## Lo que no hace

- No escucha llamadas en directo: la llamada es un texto de demo (el operador puede pegar otra).
- No registra en el IRIS real ni envía notificaciones reales: IRIS y la app son simulados.
- No reserva la asistencia: «Pedir asistencia» es una solicitud que Renfe confirma, y en la demo no se envía.
- No envía avisos por WhatsApp ni pide el número: es una opción simulada.
- No busca rutas con transbordo en «Otra ruta sin escalones»: solo trenes directos.
- No tiene planos oficiales: qué ascensor une cada nivel es un supuesto y se dice en pantalla.
