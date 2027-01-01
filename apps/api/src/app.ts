import express, { type ErrorRequestHandler, type Express } from "express";
import { createSessionRoutes, requireUser } from "./auth/routes.js";
import type { AuthService } from "./auth/service.js";
import type { ClientRepository } from "./clients/repository.js";
import { createClientRoutes } from "./clients/routes.js";
import type { QuoteRepository } from "./quotes/repository.js";
import { createQuoteRoutes } from "./quotes/routes.js";

export interface AppDependencies {
  /** Se rechaza si la base de datos no está disponible. */
  checkDatabase: () => Promise<void>;
  auth: AuthService;
  /** Exige HTTPS para la cookie de sesión. */
  secureCookie: boolean;
  clients: ClientRepository;
  quotes: QuoteRepository;
}

/** Crea la app sin abrir un puerto, para poder probarla de forma aislada. */
export function createApp({ checkDatabase, auth, secureCookie, clients, quotes }: AppDependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json());

  app.get("/api/health", async (_req, res) => {
    try {
      await checkDatabase();
      res.json({ status: "ok", database: "ok" });
    } catch (error) {
      // El detalle queda en el registro del servidor, no en la respuesta.
      console.error("Falló la comprobación de la base de datos:", error);
      res.status(503).json({ status: "error", database: "unavailable" });
    }
  });

  app.use("/api/session", createSessionRoutes(auth, secureCookie));
  app.use("/api/clients", requireUser(auth), createClientRoutes(clients));
  app.use("/api/quotes", requireUser(auth), createQuoteRoutes(quotes));

  app.use((_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
  });

  app.use(handleError);
  return app;
}

// Express reconoce un manejador de errores por sus cuatro parámetros.
const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status: unknown = error?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ error: "Solicitud no válida" });
    return;
  }
  console.error("Error no controlado:", error);
  res.status(500).json({ error: "Error interno" });
};
