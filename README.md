# Leitor de editais

Pergunte sobre um edital de concurso, do seu jeito, e receba a resposta com a página de onde ela saiu.

> **Preciso ter faculdade?**
> Não. O edital exige apenas certificado de conclusão de curso de nível médio ou equivalente. *(página 2, item 3.2)*

O edital não usa a palavra "faculdade". O programa encontra a resposta pelo sentido da pergunta, e não por palavras iguais. Se a informação não está no edital, ele responde que não encontrou.

É um projeto de estudo de **RAG** (geração aumentada por recuperação), em TypeScript.

## Como funciona

1. **Lê o PDF** página por página e tira cabeçalhos e rodapés repetidos.
2. **Corta o texto nos itens numerados** do edital. Cada trecho guarda a página, o item e o título da seção.
3. **Busca pelo sentido** com o modelo aberto `multilingual-e5-small`, que roda no próprio computador.
4. **Responde com o Claude** (Haiku 5.5), que recebe só os 8 trechos mais próximos.
5. **Confere as fontes.** Resposta sem um trecho do edital que a sustente vira "não encontrei".

## Resultados

Medido no edital 2/2026 do Banco Central (37 páginas, 379 trechos), com 14 perguntas escritas como as pessoas falam:

| Busca | Item certo em 1º lugar | Entre os 5 | Entre os 8 |
|---|---|---|---|
| Por palavras (BM25) | 3 | 6 | 6 |
| **Pelo sentido** | **7** | **13** | **14** |
| As duas juntas (RRF) | 5 | 12 | 13 |

A medição mostra se a busca acha o item certo. A redação da resposta foi conferida à mão, em poucas perguntas. É uma amostra pequena, de um único edital: serve para comparar as buscas, e não para garantir o mesmo resultado em outros documentos.

## O que aprendi no caminho

- **Título solto atrapalha a busca.** Linhas como "DAS INSCRIÇÕES" apareciam no lugar das respostas. O título deixou de ser um trecho e passou a acompanhar cada item da seção.
- **O teste precisa ser igual ao uso.** Calcular as perguntas em grupo mudava um pouco os números do modelo compactado, e o teste dava resultado melhor que o real. Agora cada texto é calculado sozinho.
- **Juntar as duas buscas nem sempre ajuda.** Aqui, a busca pelo sentido sozinha foi melhor.

## Como usar

Precisa do Node.js 22 ou mais novo e de uma chave da API do Claude.

```bash
npm install
mkdir editais
```

1. Baixe um edital em PDF. O dos testes é o [do Banco Central](https://conhecimento.fgv.br/sites/default/files/concursos/edital-tecnico_bcn-2026.pdf): salve como `editais/banco-central-tecnico.pdf`.
2. Crie o arquivo `.env` com `ANTHROPIC_API_KEY=sua-chave`. No Windows, o `Colocar chave.cmd` faz isso.
3. Rode `npm run tela` e abra `http://localhost:4321`. No Windows, basta abrir o `Abrir leitor.cmd`.

Na primeira vez, o modelo de busca é baixado (cerca de 135 MB). Sem a chave, a tela mostra o trecho encontrado, sem a resposta escrita.

```bash
npm test                                   # testes
npm run medir                              # refaz a medição da tabela
npm run buscar -- edital.pdf "pergunta"    # compara as buscas no terminal
```

## Limites

- Lê PDF com texto. Página escaneada é avisada, mas não é lida.
- O corte depende de itens numerados, como em editais.
- A resposta pode simplificar o texto. Confira sempre o trecho do edital que aparece embaixo.
- No máximo 100 perguntas à IA por dia, para controlar o gasto.

O PDF em `exemplos/` é inventado, só para os testes. O código foi escrito com apoio do Claude.
