import { isEmail } from "../clients/validation.js";

export interface MailConfig {
  smtpUrl: string;
  from: string;
  /** Correo de la pyme que recibe los recordatorios. */
  to: string;
}

export function loadMailConfig(env: NodeJS.ProcessEnv): MailConfig {
  return {
    smtpUrl: parseSmtpUrl(env.SMTP_URL),
    from: parseEmail("MAIL_FROM", env.MAIL_FROM),
    to: parseEmail("REMINDER_TO", env.REMINDER_TO),
  };
}

function parseSmtpUrl(value: string | undefined): string {
  if (!value) throw new Error("Falta SMTP_URL. Revisa .env.example.");
  // El mensaje no incluye el valor, porque puede contener una contraseña.
  if (!URL.canParse(value) || !/^smtps?:$/.test(new URL(value).protocol)) {
    throw new Error("SMTP_URL debe empezar con smtp:// o smtps://.");
  }
  return value;
}

function parseEmail(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Falta ${name}. Revisa .env.example.`);
  if (!isEmail(value)) throw new Error(`${name} no es un correo válido.`);
  return value;
}
