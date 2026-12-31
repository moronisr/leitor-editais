import { lerPdf } from "./lerPdf.ts";

const [caminho, pagina] = process.argv.slice(2);
if (!caminho) {
  console.error("Uso: npm run ler -- edital.pdf [página]");
  process.exit(1);
}

const { paginas, semTexto } = await lerPdf(caminho);

if (pagina) {
  const p = paginas.find((x) => x.numero === Number(pagina));
  console.log(p ? `PÁGINA ${p.numero}\n\n${p.texto}` : `O PDF não tem a página ${pagina}. Ele vai de 1 a ${paginas.length}.`);
} else {
  console.log(`Páginas lidas: ${paginas.length}`);
  for (const p of paginas) console.log(`  Página ${p.numero}: ${p.texto.split(/\s+/).filter(Boolean).length} palavras`);
}
if (semTexto.length) console.log(`\nAtenção: sem texto nas páginas ${semTexto.join(", ")}. Devem ser imagens escaneadas.`);
