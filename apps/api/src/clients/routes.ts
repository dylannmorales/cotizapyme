import { Router } from "express";
import { DuplicateEmailError, type ClientRepository } from "./repository.js";
import { validateNewClient } from "./validation.js";

export function createClientRoutes(clients: ClientRepository): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json({ clients: await clients.list() });
  });

  router.post("/", async (req, res) => {
    const result = validateNewClient(req.body);
    if (!result.ok) {
      res.status(400).json({ error: "Revisa los datos del cliente", fields: result.fields });
      return;
    }
    try {
      res.status(201).json({ client: await clients.create(result.value) });
    } catch (error) {
      if (!(error instanceof DuplicateEmailError)) throw error;
      res.status(409).json({
        error: "El cliente ya existe",
        fields: { email: "Ya hay un cliente con este correo." },
      });
    }
  });

  return router;
}
