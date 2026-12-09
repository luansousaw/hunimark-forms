// Abre o site em modo demonstração (dados de exemplo do repositório, sem banco). Uso: npm run demo
import { spawn } from "node:child_process";
const port = process.env.PORT || "4317";
console.log(`\nModo demonstração: http://localhost:${port}/e/kart-dez-2026  (formulário)\n                   http://localhost:${port}/admin             (painel, sem senha)\n`);
spawn("npx", ["next", "dev", "-p", port], { stdio: "inherit", shell: true, env: { ...process.env, DEMO_MODE: "1" } });
