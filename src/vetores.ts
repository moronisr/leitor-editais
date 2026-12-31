import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pipeline, env } from "@huggingface/transformers";
import type { Vetorizar } from "./busca.ts";

/** Modelo aberto, gratuito e multilíngue. Baixa uma vez e depois roda no próprio computador. */
const MODELO = "Xenova/multilingual-e5-small";
env.cacheDir = "./modelo";

let modelo: ReturnType<typeof carregar> | undefined;
const carregar = () => pipeline("feature-extraction", MODELO, { dtype: "q8" });

/** O E5 foi treinado com estes prefixos: sem eles, a busca piora. */
const PREFIXO = { pergunta: "query: ", trecho: "passage: " } as const;

export const vetorizar: Vetorizar = async (textos, tipo) => {
  const m = await (modelo ??= carregar());
  const saida: number[][] = [];
  // Um texto por vez: neste modelo compactado, calcular em grupo muda um pouco os números de cada texto.
  for (const t of textos) {
    const [v] = (await m(PREFIXO[tipo] + t, { pooling: "mean", normalize: true })).tolist() as number[][];
    saida.push(v!);
  }
  return saida;
};

/** Os vetores do edital ficam guardados: só são calculados na primeira vez. */
export async function vetoresDoEdital(textos: string[], calcular: Vetorizar = vetorizar): Promise<number[][]> {
  const chave = createHash("sha256").update(MODELO + " um a um\n" + textos.join("\n")).digest("hex").slice(0, 16);
  const arquivo = `saida/vetores-${chave}.json`;
  try {
    return JSON.parse(await readFile(arquivo, "utf8"));
  } catch {
    const vetores = await calcular(textos, "trecho");
    await mkdir("saida", { recursive: true });
    await writeFile(arquivo, JSON.stringify(vetores));
    return vetores;
  }
}
