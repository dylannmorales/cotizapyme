# Tarea 6: inicio de sesión

Objetivo: que solo las personas autorizadas vean y cambien clientes y cotizaciones.

## Reglas

- No hay registro público. Quien administra el servidor crea cada usuario con un comando.
- Cada instalación es de una sola pyme: todos sus usuarios ven los mismos datos.
- La contraseña la genera el sistema y se muestra una sola vez. Repetir el comando
  entrega una nueva y cierra las sesiones abiertas de ese usuario.
- La sesión dura 7 días.

## Criterios de aceptación

1. `npm run create-user -- correo@empresa.cl` crea un usuario y muestra su contraseña.
2. Sin sesión, la página muestra solo el formulario de ingreso y la API responde `401`.
3. Con correo y contraseña correctos se entra, y la sesión sigue al recargar.
4. "Cerrar sesión" invalida la sesión en el servidor, no solo en el navegador.
5. Si la sesión vence mientras se usa la página, se vuelve al formulario de ingreso.

## API

| Petición | Respuesta |
| --- | --- |
| `GET /api/session` | `200` con `{"user": {...}}`, o `{"user": null}` sin sesión |
| `POST /api/session` con `email` y `password` | `200` y la cookie de sesión |
| `DELETE /api/session` | `204` y se borra la cookie |
| `/api/clients` y `/api/quotes` sin sesión | `401` |

## Seguridad

- Las contraseñas se guardan con scrypt y una sal distinta para cada una.
- La cookie lleva un valor aleatorio. En la base se guarda solo su hash, así que una
  copia de la base no permite usar las sesiones.
- La cookie es `HttpOnly` (JavaScript no la lee), `SameSite=Lax` (no acompaña cambios
  pedidos desde otros sitios) y `Secure` (solo viaja por HTTPS), salvo en desarrollo.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Correo inexistente o contraseña incorrecta | `401` con el mismo mensaje, sin revelar cuál falló | unitaria e integración |
| Campos ausentes o de otro tipo | `400` | unitaria |
| Correo con otras mayúsculas o espacios al borde | Se puede entrar | integración |
| 10 intentos fallidos en 15 minutos desde una dirección | `429`, aunque después acierte | unitaria |
| Ingresos correctos repetidos | No cuentan para el límite | unitaria |
| Sesión vencida, cerrada o inventada | `401` | unitaria e integración |
| Contraseña renovada | La anterior y sus sesiones dejan de servir | integración |
| Hash guardado dañado | No permite entrar | unitaria |
| No se puede comprobar la sesión | Se avisa y se puede reintentar | componente |
| Falla al cerrar sesión | Se avisa y se mantiene la página | componente |

## Limitaciones conocidas

- El límite de intentos vive en la memoria del proceso: se reinicia con la API y no se
  comparte entre varias copias.
- Detrás de un proxy, todas las personas parecerían venir de la misma dirección. Al
  publicar hay que configurar `trust proxy` en Express según el servidor elegido.
- El correo de los recordatorios sigue siendo `REMINDER_TO`, no el de cada usuario.

## Fuera de esta tarea

Registro público, recuperar o cambiar la contraseña desde la página, permisos por
usuario y varias pymes en una misma instalación.
