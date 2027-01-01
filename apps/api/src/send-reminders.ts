import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { loadMailConfig } from "./reminders/config.js";
import { sendReminders } from "./reminders/job.js";
import { createMailer } from "./reminders/mailer.js";

// Se ejecuta una vez y termina. Programarlo es tarea del servidor (por ejemplo, cron),
// así la API puede reiniciarse o tener varias copias sin afectar los avisos.
try {
  const sendMail = createMailer(loadMailConfig(process.env));
  const pool = createPool(loadConfig(process.env).databaseUrl);
  try {
    const result = await sendReminders(pool, sendMail);
    if (result === "busy") console.log("Ya hay otra ejecución en curso.");
    else if (result === 0) console.log("No hay cotizaciones que recordar.");
    else console.log(`Recordatorio enviado. Cotizaciones incluidas: ${result}.`);
  } finally {
    await pool.end();
  }
} catch (error) {
  console.error("No se pudo enviar el recordatorio:", error instanceof Error ? error.message || error : error);
  process.exitCode = 1;
}
