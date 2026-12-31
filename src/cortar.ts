import type { Pagina } from "./lerPdf.ts";

/** Um pedaço do edital. É ele que a busca encontra e que a IA vai ler. */
export type Trecho = { id: number; pagina: number; item: string | null; secao: string | null; texto: string };

/** O que a busca lê: o título da seção junto com o texto, para o item não perder o assunto. */
export const paraBusca = (t: Trecho) => (t.secao ? `${t.secao}. ${t.texto}` : t.texto);

/** Começo de item numerado: "2.1", "4.1.1", "10." seguido do texto. */
const INICIO_DE_ITEM = /^(\d{1,2}(?:\.\d{1,3})*)\.?\s+(?=[A-ZÀ-ÚÇ"“(])/;

/** Título de seção: "5. DA ISENÇÃO DA TAXA DE INSCRIÇÃO" ou "ANEXO I ...", tudo em maiúsculas. */
const TITULO = /^(?:\d{1,2}\.?\s+|(?=ANEXO\b))([A-ZÀ-Ú][A-ZÀ-Ú0-9\s,.\-–/()]{3,})$/;

/**
 * Corta cada página nos itens numerados do edital.
 * Um item é a menor parte que faz sentido sozinha: cortar no meio dele separaria a pergunta da resposta.
 * Item muito longo é dividido entre frases, repetindo a última frase para não perder o contexto.
 */
export function cortar(paginas: Pagina[], maximo = 900): Trecho[] {
  const trechos: Trecho[] = [];
  let item: string | null = null;
  let secao: string | null = null;
  const guardar = (pagina: number, texto: string) => {
    for (const parte of dividir(texto.replace(/\s+/g, " ").trim(), maximo))
      if (parte) trechos.push({ id: trechos.length, pagina, item, secao, texto: parte });
  };
  for (const p of paginas) {
    let atual = "";
    for (const linha of p.texto.split("\n")) {
      const titulo = linha.match(TITULO);
      if (titulo) {
        // O título não vira trecho: sozinho, ele ocupa o lugar das respostas na busca.
        guardar(p.numero, atual);
        atual = "";
        item = null;
        secao = titulo[1]!.trim();
        continue;
      }
      const m = linha.match(INICIO_DE_ITEM);
      if (m) {
        guardar(p.numero, atual);
        atual = "";
        item = m[1]!;
      }
      atual += " " + linha;
    }
    guardar(p.numero, atual);
  }
  return trechos;
}

export function dividir(texto: string, maximo: number): string[] {
  if (texto.length <= maximo) return [texto];
  const frases = texto.split(/(?<=[.;:!?])\s+/);
  const partes: string[] = [];
  let atual: string[] = [];
  for (const f of frases) {
    if (atual.length && [...atual, f].join(" ").length > maximo) {
      partes.push(atual.join(" "));
      const ultima = atual.at(-1)!;
      atual = ultima.length < maximo / 3 ? [ultima] : [];
    }
    atual.push(f);
  }
  if (atual.length) partes.push(atual.join(" "));
  return partes;
}
