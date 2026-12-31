import { mkdir, readFile, writeFile } from "node:fs/promises";

/** Trava de gasto: no máximo este número de perguntas à IA por dia. */
export const POR_DIA = 100;
const ARQUIVO = "saida/uso.json";

/** Conta uma pergunta. Devolve false quando o limite do dia acabou. */
export async function contar(hoje = new Date().toLocaleDateString("sv"), arquivo = ARQUIVO): Promise<boolean> {
  let uso = { dia: hoje, perguntas: 0 };
  try {
    const lido = JSON.parse(await readFile(arquivo, "utf8"));
    if (lido.dia === hoje) uso = lido;
  } catch { /* primeiro uso */ }
  if (uso.perguntas >= POR_DIA) return false;
  uso.perguntas++;
  await mkdir("saida", { recursive: true });
  await writeFile(arquivo, JSON.stringify(uso));
  return true;
}
