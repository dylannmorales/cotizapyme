# Tarea 3: crear cotizaciones y cambiar su estado

Objetivo: registrar cada cotización enviada a un cliente y saber en qué quedó.
Una cotización tiene cliente, detalle y monto en pesos chilenos (CLP).

## Criterios de aceptación

1. Desde la página se crea una cotización para un cliente existente. Parte en
   estado "Enviada" y con la fecha y hora en que se registró.
2. La lista muestra cliente, detalle, monto, fecha y estado, con la más reciente primero.
3. Se puede cambiar el estado a Enviada, Respondida, Ganada o Perdida, y el cambio
   sigue ahí después de recargar.
4. Un cliente recién creado se puede elegir sin recargar la página.
5. Si un dato no es válido, se explica junto al campo y no se pierde lo escrito.

## Reglas

- Se permite pasar de cualquier estado a cualquier otro, para corregir errores o
  reabrir una cotización.
- Se guarda cuándo cambió el estado por última vez. Lo usarán los recordatorios y el
  panel. Repetir el mismo estado no altera esa fecha.
- El monto es un entero, porque el peso chileno no usa decimales.

## API

| Petición | Respuesta |
| --- | --- |
| `GET /api/quotes` | `200` con `{"quotes": [...]}` |
| `POST /api/quotes` con `clientId`, `title` y `amount` | `201` con `{"quote": {...}}` |
| `PATCH /api/quotes/:id` con `status` | `200` con `{"quote": {...}}` |
| Datos no válidos | `400` con `error` y `fields`, un mensaje por campo |
| Cotización inexistente | `404` |

Estados en la API: `sent`, `answered`, `won` y `lost`.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Detalle vacío, de más de 160 caracteres o con caracteres de control | `400` | unitaria |
| Monto 1 y 999.999.999.999 | Se acepta | unitaria e integración |
| Monto 0, negativo, con decimales, superior al máximo o como texto | `400` | unitaria |
| Monto escrito como `1.500.000` o `$ 1500000` | Se interpreta como 1500000 | componente |
| Monto escrito como `1500.50`, `1,5` o `1.50` | Se rechaza, no se adivina | componente |
| Cliente sin elegir o con id mal formado | `400` | unitaria |
| Cliente que no existe | `400` en el campo cliente | unitaria e integración |
| Estado desconocido o ausente | `400` | unitaria |
| Cambio entre cualquier par de estados | Se acepta | integración |
| Cotización inexistente o id mal formado | `404` | unitaria e integración |
| Falla al cambiar el estado | Se avisa y vuelve a mostrarse el estado guardado | componente |
| Aún no hay clientes | Se pide crear uno primero | componente |

## Fuera de esta tarea

Editar o eliminar cotizaciones, registrar una fecha de envío anterior, otras monedas,
IVA, filtros e historial de estados. Si dos personas cambian el mismo estado a la vez,
queda el último cambio.
