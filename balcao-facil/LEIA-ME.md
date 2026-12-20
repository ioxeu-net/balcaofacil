# Balcão Fácil (recibos + estoque + fiado)

## Como publicar
1. Envie a pasta inteira para um host HTTPS gratuito (Cloudflare Pages, Netlify ou GitHub Pages).
2. Abra o endereço no celular e use "Adicionar à tela inicial".
(A câmera, o app instalável e o Google Drive exigem HTTPS. Abrir o index.html direto do arquivo funciona para testar o resto.)

## Ativar o Google Drive (uma vez, por você)
1. Em console.cloud.google.com crie um projeto e ative a "Google Drive API".
2. Tela de consentimento OAuth: tipo Externo, escopo `.../auth/drive.file`, nome, logo, e-mail e política de privacidade.
3. Credenciais > Criar ID do cliente OAuth > Aplicativo da Web. Em "Origens JavaScript autorizadas" coloque o endereço HTTPS do seu app.
4. Copie o ID do cliente para `config.js` (GOOGLE_CLIENT_ID).
5. Antes de vender, mude a tela de consentimento de "Testing" para "In production" e conclua a verificação básica. Em "Testing" só 100 usuários cadastrados à mão podem usar e a autorização expira em 7 dias.

## Leitor de código de barras
A biblioteca html5-qrcode (versão fixa 2.3.8) é carregada do unpkg e guardada em cache pelo app após o primeiro uso online. Para não depender do unpkg, baixe o arquivo para a pasta e troque o endereço no index.html e no sw.js.

## Dados
Ficam no navegador do aparelho (localStorage) e, se o usuário conectar, numa cópia no Drive dele. Dados dos apps antigos (recibo e estoque) são importados sozinhos na primeira abertura.

## Notas fiscais
O app não emite nota. Ele registra notas emitidas e de compra, mostra o que falta enviar ao contador e monta a mensagem (com opção de anexar PDF/XML na hora do envio, sem guardar os arquivos no app).

## Perfil e textos de regra
Na primeira abertura o app pergunta o que o usuário faz e a situação (MEI, autônomo, empresa) e mostra só as abas que servem. O texto dos botões ⓘ (regra do MEI e emissão de nota) fica em `config.js`, no bloco INFO: troque o texto e a data de revisão quando a regra mudar.
