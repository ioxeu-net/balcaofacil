(function(){
const {$,esc,brl}=RR;
let carrinho=[],filtro='pendentes',pagId=null;
const totalPago=f=>(f.pagamentos||[]).reduce((s,p)=>s+p.valor,0);
const falta=f=>Math.max(0,Math.round((f.total-totalPago(f))*100)/100);
const itensTxt=f=>Array.isArray(f.itens)?f.itens.map(i=>`${i.qtd}x ${i.nome}${i.preco?' — '+brl(i.qtd*i.preco):''}`).join('\n'):String(f.itens||'');
const somaCarrinho=()=>carrinho.reduce((s,i)=>s+i.qtd*i.preco,0);

function renderCarrinho(){
  $('#fdCarrinho').innerHTML=carrinho.map((i,n)=>`<div class="item"><div>${esc(i.qtd)}x ${esc(i.nome)} — ${brl(i.qtd*i.preco)}</div><div class="acts"><button class="del" data-act="fd-rm" data-id="${n}">×</button></div></div>`).join('');
  $('#fdTotal').textContent=brl(somaCarrinho());
}
function addItem(){
  const nome=$('#fdProd').value.trim(),qtd=Math.floor(RR.num($('#fdQtd').value)),preco=RR.num($('#fdPreco').value);
  if(!nome||!(qtd>0))return RR.toast('Informe o produto e a quantidade.');
  if(!(preco>=0))return RR.toast('Preço inválido.');
  carrinho.push({nome,qtd,preco});$('#fdProd').value='';$('#fdQtd').value='1';$('#fdPreco').value='';renderCarrinho();
}
function salvar(){
  const cli=$('#fdCli').value.trim(),telRaw=$('#fdTel').value.trim(),venc=$('#fdVenc').value;
  if($('#fdProd').value.trim())addItem();
  if(!cli||!carrinho.length||!venc)return RR.toast('Informe cliente, ao menos um produto e a data de pagamento.');
  const total=Math.round(somaCarrinho()*100)/100;if(!(total>0))return RR.toast('O total precisa ser maior que zero. Informe os preços.');
  if(telRaw&&!RR.normTel(telRaw))return RR.toast('Telefone inválido. Use DDD + número.');
  RR.db.fiados.push({id:Date.now(),cliente:cli,telefone:telRaw,itens:carrinho.slice(),total,pagamentos:[],dataCompra:RR.hoje(),vencimento:venc});
  if($('#fdBaixa').checked)carrinho.forEach(i=>RR.baixarEstoque(i.nome,i.qtd));
  RR.upCliente({nome:cli,tel:telRaw});
  carrinho=[];['fdCli','fdTel','fdVenc','fdProd','fdPreco'].forEach(id=>$('#'+id).value='');renderCarrinho();
  RR.save();RR.render();RR.toast('Venda fiada guardada.');
}
function lista(){
  const c=$('#fdLista');
  const l=RR.db.fiados.filter(f=>filtro==='pendentes'?falta(f)>0:true).sort((a,b)=>a.vencimento.localeCompare(b.vencimento));
  $('#dlClientes').innerHTML=RR.db.clientes.map(x=>`<option value="${esc(x.nome)}">`).join('');
  c.innerHTML=l.length?l.map(f=>{const fl=falta(f),atr=fl>0&&f.vencimento<RR.hoje();
    return `<div class="item ${fl===0?'green':atr?'red':''}"><div><b>${esc(f.cliente)}</b>${atr?' <span class="tag red">ATRASADA</span>':''}${fl===0?' <span class="tag green">PAGO</span>':''}<br><small>${esc(itensTxt(f)).replace(/\n/g,'<br>')}<br>Total <b>${brl(f.total)}</b> · Pago ${brl(totalPago(f))} · Falta <b>${brl(fl)}</b><br>Pagamento: ${RR.dataBR(f.vencimento)}</small>
    <div class="acts">${fl?`<button class="ok" data-act="fd-pagar" data-id="${f.id}">Receber</button><button data-act="fd-cobrar" data-id="${f.id}">Cobrar</button>`:''}<button data-act="fd-resumo" data-id="${f.id}">Resumo</button><button class="del" data-act="fd-del" data-id="${f.id}">Apagar</button></div></div></div>`}).join(''):'<p class="muted">Nenhuma conta encontrada.</p>';
}
const acha=id=>RR.db.fiados.find(f=>String(f.id)===String(id));
function abrirPag(id){const f=acha(id);if(!f)return;pagId=id;
  $('#pgInfo').textContent=`${f.cliente} — falta ${brl(falta(f))}`;$('#pgValor').value=String(falta(f)).replace('.',',');$('#dlgPag').showModal()}
function confirmarPag(){
  const f=acha(pagId);if(!f)return;const v=Math.round(RR.num($('#pgValor').value)*100)/100,forma=$('#pgForma').value;
  if(!(v>0))return RR.toast('Informe um valor maior que zero.');
  if(v>falta(f)+0.001)return RR.toast('O valor é maior que o que falta pagar.');
  const num=RR.proxNum();f.pagamentos.push({data:RR.hoje(),valor:v,forma,recibo:num});
  const saldo=falta(f),e=RR.db.emitente;
  const texto=RR.textoRecibo({num,cliente:f.cliente,docC:(RR.clienteDe(f.cliente)||{}).doc,valor:v,descricao:itensTxt(f).replace(/\n/g,'; '),forma,data:RR.hoje(),emitente:e.nome||'(informe seu nome na aba Recibo)',docE:e.doc,
    extra:[`*Total da compra:* ${brl(f.total)}`,`*Já pago:* ${brl(totalPago(f))}`,`*Saldo restante:* ${brl(saldo)}`],parcial:saldo>0});
  RR.db.recibos.unshift({id:Date.now(),num,cliente:f.cliente,valor:v,descricao:'Pagamento de compra fiada',data:RR.hoje(),texto,tel:f.telefone||''});
  RR.db.recibos=RR.db.recibos.slice(0,100);RR.save();$('#dlgPag').close();RR.render();
  RR.preview({titulo:`Recibo Nº ${num}`,texto,tel:f.telefone});
}
function cobrar(id){const f=acha(id);if(!f)return;const d=RR.dias(f.vencimento);
  const prazo=d>0?`Faltam ${d} dia(s) para o vencimento`:d===0?'Sua conta vence hoje':`Sua conta está vencida há ${Math.abs(d)} dia(s)`;
  RR.preview({titulo:'Mensagem de cobrança',tel:f.telefone,texto:`Olá, ${f.cliente}!\n\n${prazo} referente à sua compra de ${brl(f.total)}.\nValor que falta pagar: ${brl(falta(f))}.\nData combinada: ${RR.dataBR(f.vencimento)}.\n\nSe já realizou o pagamento, por favor, desconsidere.\nObrigado por ser nosso cliente!`})}
function resumo(id){const f=acha(id);if(!f)return;
  const pags=f.pagamentos.length?'\n\nPagamentos:\n'+f.pagamentos.map(p=>`${RR.dataBR(p.data)} — ${brl(p.valor)} (${p.forma})`).join('\n'):'';
  RR.preview({titulo:'Resumo da compra',tel:f.telefone,texto:`*RESUMO DA COMPRA*\n\nCliente: ${f.cliente}\nData da compra: ${RR.dataBR(f.dataCompra)}\nPagamento combinado: ${RR.dataBR(f.vencimento)}\n\nProdutos:\n${itensTxt(f)}\n\nTotal: ${brl(f.total)}\nPago: ${brl(totalPago(f))}\nFalta pagar: ${brl(falta(f))}${pags}\n\nObrigado por ser nosso cliente!`})}
function apagar(id){if(!confirm('Apagar esta venda?'))return;RR.db.fiados=RR.db.fiados.filter(f=>String(f.id)!==String(id));RR.save();RR.render()}
function relatorio(){const l=RR.db.fiados.filter(f=>falta(f)>0);if(!l.length)return RR.toast('Não há contas pendentes.');
  RR.preview({titulo:'Contas pendentes',texto:'*CONTAS PENDENTES*\n\n'+l.map(f=>`${f.cliente} — falta ${brl(falta(f))} — pagamento: ${RR.dataBR(f.vencimento)}`).join('\n')+`\n\nTotal a receber: ${brl(l.reduce((s,f)=>s+falta(f),0))}`})}
function historico(){
  const t=$('#hcBusca').value.trim().toLowerCase(),c=$('#hcLista');if(!t){c.innerHTML='<p class="muted">Digite o nome do cliente.</p>';return}
  const fs=RR.db.fiados.filter(f=>f.cliente.toLowerCase().includes(t)),rs=RR.db.recibos.filter(r=>r.cliente.toLowerCase().includes(t));
  if(!fs.length&&!rs.length){c.innerHTML='<p class="muted">Nada encontrado.</p>';return}
  c.innerHTML=`<p><b>${fs.length} compra(s) fiada(s)</b> — total ${brl(fs.reduce((s,f)=>s+f.total,0))} · em aberto ${brl(fs.reduce((s,f)=>s+falta(f),0))}<br><b>${rs.length} recibo(s)</b> — ${brl(rs.reduce((s,r)=>s+r.valor,0))}</p>`+
   fs.map(f=>`<div class="item"><div>${RR.dataBR(f.dataCompra)} — ${esc(itensTxt(f)).replace(/\n/g,'<br>')}<br>Total ${brl(f.total)} — ${falta(f)?'Em aberto':'Pago'}</div></div>`).join('');
}
RR.fiado={falta,addItem,salvar,abrirPag,confirmarPag,cobrar,resumo,apagar,relatorio,historico,
  rm:n=>{carrinho.splice(Number(n),1);renderCarrinho()},
  setFiltro:f=>{filtro=f;lista()},
  scan(){RR.scan(t=>{const c=RR.catalogoBusca(t);$('#fdProd').value=c?c.nome:t;if(c&&c.preco)$('#fdPreco').value=String(c.preco).replace('.',',');RR.toast(c?'Produto encontrado.':'Código novo: digite o nome e o preço.')})}};
document.addEventListener('rr:render',lista);
document.addEventListener('DOMContentLoaded',()=>{lista();renderCarrinho();
  $('#fdProd').addEventListener('change',e=>{const c=RR.catalogoBusca(e.target.value);if(c){e.target.value=c.nome;if(c.preco)$('#fdPreco').value=String(c.preco).replace('.',',')}});
  $('#fdProd').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const c=RR.catalogoBusca(e.target.value);if(c){e.target.value=c.nome;if(c.preco)$('#fdPreco').value=String(c.preco).replace('.',',')}}});
  $('#fdCli').addEventListener('change',e=>{const c=RR.clienteDe(e.target.value);if(c&&c.tel&&!$('#fdTel').value)$('#fdTel').value=c.tel});
  $('#pgOk').onclick=confirmarPag;$('#pgCancel').onclick=()=>$('#dlgPag').close();
});
})();
