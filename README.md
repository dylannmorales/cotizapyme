# CotizaPyme

Aplicación para que una pyme registre sus cotizaciones y no olvide hacerles seguimiento.

**Estado:** en desarrollo. Ya se pueden crear clientes y cotizaciones, cambiar
el estado de cada cotización y ver un panel con pendientes y porcentaje de cierre. También
envía recordatorios por correo. Se entra con correo y contraseña. Falta
prepararla para publicarla en un servidor.

## Tecnologías

TypeScript, React, Node (Express), PostgreSQL, Vitest, Playwright y GitHub Actions.

## Ejecutar en tu equipo

Necesitas Node 22.22.2 o superior y Docker.

```bash
npm install
cp .env.example .env
docker compose up -d --wait
npm run migrate
npm run create-user -- tu-correo@example.com
npm run dev
```

`create-user` muestra la contraseña una sola vez. Si la pierdes, repite el comando para
obtener otra. Luego abre http://localhost:5173.

Después de actualizar el código, repite `npm install` y
`npm run migrate`, y revisa si hay variables nuevas en `.env.example`.

## Recordatorios

`npm run reminders` envía a la pyme un correo con las cotizaciones que llevan 3 días o más
sin movimiento. Se ejecuta una vez y termina, así que en un servidor hay que programarlo
una vez al día. En local, los correos se ven en http://localhost:8025 y no se entregan.

## Pruebas

| Comando | Qué revisa | Necesita base de datos |
| --- | --- | --- |
| `npm run typecheck` | Tipos de TypeScript | No |
| `npm test` | Lógica de la API y componentes | No |
| `npm run test:integration` | API con PostgreSQL real | Sí |
| `npm run test:e2e` | Flujo completo en Chromium | Sí |

Las pruebas de integración y E2E crean sus propias bases en el mismo servidor de
PostgreSQL, por lo que no modifican tus datos de desarrollo.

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
- **Migraciones en SQL:** cada cambio de la base queda versionado y se aplica igual en
  todos los equipos.
- **Correo único garantizado por la base:** comprobarlo solo en el código fallaría con
  dos altas simultáneas.
- **Recordatorios como comando aparte:** la API puede reiniciarse o tener varias copias
  sin duplicar ni perder avisos.
- **Sesiones en la base y no JWT:** cerrar sesión o renovar una contraseña corta el
  acceso de inmediato, sin esperar a que venza un token.
- **Accesibilidad en las pruebas E2E:** axe revisa contraste, etiquetas y tamaños en
  teléfono y escritorio. Detecta solo una parte de los problemas posibles.
- **Proxy en desarrollo:** la web llama a `/api` en su mismo origen y no requiere CORS.
