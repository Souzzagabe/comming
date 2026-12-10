// Gera usuário, senha e segredo aleatórios para o painel /admin.
// Uso: npm run admin:credenciais   (só imprime; copie as 3 linhas para o .env.local)
import { randomBytes, randomInt } from "node:crypto";

// sem caracteres ambíguos (0/O, 1/l/I) e sem símbolos que o .env interpretaria ($, #, aspas)
const LOWER = "abcdefghjkmnpqrstuvwxyz23456789";
const MIXED = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function random(alphabet, length) {
  let out = "";
  for (let i = 0; i < length; i += 1) out += alphabet[randomInt(alphabet.length)];
  return out;
}

console.log("Cole estas linhas no .env.local (e nas variáveis da hospedagem):\n");
console.log(`ADMIN_USER=admin_${random(LOWER, 6)}`);
console.log(`ADMIN_PASSWORD=${random(MIXED, 24)}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(48).toString("base64url")}`);
console.log("\nGuarde a senha em um gerenciador de senhas. Para trocar, rode o comando de novo:");
console.log("os logins abertos são encerrados quando a senha ou o segredo mudam.");
