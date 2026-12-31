import { paraBusca, type Trecho } from "./cortar.ts";

/** Transforma textos em listas de números. Textos de sentido parecido ficam com números parecidos. */
export type Vetorizar = (textos: string[], tipo: "pergunta" | "trecho") => Promise<number[][]>;

export type Achado = { trecho: Trecho; nota: number };

const COMUNS = new Set("a o as os um uma de do da dos das em no na nos nas e ou que se por para com como ao aos qual quais quanto quantos quando onde eu posso é ser será serão até sobre tem ter".split(" "));

/** Minúsculas, sem acento, sem palavras comuns e sem o plural simples. */
export const palavras = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g)
    ?.filter((p) => p.length > 1 && !SEM_ACENTO.has(p))
    .map((p) => (p.length > 4 ? p.replace(/(coes|cao)$/, "cao").replace(/s$/, "") : p)) ?? [];
const SEM_ACENTO = new Set([...COMUNS].map((p) => p.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));

/** Busca por palavras (BM25): palavra rara vale mais do que palavra que aparece em todo lugar. */
export function porPalavras(trechos: Trecho[], pergunta: string): Achado[] {
  const docs = trechos.map((t) => palavras(paraBusca(t)));
  const media = docs.reduce((s, d) => s + d.length, 0) / (docs.length || 1);
  const emQuantos = new Map<string, number>();
  for (const d of docs) for (const p of new Set(d)) emQuantos.set(p, (emQuantos.get(p) ?? 0) + 1);
  const termos = [...new Set(palavras(pergunta))];
  return ordenar(trechos.map((trecho, i) => {
    const d = docs[i]!;
    let nota = 0;
    for (const t of termos) {
      const vezes = d.filter((p) => p === t).length;
      if (!vezes) continue;
      const n = emQuantos.get(t)!;
      const raridade = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      nota += (raridade * vezes * 2.2) / (vezes + 1.2 * (0.25 + (0.75 * d.length) / media));
    }
    return { trecho, nota };
  })).filter((a) => a.nota > 0);
}

/** Quão parecidos são dois vetores: 1 é igual, 0 é sem relação. */
export function semelhanca(a: number[], b: number[]): number {
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { ab += a[i]! * b[i]!; aa += a[i]! ** 2; bb += b[i]! ** 2; }
  return ab / (Math.sqrt(aa * bb) || 1);
}

export function porSentido(trechos: Trecho[], vetores: number[][], pergunta: number[]): Achado[] {
  return ordenar(trechos.map((trecho, i) => ({ trecho, nota: semelhanca(vetores[i]!, pergunta) })));
}

/**
 * Junta as duas buscas pela posição de cada trecho em cada lista (fusão de rankings, RRF).
 * As notas têm escalas diferentes, por isso não dá para somar uma com a outra.
 */
export function juntar(listas: Achado[][], quantos = 5): Achado[] {
  const notas = new Map<number, Achado>();
  for (const lista of listas) lista.slice(0, 30).forEach(({ trecho }, i) => {
    const a = notas.get(trecho.id) ?? { trecho, nota: 0 };
    a.nota += 1 / (60 + i + 1);
    notas.set(trecho.id, a);
  });
  return ordenar([...notas.values()]).slice(0, quantos);
}

const ordenar = (l: Achado[]) => l.sort((a, b) => b.nota - a.nota || a.trecho.id - b.trecho.id);
