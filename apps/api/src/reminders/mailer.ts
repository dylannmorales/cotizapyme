import { createTransport } from "nodemailer";
import type { MailConfig } from "./config.js";
import type { Message } from "./message.js";

export type SendMail = (message: Message) => Promise<void>;

export function createMailer({ smtpUrl, from, to }: MailConfig): SendMail {
  const transport = createTransport({
    url: smtpUrl,
    // Sin estos límites, un servidor que no contesta dejaría la tarea colgada.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });
  return async ({ subject, text }) => {
    await transport.sendMail({ from, to, subject, text });
  };
}
