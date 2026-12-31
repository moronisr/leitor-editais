import { cortar, paraBusca } from "./cortar.ts";
import { lerPdf } from "./lerPdf.ts";
import { juntar, porPalavras, porSentido, type Achado } from "./busca.ts";
import { vetoresDoEdital, vetorizar } from "./vetores.ts";

const [caminho, ...resto] = process.argv.slice(2);
const pergunta = resto.join(" ");
if (!caminho || !pergunta) {
  console.error('Uso: npm run buscar -- edital.pdf "sua pergunta"');
  process.exit(1);
}
const trechos = cortar((await lerPdf(caminho)).paginas);
const vetores = await vetoresDoEdital(trechos.map(paraBusca));
const [daPergunta] = await vetorizar([pergunta], "pergunta");

const palavras = porPalavras(trechos, pergunta);
const sentido = porSentido(trechos, vetores, daPergunta!);

const mostrar = (titulo: string, achados: Achado[]) => {
  console.log(`\n=== ${titulo} ===`);
  if (!achados.length) console.log("(nada)");
  for (const { trecho: t, nota } of achados.slice(0, 3))
    console.log(`[página ${t.pagina}${t.item ? `, item ${t.item}` : ""}] ${nota.toFixed(3)}  ${t.texto.slice(0, 260)}`);
};
console.log(`${trechos.length} trechos. Pergunta: ${pergunta}`);
mostrar("Por palavras iguais", palavras);
mostrar("Pelo sentido", sentido);
mostrar("As duas juntas", juntar([palavras, sentido]));
