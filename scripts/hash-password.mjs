// Genera el valor de CRM_PASSWORD_HASH a partir de una contraseña.
// Uso: npm run crm:hash -- "mi-contraseña"
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Uso: npm run crm:hash -- "una contraseña de al menos 10 caracteres"');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`${salt.toString("hex")}:${hash.toString("hex")}`);
