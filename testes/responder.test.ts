import test from "node:test";
import assert from "node:assert/strict";
import { conferir, responder } from "../src/responder.ts";
import { contar, POR_DIA } from "../src/limite.ts";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const T = [{ id: 7, pagina: 2, item: "3.2", secao: null, texto: "nível médio" }, { id: 8, pagina: 3, item: "4.1", secao: null, texto: "inscrições" }];

test("resposta com fonte certa passa", () => {
  const r = conferir({ achou: true, resposta: "Não, basta o ensino médio.", fontes: [7] }, T);
  assert.ok(r.achou);
  assert.deepEqual(r.fontes.map((f) => f.pagina), [2]);
});

test("fonte inventada ou ausente vira 'não encontrei'", () => {
  for (const fontes of [[99], [], "7"]) assert.equal(conferir({ achou: true, resposta: "Sim", fontes }, T).achou, false);
  assert.equal(conferir(null, T).achou, false);
});

test("resposta cortada dá erro em vez de ser mostrada pela metade", async () => {
  const falso = { messages: { create: async () => ({ stop_reason: "max_tokens", content: [] }) } } as never;
  await assert.rejects(responder("x", T, falso));
});

test("o limite do dia trava e volta no dia seguinte", async () => {
  const arq = join(await mkdtemp(join(tmpdir(), "uso-")), "uso.json");
  for (let i = 0; i < POR_DIA; i++) assert.ok(await contar("2027-01-01", arq));
  assert.equal(await contar("2027-01-01", arq), false);
  assert.ok(await contar("2027-01-02", arq));
});
