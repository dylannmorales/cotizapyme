import { Router } from "express";
import { UnknownClientError, type QuoteRepository } from "./repository.js";
import { isId, validateNewQuote, validateStatus } from "./validation.js";

const INVALID = "Revisa los datos de la cotización";

export function createQuoteRoutes(quotes: QuoteRepository): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json({ quotes: await quotes.list() });
  });

  router.get("/summary", async (_req, res) => {
    res.json(await quotes.summarize());
  });

  router.post("/", async (req, res) => {
    const result = validateNewQuote(req.body);
    if (!result.ok) {
      res.status(400).json({ error: INVALID, fields: result.fields });
      return;
    }
    try {
      res.status(201).json({ quote: await quotes.create(result.value) });
    } catch (error) {
      if (!(error instanceof UnknownClientError)) throw error;
      res.status(400).json({ error: INVALID, fields: { clientId: "Este cliente ya no existe." } });
    }
  });

  router.patch("/:id", async (req, res) => {
    const result = validateStatus(req.body);
    if (!result.ok) {
      res.status(400).json({ error: INVALID, fields: result.fields });
      return;
    }
    const { id } = req.params;
    const quote = isId(id) ? await quotes.changeStatus(id, result.value.status) : undefined;
    if (!quote) {
      res.status(404).json({ error: "Cotización no encontrada" });
      return;
    }
    res.json({ quote });
  });

  return router;
}
