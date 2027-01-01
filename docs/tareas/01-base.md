# Tarea 1: base del proyecto

Objetivo: dejar las tres capas (web, API y base de datos) conectadas y probadas
automáticamente, antes de construir funciones de negocio.

## Criterios de aceptación

1. `npm run dev` levanta la API y la web con un solo comando.
2. `GET /api/health` responde `200` y `{"status":"ok","database":"ok"}` cuando
   PostgreSQL contesta una consulta real.
3. La página inicial muestra "Sistema disponible" cuando la API y la base funcionan.
4. En cada push, GitHub Actions ejecuta tipos, pruebas unitarias, integración,
   compilación y E2E. Si algo falla, el flujo queda en rojo.
5. El repositorio no contiene claves reales ni datos de clientes.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| PostgreSQL no responde | `503`, sin detalles internos en la respuesta | unitaria e integración |
| Falta `DATABASE_URL` o no es de PostgreSQL | La API no arranca y explica qué falta, sin mostrar el valor | unitaria |
| `PORT` no es un puerto válido | La API no arranca y lo explica | unitaria |
| Ruta inexistente | `404` en JSON | unitaria |
| JSON mal formado | `400` en JSON, sin traza interna | unitaria |
| La web no alcanza la API, o esta responde con error | La página muestra "Sistema no disponible" | componente |

## Fuera de esta tarea

Clientes, cotizaciones, migraciones, inicio de sesión y despliegue. Las
migraciones llegan con la primera tabla (clientes).
