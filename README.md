# CotizaPyme

Aplicación para que una pyme registre sus cotizaciones y no olvide hacerles seguimiento.

**Estado:** en desarrollo. Por ahora existe la base técnica. Clientes, cotizaciones,
recordatorios y panel aún no están construidos.

## Tecnologías

TypeScript, React, Node (Express), PostgreSQL, Vitest, Playwright y GitHub Actions.

## Ejecutar en tu equipo

Necesitas Node 22.22.2 o superior y Docker.

```bash
npm install
cp .env.example .env
docker compose up -d --wait
npm run dev
```

Abre http://localhost:5173.

## Pruebas

| Comando | Qué revisa | Necesita base de datos |
| --- | --- | --- |
| `npm run typecheck` | Tipos de TypeScript | No |
| `npm test` | Lógica de la API y componentes | No |
| `npm run test:integration` | API con PostgreSQL real | Sí |
| `npm run test:e2e` | Flujo completo en Chromium | Sí |

Antes de la primera prueba E2E, ejecuta `npx playwright install chromium`.

## Estructura

```
apps/api   API en Express
apps/web   Interfaz en React
e2e        Pruebas de extremo a extremo
docs       Criterios de aceptación y casos límite de cada tarea
```

## Decisiones técnicas

- **Un solo repositorio con npm workspaces:** web y API cambian juntas y se prueban
  en el mismo flujo, sin herramientas adicionales.
- **La app se crea separada del servidor:** permite probar las rutas sin abrir un
  puerto y simular fallas de la base de datos.
- **Pruebas en varios niveles:** las unitarias son rápidas y cubren los casos límite.
  Las de integración y E2E confirman que las piezas reales funcionan juntas.
- **Proxy en desarrollo:** la web llama a `/api` en su mismo origen y no requiere CORS.
