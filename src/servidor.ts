import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { cortar, paraBusca } from "./cortar.ts";
import { lerPdf } from "./lerPdf.ts";
import { porSentido } from "./busca.ts";
import { contar } from "./limite.ts";
import { responder as responderComIA, type Resposta } from "./responder.ts";
import { vetoresDoEdital, vetorizar } from "./vetores.ts";

const EDITAL = process.argv[2] ?? "editais/banco-central-tecnico.pdf";
const PORTA = 4321;
try { process.loadEnvFile(".env"); } catch { /* sem chave: mostra só os trechos */ }

const trechos = cortar((await lerPdf(EDITAL)).paginas);
const vetores = await vetoresDoEdital(trechos.map(paraBusca));
await vetorizar(["aquecer"], "pergunta");
const tela = await readFile(new URL("./tela.html", import.meta.url));

// Só este computador acessa (127.0.0.1): nada fica aberto na internet.
createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const responder = (tipo: string, corpo: string | Buffer, status = 200) => res.writeHead(status, { "content-type": tipo }).end(corpo);
  try {
    if (url.pathname === "/") return responder("text/html; charset=utf-8", tela);
    if (url.pathname === "/edital.pdf") return responder("application/pdf", await readFile(EDITAL));
    if (url.pathname === "/perguntar") {
      const q = (url.searchParams.get("q") ?? "").slice(0, 500).trim();
      if (!q) return responder("application/json", "[]", 400);
      const [v] = await vetorizar([q], "pergunta");
      const achados = porSentido(trechos, vetores, v!).slice(0, 8).map((a) => a.trecho);
      let ia: Resposta | null = null, aviso = "";
      if (!process.env.ANTHROPIC_API_KEY) aviso = "";
      else if (!(await contar())) aviso = "O limite de perguntas à IA por hoje acabou. Veja o trecho do edital:";
      else ia = await responderComIA(q, achados).catch((e) => { console.error(e); aviso = "A IA não respondeu agora. Veja o trecho do edital:"; return null; });
      return responder("application/json", JSON.stringify({ ia, aviso, trechos: achados.slice(0, 4) }));
    }
    responder("text/plain; charset=utf-8", "Não encontrado", 404);
  } catch (e) {
    console.error(e);
    responder("text/plain; charset=utf-8", "Erro", 500);
  }
}).listen(PORTA, "127.0.0.1", () => console.log(`Leitor de editais pronto em http://localhost:${PORTA}`));
