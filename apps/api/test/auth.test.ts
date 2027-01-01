import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { generatePassword, hashPassword, verifyPassword } from "../src/auth/password.js";
import { createTestApp, fakeAuth, signedInApi, user } from "./support/app.js";

const credentials = { email: user.email, password: "correcta" };

describe("contraseñas", () => {
  it("reconoce solo la contraseña original", async () => {
    const hash = await hashPassword("contraseña ñandú");
    expect(hash).not.toContain("contraseña");
    expect(await verifyPassword("contraseña ñandú", hash)).toBe(true);
    expect(await verifyPassword("contraseña nandu", hash)).toBe(false);
  });

  it("guarda distinto dos contraseñas iguales", async () => {
    expect(await hashPassword("igual")).not.toBe(await hashPassword("igual"));
  });

  it.each(["", ".", "sal", "c2Fs.Y29ydGE"])("no acepta el hash dañado %j", async (hash) => {
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("genera contraseñas largas y distintas", () => {
    expect(generatePassword()).toMatch(/^[\w-]{22}$/);
    expect(generatePassword()).not.toBe(generatePassword());
  });
});

describe("acceso sin sesión", () => {
  it.each([
    ["get", "/api/clients"],
    ["post", "/api/clients"],
    ["get", "/api/quotes"],
    ["get", "/api/quotes/summary"],
    ["post", "/api/quotes"],
    ["patch", "/api/quotes/1"],
  ] as const)("rechaza %s %s", async (method, url) => {
    const res = await request(createTestApp())[method](url).send({});
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Inicia sesión para continuar" });
  });

  it.each(["session=inventada", "session=", "otra=sesion-vigente"])("rechaza la cookie %j", async (cookie) => {
    const res = await request(createTestApp()).get("/api/clients").set("Cookie", cookie);
    expect(res.status).toBe(401);
  });
});

describe("/api/session", () => {
  it("informa quién inició sesión", async () => {
    expect((await signedInApi().get("/api/session")).body).toEqual({ user });
    expect((await request(createTestApp()).get("/api/session")).body).toEqual({ user: null });
  });

  it("entrega una cookie protegida que permite entrar", async () => {
    const app = createTestApp();
    const res = await request(app).post("/api/session").send({ ...credentials, email: ` ${user.email} ` });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user });
    const cookie = res.headers["set-cookie"]?.[0] ?? "";
    for (const attribute of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/", "Max-Age=604800"]) {
      expect(cookie).toContain(attribute);
    }
    const next = await request(app).get("/api/clients").set("Cookie", cookie.split(";")[0]!);
    expect(next.status).toBe(200);
  });

  it("no revela si falló el correo o la contraseña", async () => {
    const app = createTestApp();
    const wrongEmail = await request(app).post("/api/session").send({ ...credentials, email: "otro@example.com" });
    const wrongPassword = await request(app).post("/api/session").send({ ...credentials, password: "otra" });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.headers["set-cookie"]).toBeUndefined();
    expect([wrongPassword.status, wrongPassword.body]).toEqual([wrongEmail.status, wrongEmail.body]);
  });

  it.each([undefined, {}, { email: user.email }, { email: " ", password: "x" }, { email: [], password: {} }])(
    "rechaza los datos incompletos %j",
    async (body) => {
      const login = vi.fn();
      const res = await request(createTestApp({ auth: fakeAuth({ login }) })).post("/api/session").send(body);
      expect(res.status).toBe(400);
      expect(login).not.toHaveBeenCalled();
    },
  );

  it("bloquea después de 10 intentos fallidos, incluso con la contraseña correcta", async () => {
    const app = createTestApp();
    for (let i = 0; i < 10; i++) {
      const res = await request(app).post("/api/session").send({ ...credentials, password: "otra" });
      expect(res.status).toBe(401);
    }
    const res = await request(app).post("/api/session").send(credentials);
    expect(res.status).toBe(429);
    expect(res.body.fields.password).toContain("Demasiados intentos");
  });

  it("no cuenta los ingresos correctos para el límite", async () => {
    const app = createTestApp();
    for (let i = 0; i < 12; i++) {
      expect((await request(app).post("/api/session").send(credentials)).status).toBe(200);
    }
  });

  it("cierra la sesión en el servidor y borra la cookie", async () => {
    const logout = vi.fn(async () => {});
    const res = await signedInApi({ auth: fakeAuth({ logout }) }).delete("/api/session");
    expect(res.status).toBe(204);
    expect(logout).toHaveBeenCalledWith("sesion-vigente");
    expect(res.headers["set-cookie"]?.[0]).toContain("Expires=Thu, 01 Jan 1970");
  });

  it("acepta cerrar sesión sin tener una", async () => {
    expect((await request(createTestApp()).delete("/api/session")).status).toBe(204);
  });
});
