# Tarea 5: recordatorios por correo

Objetivo: avisar a la pyme qué cotizaciones llevan días sin movimiento, para que
ninguna quede olvidada.

## Reglas

- El correo llega a la pyme, nunca a su cliente.
- Se avisa de las cotizaciones enviadas o respondidas con 3 días o más sin cambiar de
  estado.
- Todas van en un solo correo, primero la que lleva más tiempo.
- Si siguen sin movimiento, se vuelve a avisar cada 3 días. Un cambio de estado
  reinicia la cuenta. Una ganada o perdida deja de avisarse.

## Criterios de aceptación

1. `npm run reminders` revisa las cotizaciones, envía un correo si corresponde e
   informa cuántas incluyó.
2. Si no hay nada que avisar, no envía ningún correo.
3. Ejecutarlo dos veces seguidas no repite el aviso.
4. Si el correo falla, termina con error y lo intenta de nuevo en la próxima ejecución.
5. En desarrollo y en las pruebas, los correos quedan en un servidor local.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Menos de 3 días / 3 días exactos | No se avisa / se avisa | integración |
| Ganada o perdida hace más de 3 días | No se avisa | integración |
| Avisada hace menos de 3 días | No se repite | integración |
| Avisada hace 3 días y sigue igual | Se avisa otra vez | integración |
| La tarea diaria parte unos minutos antes que la vez anterior | Se avisa igual, no un día después | integración |
| Dos ejecuciones a la vez | Solo una envía | integración |
| El servidor de correo no responde | No se marca como avisada | integración |
| Tildes y ñ en el asunto y el texto | Se leen bien | integración |
| Configuración ausente o no válida | No se ejecuta y explica qué falta, sin mostrar claves | unitaria |
| Una cotización o varias | Singular y plural correctos | unitaria |

## Limitaciones conocidas

- El comando se ejecuta una vez y termina. Al publicar el sistema hay que programarlo
  una vez al día, por ejemplo con cron.
- Si el proceso se corta justo después de enviar y antes de guardar la marca, el aviso
  se repite. Es preferible a perderlo.
- Hay un solo destinatario para todo el sistema, porque aún no existen cuentas.

## Fuera de esta tarea

Cambiar los días desde la interfaz, correos al cliente y plantillas con diseño.
