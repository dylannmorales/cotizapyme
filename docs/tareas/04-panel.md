# Tarea 4: panel con pendientes y porcentaje de cierre

Objetivo: ver de un vistazo cuánto está sin resolver, a quién conviene contactar
primero y qué parte de las cotizaciones se gana.

## Definiciones

- **Pendiente:** cotización enviada o respondida, que aún no se gana ni se pierde.
- **Porcentaje de cierre:** ganadas / (ganadas + perdidas). Las pendientes no cuentan,
  porque bajarían el porcentaje sin que se haya perdido nada.
- **Días sin movimiento:** bloques completos de 24 horas desde el último cambio de
  estado o, si no hubo cambios, desde el registro.

## Criterios de aceptación

1. El panel muestra cuántas cotizaciones hay pendientes y cuánto suman.
2. Muestra el porcentaje de cierre, con las ganadas y perdidas que lo componen.
3. Muestra hasta cinco pendientes, primero la que lleva más tiempo sin movimiento.
4. Se actualiza al crear una cotización o cambiar un estado, sin recargar.

## API

`GET /api/quotes/summary` responde `200` con:

```json
{
  "pending": { "count": 2, "amount": 1500000, "oldest": [] },
  "won": 3,
  "lost": 1,
  "closeRate": 0.75
}
```

`pending.oldest` contiene cotizaciones con el mismo formato que `GET /api/quotes`.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Sin cotizaciones | Todo en cero | integración |
| Ninguna ganada ni perdida | `closeRate` es `null` y el panel lo explica, no muestra 0 % | integración y componente |
| Solo perdidas / solo ganadas | 0 % / 100 % | integración |
| Porcentaje con decimales | Se redondea a un decimal: 1 de 3 es 33,3 % | componente |
| Más de cinco pendientes | Se cuentan todas y se muestran las cinco más antiguas | integración y componente |
| Se reabre una ganada | Vuelve a pendientes y sale del cálculo | integración |
| Menos de 24 horas, un día, varios días | "menos de un día", "1 día", "N días" | componente |
| Reloj del equipo atrasado | Se muestra "menos de un día", nunca días negativos | componente |
| Falla al cargar el panel | Se avisa y se puede reintentar | componente |

## Fuera de esta tarea

Filtros por fecha o cliente, gráficos y avisos por correo. El porcentaje considera
todo el historial. Con pocas cotizaciones cerradas cambia mucho con cada resultado,
por eso siempre se muestra junto a las cantidades.
