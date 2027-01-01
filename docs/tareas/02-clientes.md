# Tarea 2: crear y listar clientes

Objetivo: registrar a quién se le envían cotizaciones y ver la lista. Un cliente
tiene nombre (obligatorio) y correo (opcional).

## Criterios de aceptación

1. Desde la página se crea un cliente y aparece en la lista sin recargar.
2. El cliente sigue en la lista después de recargar.
3. La lista va en orden alfabético, sin distinguir mayúsculas.
4. Si un dato no es válido, se explica junto al campo y no se pierde lo escrito.
5. La tabla se crea con una migración que se puede repetir sin efectos.
6. Las pruebas usan bases propias y nunca tocan los datos de desarrollo.

## API

| Petición | Respuesta |
| --- | --- |
| `GET /api/clients` | `200` con `{"clients": [...]}` |
| `POST /api/clients` con `name` y `email` | `201` con `{"client": {...}}` |
| Datos no válidos | `400` con `error` y `fields`, un mensaje por campo |
| Correo ya registrado | `409` con `error` y `fields.email` |

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Nombre vacío, solo espacios o ausente | `400` | unitaria |
| Espacios al inicio o al final | Se eliminan | unitaria |
| Nombre de 120 caracteres / de 121 | Se acepta / `400` | unitaria |
| Tildes, ñ, apóstrofos, HTML o SQL en el nombre | Se guardan como texto | unitaria e integración |
| Caracteres de control, como el nulo | `400`, porque PostgreSQL rechaza el nulo | unitaria |
| Correo vacío o ausente | Se guarda sin correo | unitaria |
| Correo mal formado o de más de 254 caracteres | `400` | unitaria |
| Mismo correo con otras mayúsculas | `409` | integración |
| Dos altas simultáneas con el mismo correo | Solo una se guarda | integración |
| Dos clientes con el mismo nombre, o varios sin correo | Se aceptan | integración |
| Cuerpo ausente, arreglo o tipos incorrectos | `400` | unitaria |
| Doble clic en "Guardar" | Se envía una sola vez | componente |
| Sin clientes, cargando o con error al cargar | Un mensaje distinto en cada caso | componente |
| Falla al guardar | Mensaje general y se conserva lo escrito | componente |

## Fuera de esta tarea

Editar, eliminar, buscar, paginar y teléfono. Tampoco hay inicio de sesión: quien
alcance la API puede ver y crear clientes, así que no debe publicarse todavía.
