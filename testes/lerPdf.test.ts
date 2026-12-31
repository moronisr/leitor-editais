import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { lerPdf, tirarRepetidas } from "../src/lerPdf.ts";

const EXEMPLO = fileURLToPath(new URL("../exemplos/edital-exemplo.pdf", import.meta.url));

test("cada informação fica na página certa", async () => {
  const { paginas } = await lerPdf(EXEMPLO);
  assert.equal(paginas.length, 4);
  assert.match(paginas[0]!.texto, /ensino médio completo/);
  assert.match(paginas[1]!.texto, /R\$ 50,00/);
  assert.match(paginas[3]!.texto, /60 questões/);
  assert.doesNotMatch(paginas[0]!.texto, /R\$ 50,00/);
});

test("cabeçalho e rodapé repetidos saem do texto", async () => {
  const { paginas } = await lerPdf(EXEMPLO);
  for (const p of paginas) assert.doesNotMatch(p.texto, /PREFEITURA DE EXEMPLO|Página \d de/);
});

test("avisa quando a página não tem texto", async () => {
  assert.deepEqual((await lerPdf(EXEMPLO)).semTexto, [3]);
});

test("linha repetida no meio da página não é apagada", () => {
  const p = [["topo", "a", "b", "taxa", "c", "d", "fim"], ["topo", "e", "f", "taxa", "g", "h", "fim"], ["topo", "i", "j", "taxa", "k", "l", "fim"]];
  for (const l of tirarRepetidas(p)) { assert.ok(l.includes("taxa")); assert.ok(!l.includes("topo")); }
});
