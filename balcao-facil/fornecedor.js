(function(){
const {$,esc,brl}=RR;
let filtro='pendentes',pedidoId=null;
const forn=id=>RR.db.fornecedores.find(f=>String(f.id)===String(id));

function salvarForn(){
  const nome=$('#fnNome').value.trim(),telRaw=$('#fnTel').value.trim(),prod=$('#fnProd').value.trim();
  if(!nome)return RR.toast('Informe o nome do fornecedor.');
  if(telRaw&&!RR.normTel(telRaw))return RR.toast('Telefone inválido. Use DDD + número.');
  if(RR.db.fornecedores.some(f=>f.nome.toLowerCase()===nome.toLowerCase()))return RR.toast('Esse fornecedor já está cadastrado.');
  RR.db.fornecedores.push({id:Date.now(),nome,tel:telRaw,produtos:prod});
  ['fnNome','fnTel','fnProd'].forEach(i=>$('#'+i).value='');RR.save();RR.render();RR.toast('Fornecedor salvo.');
}
function apagarForn(id){
  if(RR.db.pagar.some(c=>String(c.fornecedorId)===String(id)&&!c.pagoEm))return RR.toast('Há contas a pagar deste fornecedor. Quite ou apague antes.');
  if(!confirm('Apagar este fornecedor?'))return;
  RR.db.fornecedores=RR.db.fornecedores.filter(f=>String(f.id)!==String(id));RR.save();RR.render();
}
function abrirPedido(id){const f=forn(id);if(!f)return;pedidoId=id;$('#pdTitulo').textContent='Pedido para '+f.nome;$('#pdItens').value='';$('#dlgPedido').showModal()}
function montarPedido(){
  const f=forn(pedidoId),itens=$('#pdItens').value.trim();if(!f)return;if(!itens)return RR.toast('Informe os itens do pedido.');
  $('#dlgPedido').close();
  RR.preview({titulo:'Pedido para '+f.nome,tel:f.tel,texto:`Olá, ${f.nome}! Tudo bem?\n\nGostaria de fazer o seguinte pedido:\n\n${itens}\n\nPode me confirmar disponibilidade, valor e prazo de entrega?\nObrigado!`});
}
function salvarConta(){
  const fid=$('#cpForn').value,desc=$('#cpDesc').value.trim(),valor=RR.num($('#cpValor').value),venc=$('#cpVenc').value;
  if(!fid||!forn(fid))return RR.toast('Cadastre e escolha um fornecedor.');
  if(!desc||!venc)return RR.toast('Informe a descrição e o vencimento.');
  if(!(valor>0))return RR.toast('Informe um valor maior que zero.');
  RR.db.pagar.push({id:Date.now(),fornecedorId:fid,descricao:desc,valor,vencimento:venc,pagoEm:''});
  ['cpDesc','cpValor','cpVenc'].forEach(i=>$('#'+i).value='');RR.save();RR.render();RR.toast('Conta registrada.');
}
function pagarConta(id){
  const c=RR.db.pagar.find(x=>String(x.id)===String(id));if(!c||!confirm(`Marcar como paga (${brl(c.valor)})?`))return;
  c.pagoEm=RR.hoje();RR.save();RR.render();
}
function apagarConta(id){if(!confirm('Apagar esta conta?'))return;RR.db.pagar=RR.db.pagar.filter(c=>String(c.id)!==String(id));RR.save();RR.render()}
const nomeDe=c=>(forn(c.fornecedorId)||{nome:'(fornecedor apagado)'}).nome;
function lista(){
  const sel=$('#cpForn'),atual=sel.value;
  sel.innerHTML=RR.db.fornecedores.length?RR.db.fornecedores.map(f=>`<option value="${f.id}">${esc(f.nome)}</option>`).join(''):'<option value="">Cadastre um fornecedor primeiro</option>';
  if(atual)sel.value=atual;
  $('#fnLista').innerHTML=RR.db.fornecedores.length?RR.db.fornecedores.map(f=>`<div class="item"><div><b>${esc(f.nome)}</b><br><small>${esc(f.produtos||'')}${f.tel?' · '+esc(f.tel):''}</small><div class="acts"><button data-act="fn-pedido" data-id="${f.id}">Fazer pedido</button><button class="del" data-act="fn-del" data-id="${f.id}">Apagar</button></div></div></div>`).join(''):'<p class="muted">Nenhum fornecedor cadastrado.</p>';
  const l=RR.db.pagar.filter(c=>filtro==='todas'||!c.pagoEm).sort((a,b)=>a.vencimento.localeCompare(b.vencimento));
  $('#cpLista').innerHTML=l.length?l.map(c=>{const atr=!c.pagoEm&&c.vencimento<RR.hoje();
    return `<div class="item ${c.pagoEm?'green':atr?'red':''}"><div><b>${esc(nomeDe(c))}</b>${atr?' <span class="tag red">ATRASADA</span>':''}${c.pagoEm?' <span class="tag green">PAGA</span>':''}<br><small>${esc(c.descricao)}<br>${brl(c.valor)} · vence ${RR.dataBR(c.vencimento)}${c.pagoEm?' · paga em '+RR.dataBR(c.pagoEm):''}</small>
    <div class="acts">${c.pagoEm?'':`<button class="ok" data-act="cp-pagar" data-id="${c.id}">Marcar paga</button>`}<button class="del" data-act="cp-del" data-id="${c.id}">Apagar</button></div></div></div>`}).join(''):'<p class="muted">Nenhuma conta encontrada.</p>';
}
const abertas=()=>RR.db.pagar.filter(c=>!c.pagoEm);
RR.fornec={salvarForn,apagarForn,abrirPedido,salvarConta,pagarConta,apagarConta,
  setFiltro:f=>{filtro=f;lista()},
  totalAPagar:()=>abertas().reduce((s,c)=>s+c.valor,0),
  proximas:dias=>abertas().filter(c=>RR.dias(c.vencimento)<=dias).sort((a,b)=>a.vencimento.localeCompare(b.vencimento)),
  nomeDe};
document.addEventListener('rr:render',lista);
document.addEventListener('DOMContentLoaded',()=>{lista();$('#pdOk').onclick=montarPedido;$('#pdCancel').onclick=()=>$('#dlgPedido').close()});
})();
