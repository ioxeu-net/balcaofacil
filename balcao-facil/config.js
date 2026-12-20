// Cole aqui o ID do cliente OAuth do Google Cloud (veja LEIA-ME.md). Sem ele, o app funciona normalmente, só sem o Google Drive.
window.RR_CONFIG = {
  GOOGLE_CLIENT_ID: '',

  // Assinatura: endereço do Worker (ex.: https://balcao-facil-api.SEU-USUARIO.workers.dev). Vazio = app liberado, sem cobrança.
  API_URL: '',
  CHECKOUT_URL: '',      // link do plano de assinatura no Mercado Pago
  OFFLINE_DIAS: 7,       // dias que o app funciona sem conseguir verificar a assinatura

  // Textos dos botões "ⓘ". Para atualizar uma regra, troque o texto e a data de revisão aqui. Não mexa em mais nada.
  INFO: {
    mei: {
      titulo: 'Nota fiscal para MEI',
      revisado: '2026-12-20',
      paragrafos: [
        'O MEI é dispensado de emitir nota fiscal para consumidor pessoa física, salvo se o cliente pedir.',
        'Quando o cliente é uma empresa (CNPJ) ou órgão público, a nota é obrigatória.',
        'Os serviços do MEI usam a NFS-e Nacional, emitida no portal do governo (gov.br).',
        'Esta regra pode mudar a partir de 2027 com a Reforma Tributária. O app informa a regra de forma geral e não substitui a orientação do seu contador.'
      ]
    },
    emitir: {
      titulo: 'Emitir nota fiscal pelo app',
      revisado: '2026-12-20',
      paragrafos: [
        'Em breve. Hoje o Balcão Fácil controla as notas e envia a lista ao seu contador, mas não emite nota fiscal.',
        'Para emitir, use o portal NFS-e Nacional (gov.br), o emissor da sua prefeitura ou da Sefaz, ou um sistema fiscal.',
        'Depois de emitir, registre a nota aqui para manter o controle e enviar ao contador.'
      ]
    }
  }
};
