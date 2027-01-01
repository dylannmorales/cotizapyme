import { parseCookie } from "cookie";
import { Router, type CookieOptions, type Request, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { toRecord } from "../validation.js";
import { SESSION_DAYS, type AuthService } from "./service.js";

const COOKIE = "session";
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

function readToken(req: Request): string | undefined {
  return parseCookie(req.headers.cookie ?? "")[COOKIE] || undefined;
}

/** Responde 401 a quien no tenga una sesión vigente. */
export function requireUser(auth: AuthService): RequestHandler {
  return async (req, res, next) => {
    const token = readToken(req);
    if (token && (await auth.findUser(token))) {
      next();
      return;
    }
    res.status(401).json({ error: "Inicia sesión para continuar" });
  };
}

export function createSessionRoutes(auth: AuthService, secureCookie: boolean): Router {
  const router = Router();
  const cookie: CookieOptions = { httpOnly: true, sameSite: "lax", secure: secureCookie, path: "/" };

  const limitFailures = rateLimit({
    windowMs: WINDOW_MS,
    limit: MAX_FAILURES,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: "Demasiados intentos",
        fields: { password: "Demasiados intentos. Espera 15 minutos y vuelve a probar." },
      });
    },
  });

  router.get("/", async (req, res) => {
    const token = readToken(req);
    res.json({ user: (token && (await auth.findUser(token))) || null });
  });

  router.post("/", limitFailures, async (req, res) => {
    const { email, password } = toRecord(req.body);
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      res.status(400).json({
        error: "Faltan datos",
        fields: { password: "Escribe tu correo y tu contraseña." },
      });
      return;
    }
    const session = await auth.login(email.trim(), password);
    if (!session) {
      res.status(401).json({
        error: "No se pudo iniciar sesión",
        fields: { password: "El correo o la contraseña no son correctos." },
      });
      return;
    }
    res.cookie(COOKIE, session.token, { ...cookie, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 });
    res.json({ user: session.user });
  });

  router.delete("/", async (req, res) => {
    const token = readToken(req);
    if (token) await auth.logout(token);
    res.clearCookie(COOKIE, cookie);
    res.status(204).end();
  });

  return router;
}
