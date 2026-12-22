# Mais Que Medalha Run — publicação na Vercel

## Estrutura do repositório no GitHub

```
index.html        <- o jogo (arquivo único exportado)
api/scores.js     <- API do ranking (nesta pasta)
README.md         <- este arquivo
```

## Passo a passo

1. **GitHub**: criar repositório público `maisquemedalharun` e subir
   `index.html` + a pasta `api/` (botão "Add file" > "Upload files").
2. **Vercel**: "Add New" > "Project" > importar o repositório
   `maisquemedalharun`. Não precisa mudar nenhuma configuração
   (sem framework, sem build). Deploy.
3. **Banco do ranking**: no projeto da Vercel, aba "Storage" (ou
   "Marketplace") > **Upstash** > criar um Redis gratuito e conectar
   ao projeto. Isso cria sozinho as variáveis `KV_REST_API_URL` e
   `KV_REST_API_TOKEN` (ou equivalentes do Upstash).
4. **Redeploy** depois de conectar o banco (Deployments > "..." >
   Redeploy), para as funções enxergarem as variáveis.
5. Testar: abrir o endereço `*.vercel.app`, jogar um cenário,
   registrar a pontuação e conferir o Top 5. Abrir em outro
   aparelho/navegador e confirmar que o ranking é o mesmo.

## Endereço

O nome do projeto na Vercel define o endereço:
`maisquemedalharun.vercel.app` (ou o nome escolhido, se esse
estiver ocupado). Domínio próprio pode ser ligado depois, sem
mudar nada do jogo.

## Ranking

- Um Top 5 por cenário (8 rankings), gravado no Redis.
- `GET /api/scores?level=N` devolve o Top 5 do cenário N.
- `POST /api/scores` grava nome + pontuação (e contato, se o
  formulário enviar) e devolve o Top 5 atualizado.
- Log completo fica na lista `scores:log` do Redis, para
  exportação quando quiserem analisar os registros.

## Atualizações futuras (personagem convidado etc.)

Substituir o `index.html` no repositório (ou fazer upload da nova
versão): a Vercel republica sozinha no mesmo endereço.
