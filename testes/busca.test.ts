import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { cortar, dividir } from "../src/cortar.ts";
import { juntar, palavras, porPalavras, porSentido, semelhanca } from "../src/busca.ts";
import { lerPdf } from "../src/lerPdf.ts";

const EXEMPLO = fileURLToPath(new URL("../exemplos/edital-exemplo.pdf", import.meta.url));
const trechos = cortar((await lerPdf(EXEMPLO)).paginas);

test("cada item vira um trecho, com o número e a página", () => {
  const taxa = trechos.find((t) => t.item === "2.2")!;
  assert.equal(taxa.pagina, 2);
  assert.match(taxa.texto, /R\$ 50,00/);
  assert.doesNotMatch(taxa.texto, /CadÚnico/);
});

test("título não vira trecho, mas acompanha os itens dele", () => {
  assert.ok(!trechos.some((t) => t.texto.includes("DAS INSCRIÇÕES")));
  assert.equal(trechos.find((t) => t.item === "2.2")!.secao, "DAS INSCRIÇÕES");
});

test("valor e data no meio da frase não viram item novo", () => {
  const t = cortar([{ numero: 1, texto: "4.1 O valor é de\n50,00 reais até\n30 de março." }]);
  assert.equal(t.length, 1);
});

test("texto longo é dividido sem perder nenhuma frase", () => {
  const frases = Array.from({ length: 40 }, (_, i) => `Frase número ${i} do edital.`);
  const partes = dividir(frases.join(" "), 200);
  assert.ok(partes.every((p) => p.length <= 200));
  for (const f of frases) assert.ok(partes.some((p) => p.includes(f)));
});

test("a busca acha o item certo", () => {
  const primeiro = (p: string) => porPalavras(trechos, p)[0]?.trecho.item;
  assert.equal(primeiro("Qual é a taxa de inscrição?"), "2.2");
  assert.equal(primeiro("Quantas questões tem a prova?"), "3.1");
  assert.equal(primeiro("Quem pode pedir isenção?"), "2.3");
});

test("assunto que não está no edital não traz nada", () => {
  assert.equal(porPalavras(trechos, "auxílio-creche").length, 0);
});

test("acento, maiúscula e plural não atrapalham", () => {
  assert.deepEqual(palavras("INSCRIÇÕES"), palavras("inscrição"));
});

test("sentido parecido fica na frente", () => {
  assert.equal(semelhanca([1, 0], [1, 0]), 1);
  const dois = trechos.slice(0, 2);
  assert.equal(porSentido(dois, [[0, 1], [1, 0.1]], [1, 0])[0]!.trecho.id, dois[1]!.id);
});

test("trecho achado pelas duas buscas ganha de trecho achado por uma só", () => {
  const [a, b, c] = trechos.slice(0, 3).map((trecho) => ({ trecho, nota: 1 }));
  assert.equal(juntar([[a!, b!], [c!, b!]])[0]!.trecho.id, b!.trecho.id);
});
