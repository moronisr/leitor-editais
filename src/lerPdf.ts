import { readFile } from "node:fs/promises";
import { getDocumentProxy } from "unpdf";

/** Uma página do edital: o número (o mesmo que a pessoa vê no leitor de PDF) e o texto dela. */
export type Pagina = { numero: number; texto: string };

export type Leitura = {
  paginas: Pagina[];
  /** Páginas sem texto: quase sempre são imagem escaneada, e a IA não conseguiria ler. */
  semTexto: number[];
};

type Pedaco = { str: string; hasEOL: boolean; transform: number[] };

/** Junta os pedaços de texto do PDF em linhas. O PDF guarda pedaços soltos, com a posição de cada um. */
export function montarLinhas(pedacos: Pedaco[]): string[] {
  const linhas: string[] = [];
  let atual = "";
  let altura: number | null = null;
  const fechar = () => {
    const limpa = atual.replace(/\s+/g, " ").trim();
    if (limpa) linhas.push(limpa);
    atual = "";
  };
  for (const p of pedacos) {
    const y = p.transform[5] ?? 0;
    if (altura !== null && p.str.trim() && Math.abs(y - altura) > 3) fechar();
    if (p.str.trim()) altura = y;
    atual += p.str;
    if (p.hasEOL) fechar();
  }
  fechar();
  return linhas;
}

/** Só o texto importa na comparação: "Página 1 de 30" e "Página 2 de 30" contam como a mesma linha. */
const molde = (linha: string) => linha.toLowerCase().replace(/\d+/g, "#");

/**
 * Cabeçalho e rodapé se repetem em todas as páginas e atrapalham a busca.
 * Tira as linhas do começo e do fim da página que aparecem em mais da metade delas.
 */
export function tirarRepetidas(paginas: string[][], borda = 2): string[][] {
  if (paginas.length < 3) return paginas;
  const vezes = new Map<string, number>();
  const daBorda = (l: string[], i: number) => i < borda || i >= l.length - borda;
  for (const linhas of paginas) {
    const vistas = new Set(linhas.filter((_, i) => daBorda(linhas, i)).map(molde));
    for (const m of vistas) vezes.set(m, (vezes.get(m) ?? 0) + 1);
  }
  return paginas.map((linhas) =>
    linhas.filter((l, i) => !(daBorda(linhas, i) && (vezes.get(molde(l)) ?? 0) > paginas.length / 2)));
}

/** Lê o PDF e devolve o texto separado por página. */
export async function lerPdf(caminho: string): Promise<Leitura> {
  const pdf = await getDocumentProxy(new Uint8Array(await readFile(caminho)));
  const brutas: string[][] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const conteudo = await (await pdf.getPage(n)).getTextContent();
    brutas.push(montarLinhas(conteudo.items.filter((i): i is typeof i & Pedaco => "str" in i)));
  }
  const semTexto = brutas.flatMap((l, i) => (l.length ? [] : [i + 1]));
  const paginas = tirarRepetidas(brutas).map((linhas, i) => ({ numero: i + 1, texto: linhas.join("\n") }));
  return { paginas, semTexto };
}
