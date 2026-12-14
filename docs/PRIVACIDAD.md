# Vía Libre · Privacidad

> Estado a 14/12 13:35 · modalidad M3 · construido (minimización, consentimiento, borrado) / simulado (usuarios ficticios) / propuesta (trayectos en el dispositivo)

![Flujo de datos personales](diagramas/datos-personales.svg)

## Qué se guarda y qué no

| Se guarda (con consentimiento) | No se guarda nunca |
|---|---|
| Lo que elige en el alta: «Necesito acceso sin escalones», «Evito escaleras», «Avisos por voz», «Avisos visuales», «Lectura fácil» | La discapacidad o un diagnóstico |
| El trayecto (origen y destino), el tren y la hora de salir de casa | Nombre, teléfono, correo o ubicación |
| Por dónde quiere el aviso: «En la app» o «Por WhatsApp · simulado» (sin número) | El número de WhatsApp: no se pide; el esquema del alta descarta un campo `telefono` |
| — | La solicitud de asistencia a Renfe Atendo: es simulada, se queda en la pantalla y no se envía |
| — | El audio de la llamada (en la demo no hay audio: es un texto) |

## Dónde vive y cuándo se borra

- **En la demo**, el alta se guarda solo en la pestaña del navegador (`sessionStorage`). Se borra con «Cambiar o
  borrar mi trayecto» o al cerrar la pestaña.
- El servidor recibe el alta para calcular el aviso y el plan de esa petición y **no la guarda**. Los avisos de la
  demo viven en la memoria de la instancia (IRIS · simulado) con un trayecto ficticio y el perfil; se vacían al
  reiniciar.
- **En producción (propuesta):** los trayectos vivirían en el dispositivo. El servidor publica averías (también como
  GTFS-RT) y la app decide si afectan a la persona, sin que Renfe sepa quién viaja.

## Personas ficticias

Todas las personas usuarias de la demo son ficticias (Marta, Getafe-Centro, Villaverde Alto, Aranjuez, Sol). Las
pantallas lo dicen con la etiqueta «Usuarios ficticios».

## RGPD

- **Categoría especial:** saber que alguien necesita acceso sin escalones puede ser un dato de salud (art. 9). Por
  eso se guarda la necesidad para avisar, nunca la causa.
- **Base legal propuesta:** consentimiento explícito y separado (art. 9.2.a). El alta no se guarda sin marcar «Acepto
  que Vía Libre guarde…», que dice qué se guarda y para qué.
- **Derechos:** borrar con un toque (supresión), ver y cambiar el trayecto (acceso y rectificación).
- **Plazo:** los avisos caducan al cerrarse la avería; la avería pasa a «requiere revisión» a las 24 h sin cambios.
- **Datos de Renfe:** el Excel de incidencias y el inventario de ascensores no salen del equipo (`datos-privados/`,
  fuera de git); solo se publican agregados.
