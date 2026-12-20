# Balcão Fácil – assinatura (R$ 19/mês) com chave de licença

Três pastas: `balcao-facil` (o app), `balcao-facil-site` (página de vendas + obrigado) e `balcao-facil-servidor` (API da Cloudflare).

## 1. GitHub
1. Crie um repositório (pode ser privado) e suba as três pastas.
2. Nunca suba senhas ou tokens: eles entram só como "secrets" no passo 2.

## 2. Cloudflare (servidor)
Precisa do Node instalado e de uma conta gratuita na Cloudflare. Dentro da pasta `balcao-facil-servidor`:
1. `npx wrangler login`
2. `npx wrangler d1 create balcao-facil` e copie o `database_id` para o `wrangler.toml`.
3. `npx wrangler d1 execute balcao-facil --remote --file=schema.sql`
4. Segredos (cada comando pede o valor):
   - `npx wrangler secret put MP_ACCESS_TOKEN`  (token de produção da sua aplicação no Mercado Pago)
   - `npx wrangler secret put MP_WEBHOOK_SECRET` (assinatura secreta do webhook, passo 3)
   - `npx wrangler secret put ADMIN_TOKEN` (invente uma senha longa, serve para o suporte buscar chaves)
5. `npx wrangler deploy`. Anote o endereço `https://balcao-facil-api.SEU-USUARIO.workers.dev`.
6. No `wrangler.toml`, ajuste `ALLOWED_ORIGIN` com os endereços do app e do site e rode `npx wrangler deploy` de novo.

Páginas (app e site): no painel Cloudflare, Workers & Pages > Criar > Pages > conectar ao GitHub. Crie um projeto para a pasta `balcao-facil` (app) e outro para `balcao-facil-site`, sem comando de build.

## 3. Mercado Pago
1. Suas integrações > crie uma aplicação.
2. Webhooks > Configurar notificações: URL `https://SEU-WORKER/webhook/mp`; marque os eventos **Planos e assinaturas** e **Pagamentos**. Copie a assinatura secreta (vai para `MP_WEBHOOK_SECRET`).
3. Crie o plano de assinatura de R$ 19,00 por mês e, como página de retorno, use `https://SEU-SITE/obrigado.html`. Copie o link do plano.
4. Faça uma assinatura de teste e confira se a chave aparece em obrigado.html. Use também a simulação de notificação do painel para testar o webhook.

## 4. Preencher os endereços
- `balcao-facil/config.js`: `API_URL` e `CHECKOUT_URL` (link do plano).
- `balcao-facil-site/index.html`: `CHECKOUT_URL` e `WHATSAPP`.
- `balcao-facil-site/obrigado.html`: `API_URL`, `APP_URL`, `WHATSAPP`.

## Como funciona
- O Mercado Pago avisa o Worker (webhook). O Worker confere a assinatura do aviso, consulta a assinatura na API e grava no D1.
- Ao autorizar, o Worker cria a chave `BF-XXXX-XXXX-XXXX`. A página obrigado.html a exibe.
- O app pede a chave, confere no Worker e guarda o resultado. Sem internet, ele continua funcionando por até 7 dias desde a última confirmação.
- Cada chave vale em até 3 aparelhos (`MAX_DEVICES`). Cancelada ou pausada, a chave vale até o fim do período já pago (mais 3 dias de carência).
- Suporte: `GET /admin/buscar?email=...` com o cabeçalho `Authorization: Bearer SEU_ADMIN_TOKEN` devolve a chave do assinante.

## Antes de vender
- Publique política de privacidade e termos (você guarda e-mail e status da assinatura).
- Teste tudo com uma assinatura real de valor baixo.
