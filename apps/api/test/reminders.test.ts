import { describe, expect, it } from "vitest";
import { loadMailConfig } from "../src/reminders/config.js";
import { buildReminder, type DueQuote } from "../src/reminders/message.js";

describe("loadMailConfig", () => {
  const env = { SMTP_URL: "smtp://localhost:1025", MAIL_FROM: "app@example.com", REMINDER_TO: "pyme@example.com" };

  it("lee la configuración", () => {
    expect(loadMailConfig(env)).toEqual({
      smtpUrl: "smtp://localhost:1025",
      from: "app@example.com",
      to: "pyme@example.com",
    });
  });

  it.each(["SMTP_URL", "MAIL_FROM", "REMINDER_TO"])("explica que falta %s", (name) => {
    expect(() => loadMailConfig({ ...env, [name]: "" })).toThrow(`Falta ${name}`);
  });

  it("acepta una conexión cifrada", () => {
    expect(loadMailConfig({ ...env, SMTP_URL: "smtps://mail.example.com" }).smtpUrl).toContain("smtps");
  });

  it.each(["localhost", "http://usuario:secreta@localhost"])("rechaza la dirección sin mostrarla", (SMTP_URL) => {
    expect(() => loadMailConfig({ ...env, SMTP_URL })).toThrow(/^SMTP_URL debe empezar con smtp:\/\/ o smtps:\/\/\.$/);
  });

  it.each(["MAIL_FROM", "REMINDER_TO"])("rechaza un correo no válido en %s", (name) => {
    expect(() => loadMailConfig({ ...env, [name]: "pyme" })).toThrow(`${name} no es un correo válido`);
  });
});

describe("buildReminder", () => {
  const quote: DueQuote = {
    id: "1",
    title: "Pintura",
    clientName: "Ana",
    amount: 1500000,
    status: "sent",
    daysWaiting: 4,
  };

  it("describe una cotización en singular", () => {
    const { subject, text } = buildReminder([quote]);
    expect(subject).toBe("1 cotización sin movimiento");
    expect(text).toContain("- Pintura, para Ana\n");
    expect(text).toMatch(/\$\s?1\.500\.000\. Enviada, 4 días sin movimiento\./);
  });

  it("incluye todas, en el orden recibido", () => {
    const { subject, text } = buildReminder([quote, { ...quote, title: "Gasfitería", status: "answered" }]);
    expect(subject).toBe("2 cotizaciones sin movimiento");
    expect(text.indexOf("Pintura")).toBeLessThan(text.indexOf("Gasfitería"));
    expect(text).toContain("Respondida");
  });
});
