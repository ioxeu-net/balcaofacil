<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#2a1065">
<title>Recibo Rápido – Recibos no WhatsApp</title>
<link rel="icon" href="logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="hero">
  <img src="logo.svg" alt="Logo Recibo Rápido" class="logo">
  <h1>Recibo Rápido</h1>
  <p>Comprovantes profissionais no WhatsApp em 30 segundos ✨</p>
</header>
<main class="container">
  <section class="card">
    <h2><span class="step">1</span> Quem recebeu e quem pagou</h2>
    <label for="emitente">Seu nome / empresa</label>
    <input id="emitente" placeholder="Ex.: Maria Serviços de Limpeza" autocomplete="organization">
    <label for="docEmitente">CPF/CNPJ seu <span class="opt">(opcional)</span></label>
    <input id="docEmitente" inputmode="numeric" placeholder="000.000.000-00">
    <label for="cliente">Nome do cliente</label>
    <input id="cliente" placeholder="Ex.: João da Silva">
    <label for="docCliente">CPF/CNPJ do cliente <span class="opt">(opcional)</span></label>
    <input id="docCliente" inputmode="numeric" placeholder="000.000.000-00">
  </section>

  <section class="card">
    <h2><span class="step">2</span> O pagamento</h2>
    <label for="descricao">Serviço ou produto</label>
    <input id="descricao" placeholder="Ex.: Diária de limpeza residencial">
    <div class="grid">
      <div><label for="valor">Valor (R$)</label>
      <input type="number" id="valor" step="0.01" min="0.01" inputmode="decimal" placeholder="150.00"></div>
      <div><label for="data">Data</label><input type="date" id="data"></div>
    </div>
    <label for="formaPagamento">Forma de pagamento</label>
    <select id="formaPagamento">
      <option value="Pix">Pix</option>
      <option value="Dinheiro">Dinheiro em espécie</option>
      <option value="Cartão de Débito">Cartão de Débito</option>
      <option value="Cartão de Crédito">Cartão de Crédito</option>
      <option value="Transferência Bancária">Transferência Bancária (TED/DOC)</option>
    </select>
    <label for="telefone">WhatsApp do cliente <span class="opt">(opcional)</span></label>
    <input type="tel" id="telefone" inputmode="tel" placeholder="(11) 91234-5678">
    <button class="primary" onclick="gerarRecibo()">Gerar recibo ✨</button>
  </section>

  <section class="card result" id="areaResultado" hidden>
    <h2>🎉 Recibo pronto!</h2>
    <pre id="previewTexto"></pre>
    <div class="row">
      <button id="btnCopiar" class="btn-copy" onclick="copiarTexto()">Copiar texto</button>
      <button class="btn-zap" onclick="enviarWhatsApp()">Enviar no WhatsApp</button>
    </div>
  </section>

  <details class="card">
    <summary>🕘 Últimos recibos</summary>
    <div id="historicoList" class="box"><p class="muted">Nenhum recibo salvo ainda.</p></div>
    <button class="danger" onclick="limparHistorico()">Apagar histórico</button>
  </details>

  <details class="card">
    <summary>💡 Como usar &amp; glossário</summary>
    <div class="box">
      <h4>Como usar</h4>
      <ol>
        <li><b>Preencha</b> seus dados, os do cliente e o pagamento.</li>
        <li><b>Gere o recibo</b>: o texto já sai organizado, com número e valor por extenso.</li>
        <li><b>Envie</b> direto ao cliente (se informar o telefone) ou escolha o contato no WhatsApp.</li>
      </ol>
      <h4>Glossário</h4>
      <ul>
        <li><b>Emitente:</b> quem prestou o serviço e recebeu (você).</li>
        <li><b>Pagador:</b> quem contratou e pagou.</li>
        <li><b>Recibo:</b> comprovante simples de que o valor foi pago.</li>
        <li><b>Forma de pagamento:</b> Pix, dinheiro, cartão etc.</li>
      </ul>
    </div>
  </details>
  <footer>Seus dados ficam só neste aparelho 🔒</footer>
</main>
<script src="app.js"></script>
</body>
</html>
