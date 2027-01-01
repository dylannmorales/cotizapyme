import { generatePassword } from "./auth/password.js";
import { saveUser } from "./auth/service.js";
import { isEmail } from "./clients/validation.js";
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";

try {
  const email = process.argv[2]?.trim() ?? "";
  if (!isEmail(email)) throw new Error("Indica un correo válido: npm run create-user -- nombre@empresa.cl");
  const password = generatePassword();
  const pool = createPool(loadConfig(process.env).databaseUrl);
  try {
    const result = await saveUser(pool, email, password);
    console.log(result === "created" ? "Usuario creado." : "El usuario ya existía: su contraseña anterior dejó de servir.");
    console.log(`Contraseña (se muestra solo esta vez): ${password}`);
  } finally {
    await pool.end();
  }
} catch (error) {
  console.error("No se pudo guardar el usuario:", error instanceof Error ? error.message || error : error);
  process.exitCode = 1;
}
