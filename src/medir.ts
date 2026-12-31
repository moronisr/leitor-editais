import { cortar, paraBusca, type Trecho } from "./cortar.ts";
import { lerPdf } from "./lerPdf.ts";
import { juntar, porPalavras, porSentido, type Achado } from "./busca.ts";
import { vetoresDoEdital, vetorizar } from "./vetores.ts";

/** Perguntas do jeito que as pessoas falam, com o item do edital que responde cada uma. */
const GABARITO: [string, RegExp][] = [
  ["Preciso ter faculdade?", /^3\.2$/],
  ["Quanto custa para se inscrever?", /^4\.1\.1$/],
  ["Até quando posso me inscrever?", /^4\.1$/],
  ["Que dia vai ser a prova?", /^9\.1$/],
  ["Quem não precisa pagar a inscrição?", /^5\.1/],
  ["Até quando posso pedir isenção?", /^5\.2/],
  ["Quantas questões tem a prova?", /^10\.[12]/],
  ["Que horas fecham os portões?", /^9\.5/],
  ["Quantas vagas são?", /^(1\.1|3\.1)$/],
  ["Vai ter redação?", /^11\.1/],
  // Perguntas criadas depois de ajustar a busca, para o teste ser justo.
  ["Quantas horas dura a prova?", /^9\.1$/],
  ["Em que cidades vai ter prova?", /^(2\.5|9\.1)$/],
  ["Posso levar celular?", /^12\.12/],
  ["Qual a idade mínima?", /^3\.4$/],
];

const caminho = process.argv[2] ?? "editais/banco-central-tecnico.pdf";
const trechos: Trecho[] = cortar((await lerPdf(caminho)).paginas);
const vetores = await vetoresDoEdital(trechos.map(paraBusca));
const perguntas = await vetorizar(GABARITO.map(([p]) => p), "pergunta");
const posicao = (a: Achado[], certo: RegExp) => a.findIndex((x) => x.trecho.item && certo.test(x.trecho.item)) + 1;

const total = { palavras: 0, sentido: 0, juntas: 0 }, primeiro = { ...total }, oito = { ...total };
console.log(`${trechos.length} trechos\nposição do item certo (0 = não achou): palavras | sentido | juntas`);
GABARITO.forEach(([p, certo], i) => {
  const a = porPalavras(trechos, p), b = porSentido(trechos, vetores, perguntas[i]!);
  const r = { palavras: posicao(a, certo), sentido: posicao(b, certo), juntas: posicao(juntar([a, b], 60), certo) };
  for (const k of ["palavras", "sentido", "juntas"] as const) { if (r[k] >= 1 && r[k] <= 5) total[k]++; if (r[k] === 1) primeiro[k]++; if (r[k] >= 1 && r[k] <= 8) oito[k]++; }
  console.log(`${String(r.palavras).padStart(4)} |${String(r.sentido).padStart(4)} |${String(r.juntas).padStart(4)}  ${p}`);
});
console.log(`Entre os 5 primeiros: palavras ${total.palavras}, sentido ${total.sentido}, juntas ${total.juntas}, de ${GABARITO.length}`);
console.log("Em primeiro:", primeiro, "\nEntre os 8:", oito);
