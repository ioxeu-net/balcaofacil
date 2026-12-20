(function(){
const {$,esc,brl}=RR;
let filtro='pendentes';
const mes=()=>$('#ntMes').value;
const noMes=n=>!mes()||String(n.data).startsWith(mes());
const pendentes=()=>RR.db.notas.filter(n=>!n.enviadoEm&&noMes(n));
const rotuloMes=()=>mes()?new Date(mes()+'-01T00:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}):'todos os meses';
const soma=l=>l.reduce((s,n)=>s+n.valor,0);

function salvarContador(){
  const nome=$('#ntContNome').value.trim(),tel=$('#ntContTel').value.trim();
  if(tel&&!RR.normTel(tel))return RR.toast('Telefone inválido. Use DDD + número.');
  RR.db.contador={nome,tel};RR.save();RR.toast('Contador salvo.');
}
function salvar(){
  const tipo=$('#ntTipo').value,numero=$('#ntNum').value.trim(),parte=$('#ntParte').value.trim(),valor=RR.num($('#ntValor').value),data=$('#ntData').value,link=$('#ntLink').value.trim();
  if(!numero||!parte||!data)return RR.toast('Informe número, cliente/fornecedor e data.');
  if(!(valor>0))return RR.toast('Informe um valor maior que zero.');
  if(link&&!/^https?:\/\//i.test(link))return RR.toast('O link deve começar com http:// ou https://');
  if(RR.db.notas.some(n=>n.tipo===tipo&&n.numero===numero&&n.parte.toLowerCase()===parte.toLowerCase()))return RR.toast('Esta nota já foi registrada.');
  RR.db.notas.push({id:Date.now(),tipo,numero,parte,valor,data,link,enviadoEm:''});
  ['ntNum','ntParte','ntValor','ntLink'].forEach(i=>$('#'+i).value='');RR.save();RR.render();RR.toast('Nota registrada.');
}
function texto(l){
  const c=RR.db.contador||{},e=RR.db.emitente||{};
  const linha=n=>`Nº ${n.numero} — ${n.parte} — ${brl(n.valor)} — ${RR.dataBR(n.data)}${n.link?'\n'+n.link:''}`;
  const em=l.filter(n=>n.tipo==='emitida'),co=l.filter(n=>n.tipo==='compra');
  const p=[`Olá${c.nome?', '+c.nome:''}! Seguem as notas fiscais de ${rotuloMes()}:`];
  if(em.length)p.push(`\n*NOTAS EMITIDAS (${em.length})*\n`+em.map(linha).join('\n')+`\nTotal: ${brl(soma(em))}`);
  if(co.length)p.push(`\n*NOTAS DE COMPRA (${co.length})*\n`+co.map(linha).join('\n')+`\nTotal: ${brl(soma(co))}`);
  p.push(`\nQualquer dúvida, estou à disposição.${e.nome?'\n'+e.nome:''}`);return p.join('\n');
}
function enviar(){
  const l=pendentes();if(!l.length)return RR.toast('Nenhuma nota pendente neste mês.');
  RR.preview({titulo:'Notas para o contador',texto:texto(l),tel:(RR.db.contador||{}).tel});
}
function marcar(){
  const l=pendentes();if(!l.length)return RR.toast('Nenhuma nota pendente neste mês.');
  if(!confirm(`Marcar ${l.length} nota(s) como enviadas ao contador?`))return;
  const t=new Date().toISOString();l.forEach(n=>n.enviadoEm=t);RR.save();RR.render();
}
async function compartilhar(files){
  const l=pendentes();if(!l.length)return RR.toast('Nenhuma nota pendente neste mês.');
  const arr=[...files];if(!arr.length)return;
  if(navigator.canShare&&navigator.canShare({files:arr})){
    try{await navigator.share({files:arr,text:texto(l),title:'Notas fiscais'});
      if(confirm('Marcar estas notas como enviadas ao contador?')){const t=new Date().toISOString();l.forEach(n=>n.enviadoEm=t);RR.save();RR.render()}
    }catch(e){}
  }else{RR.toast('Este aparelho não compartilha arquivos daqui. Veja o texto e anexe os arquivos na conversa.');enviar()}
}
function alternar(id){const n=RR.db.notas.find(x=>String(x.id)===String(id));if(!n)return;n.enviadoEm=n.enviadoEm?'':new Date().toISOString();RR.save();RR.render()}
function apagar(id){if(!confirm('Apagar esta nota do controle?'))return;RR.db.notas=RR.db.notas.filter(n=>String(n.id)!==String(id));RR.save();RR.render()}
function lista(){
  const c=RR.db.contador||{};if(document.activeElement!==$('#ntContNome'))$('#ntContNome').value=c.nome||'';if(document.activeElement!==$('#ntContTel'))$('#ntContTel').value=c.tel||'';
  const partes=[...RR.db.clientes.map(x=>x.nome),...RR.db.fornecedores.map(x=>x.nome)];
  $('#dlPartes').innerHTML=[...new Set(partes)].map(n=>`<option value="${esc(n)}">`).join('');
  const doMes=RR.db.notas.filter(noMes),em=doMes.filter(n=>n.tipo==='emitida'),co=doMes.filter(n=>n.tipo==='compra'),pend=doMes.filter(n=>!n.enviadoEm);
  $('#ntResumo').textContent=`${rotuloMes()}: ${em.length} emitida(s) (${brl(soma(em))}), ${co.length} de compra (${brl(soma(co))}). A enviar: ${pend.length}.`;
  const l=doMes.filter(n=>filtro==='todas'||!n.enviadoEm).sort((a,b)=>b.data.localeCompare(a.data));
  $('#ntLista').innerHTML=l.length?l.map(n=>`<div class="item ${n.enviadoEm?'green':'amber'}"><div><b>Nº ${esc(n.numero)} · ${esc(n.parte)}</b> <span class="tag">${n.tipo==='emitida'?'Emitida':'Compra'}</span>${n.enviadoEm?' <span class="tag green">ENVIADA</span>':''}<br><small>${brl(n.valor)} · ${RR.dataBR(n.data)}${n.enviadoEm?' · enviada em '+new Date(n.enviadoEm).toLocaleDateString('pt-BR'):''}</small>
    <div class="acts"><button data-act="nt-env" data-id="${n.id}">${n.enviadoEm?'Desfazer envio':'Marcar enviada'}</button><button class="del" data-act="nt-del" data-id="${n.id}">Apagar</button></div></div></div>`).join(''):'<p class="muted">Nenhuma nota neste filtro.</p>';
}
RR.notas={salvarContador,salvar,enviar,marcar,alternar,apagar,
  setFiltro:f=>{filtro=f;lista()},
  escolherArquivos:()=>$('#ntArquivos').click(),
  pendentesTodas:()=>RR.db.notas.filter(n=>!n.enviadoEm)};
document.addEventListener('rr:render',lista);
document.addEventListener('DOMContentLoaded',()=>{
  const h=new Date();$('#ntMes').value=`${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}`;$('#ntData').value=RR.hoje();
  $('#ntMes').addEventListener('change',lista);
  $('#ntArquivos').addEventListener('change',e=>{compartilhar(e.target.files);e.target.value=''});
  lista();
});
})();
