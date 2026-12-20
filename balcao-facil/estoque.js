(function(){
const {$,esc}=RR;
let codigoAtual='';
function status(dias){
  if(dias<0)return{c:'red',t:'VENCIDO'};
  if(dias===0)return{c:'red',t:'Vence hoje'};
  if(dias<=3)return{c:'red',t:`Vence em ${dias} dia(s)`};
  if(dias<=7)return{c:'amber',t:`Vence em ${dias} dias`};
  return{c:'green',t:`Vence em ${dias} dias`};
}
function msg(t){const e=$('#esMsg');e.textContent=t;e.hidden=!t}
function buscaCodigo(txt){
  txt=String(txt||'').trim();if(!txt)return;
  if(!/^\d{4,}$/.test(txt))return;
  const c=RR.db.catalogo[txt];
  if(c){$('#esNome').value=c.nome;if(c.preco)$('#esPreco').value=String(c.preco).replace('.',',');codigoAtual=txt;msg('Produto encontrado: '+c.nome)}
  else{codigoAtual=txt;$('#esNome').value='';$('#esNome').placeholder=`Produto novo (${txt}). Digite o nome`;msg('Produto novo. Digite o nome e salve para guardar este código.')}
}
function salvar(){
  const nome=$('#esNome').value.trim(),qtd=Number($('#esQtd').value),venc=$('#esVenc').value,preco=RR.num($('#esPreco').value);
  const codigo=codigoAtual||(/^\d{4,}$/.test(nome)?nome:'');
  if(!nome||!(qtd>0)||!venc)return RR.toast('Informe nome, quantidade e vencimento.');
  const chave=codigo||('n:'+nome.toLowerCase());
  const ant=RR.db.catalogo[chave]||{};
  RR.db.catalogo[chave]={codigo,nome,preco:preco>0?preco:(ant.preco||0)};
  RR.db.estoque.push({id:Date.now(),codigo,nome,qtd,dataValidade:venc});
  RR.save();codigoAtual='';$('#esNome').value='';$('#esNome').placeholder='Digite, use o leitor ou escaneie';
  $('#esQtd').value='1';$('#esVenc').value='';$('#esPreco').value='';msg('');RR.render();RR.toast('Produto salvo.');
}
function lista(){
  const c=$('#esLista'),e=RR.db.estoque.slice().sort((a,b)=>a.dataValidade.localeCompare(b.dataValidade));
  c.innerHTML=e.length?e.map(p=>{const s=status(RR.dias(p.dataValidade));
    return `<div class="item ${s.c}"><div><b>${esc(p.qtd)}x ${esc(p.nome)}</b><br><small>Vence em ${RR.dataBR(p.dataValidade)} · <span class="tag ${s.c}">${s.t}</span></small>
    <div class="acts"><button data-act="es-baixa" data-id="${p.id}">Dar baixa</button><button class="del" data-act="es-del" data-id="${p.id}">Apagar</button></div></div></div>`}).join(''):'<p class="muted">Nenhum produto no estoque.</p>';
  $('#dlProdutos').innerHTML=Object.values(RR.db.catalogo).map(p=>`<option value="${esc(p.nome)}">`).join('');
}
function baixa(id){
  const p=RR.db.estoque.find(x=>String(x.id)===String(id));if(!p)return;
  const v=prompt(`Quantas unidades de "${p.nome}" saíram? (em estoque: ${p.qtd})`,'1');if(v===null)return;
  const n=Math.floor(RR.num(v));if(!(n>0))return;p.qtd-=n;
  if(p.qtd<=0)RR.db.estoque=RR.db.estoque.filter(x=>x!==p);RR.save();RR.render();
}
function apagar(id){if(!confirm('Apagar este produto do estoque?'))return;RR.db.estoque=RR.db.estoque.filter(p=>String(p.id)!==String(id));RR.save();RR.render()}
RR.baixarEstoque=(nome,qtd)=>{
  let falta=qtd;const l=nome.toLowerCase();
  RR.db.estoque.filter(p=>p.nome.toLowerCase()===l).sort((a,b)=>a.dataValidade.localeCompare(b.dataValidade)).forEach(p=>{
    if(falta<=0)return;const t=Math.min(p.qtd,falta);p.qtd-=t;falta-=t});
  RR.db.estoque=RR.db.estoque.filter(p=>p.qtd>0);
};
RR.estoque={status,
  vencendo:dias=>RR.db.estoque.filter(p=>RR.dias(p.dataValidade)<=dias).sort((a,b)=>a.dataValidade.localeCompare(b.dataValidade)),
  relatorio(dias){const l=RR.estoque.vencendo(dias);if(!l.length)return RR.toast(`Nada vencendo nos próximos ${dias} dias.`);
    RR.preview({titulo:`Vencimentos (${dias} dias)`,texto:`*RELATÓRIO DE VENCIMENTOS (${dias} DIAS)*\n\n`+l.map(p=>`${p.qtd}x ${p.nome} — ${RR.dataBR(p.dataValidade)} (${status(RR.dias(p.dataValidade)).t})`).join('\n')})},
  imprimir(){const e=RR.db.estoque.slice().sort((a,b)=>a.dataValidade.localeCompare(b.dataValidade));
    if(!e.length)return RR.toast('Estoque vazio.');RR.imprimir('LISTA DE PRODUTOS\n\n'+e.map(p=>`${p.qtd}x ${p.nome} — vence em ${RR.dataBR(p.dataValidade)}`).join('\n'))},
  salvar,baixa,apagar,
  scan(){RR.scan(t=>{$('#esNome').value=t;buscaCodigo(t)})}};
document.addEventListener('rr:render',lista);
document.addEventListener('DOMContentLoaded',()=>{lista();
  $('#esNome').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();buscaCodigo(e.target.value)}});
  $('#esNome').addEventListener('input',()=>{codigoAtual=''});
  $('#esNome').addEventListener('change',e=>{const c=RR.catalogoBusca(e.target.value);if(c&&c.preco&&!$('#esPreco').value)$('#esPreco').value=String(c.preco).replace('.',',')});
});
})();
